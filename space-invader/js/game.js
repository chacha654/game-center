import { CONFIG } from './config.js';
import { Renderer } from './render.js';
import { AudioSys } from './audio.js';
import { createInputController } from './input.js';

/**
 * 纯 Canvas 游戏主循环与交互控制器
 * 负责维护游戏状态、实体生命周期、物理/碰撞更新、画面渲染及用户输入响应
 */
const GameEngine = (() => {
  // 获取主画布元素及 2D 渲染上下文
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // 核心全局状态
  const state = {
    status: 'MENU', // 当前游戏流程状态：'MENU'（主菜单） | 'PLAYING'（进行中） | 'PAUSED'（已暂停） | 'GAMEOVER'（已结束）
    difficulty: 'hard', // 当前难度档位：'casual' | 'hard' 等（对应 CONFIG.DIFFICULTIES）
    score: 0, // 当前对局得分
    highScore: parseInt(localStorage.getItem(CONFIG.STORAGE_KEY) || '0', 10), // 历史最高分（从本地存储读取）
    isClear: false,
    remainingEnemies: 0,
    totalEnemies: 0,
    lives: 3, // 当前剩余生命值
    maxLives: 3, // 最大生命值上限
    time: 0, // 游戏累计运行时间（秒），用于动画与背景表现
    playTime: 0, // 本局实际游玩时长（秒）
    shakeTimer: 0, // 屏幕震动剩余时间（秒）
    shakeIntensity: 0, // 屏幕震动幅度（像素）
    activePowerup: null, // 当前生效的限时道具对象（如连发、散射）
    powerupTimer: 0, // 当前限时道具剩余持续时间（秒）
  };

  // 可点击/可交互 UI 区域的逻辑矩形定义（部分弹窗按钮坐标会在渲染阶段动态计算）
  const uiRects = {
    // 顶部功能按钮
    topPad: { x: 472, y: 14, w: 36, h: 36, r: 12 }, // 虚拟按键面板开关
    topMute: { x: 514, y: 14, w: 36, h: 36, r: 12 }, // 静音开关
    topPause: { x: 556, y: 14, w: 36, h: 36, r: 12 }, // 暂停/继续按钮

    // 屏幕虚拟操作按键
    padLeft: { x: 18, y: CONFIG.LOGIC_HEIGHT - 84, w: 62, h: 62, r: 20 },
    padRight: { x: 92, y: CONFIG.LOGIC_HEIGHT - 84, w: 62, h: 62, r: 20 },
    padFire: { x: CONFIG.LOGIC_WIDTH - 80, y: CONFIG.LOGIC_HEIGHT - 84, w: 62, h: 62, r: 20 },

    // 菜单与弹窗按钮
    diffCasual: { x: 0, y: 0, w: 180, h: 44, r: 16 },
    diffHard: { x: 0, y: 0, w: 180, h: 44, r: 16 },
    startBtn: { x: 0, y: 0, w: 380, h: 52, r: 20 },
    resumeBtn: { x: 0, y: 0, w: 360, h: 50, r: 20 },
    restartPauseBtn: { x: 0, y: 0, w: 360, h: 46, r: 16 },
    restartBtn: { x: 0, y: 0, w: 370, h: 50, r: 20 },
  };

  let powerupDropCount = 0; // 本局已掉落道具次数
  let ufoSpawnCount = 0; // 本局已刷新的 UFO 次数
  let padVisible = true; // 是否显示虚拟触控按键
  let inputCtrl = null; // 输入控制器实例

  // 游戏内动态实体集合与行进参数
  let player = null; // 玩家飞船/角色对象
  let invaders = []; // 外星入侵者列表
  let invaderDir = 1; // 入侵者水平移动方向：1 向右，-1 向左
  let invaderStepTimer = 0; // 入侵者步进计时器（累积达到步进间隔后移动一次）
  let invaderAnimFrame = 0; // 入侵者当前动画帧索引（0 / 1 交替）
  let invaderStepX = CONFIG.INVADERS.STEP_X; // 每次横向步进距离
  let invaderStepDown = CONFIG.INVADERS.STEP_DOWN; // 触边换行时的下移距离
  let playerBullets = []; // 玩家子弹列表
  let enemyBullets = []; // 敌方子弹列表
  let bunkers = []; // 掩体列表
  let powerups = []; // 掉落道具列表
  let particles = []; // 爆炸/击碎粒子列表
  let popups = []; // 浮动文字提示列表（如得分、道具名）
  // 顶部 UFO（甜甜圈飞碟）状态
  let ufo = { active: false, x: 0, y: CONFIG.UFO.Y, dir: 1, timer: 10 };

  /**
   * 初始化玩家对象
   * @returns {Object} 玩家状态与位置数据
   */
  function createPlayer() {
    return {
      x: CONFIG.LOGIC_WIDTH / 2,
      y: CONFIG.PLAYFIELD_HEIGHT - CONFIG.PLAYER.Y_OFFSET,
      vx: 0, // 当前水平速度
      fireCooldown: 0, // 射击冷却剩余时间
      invulnTimer: 0, // 受击后的无敌剩余时间
      hasShield: false, // 是否拥有一次性护盾
    };
  }

  /**
   * 根据配置模板创建多个掩体，每个掩体由二维耐久度网格组成
   * @returns {Array<Object>} 掩体数组
   */
  function createBunkers() {
    const list = [];
    const { COUNT, COLS, ROWS, BLOCK_SIZE, Y_OFFSET, TEMPLATE } = CONFIG.BUNKER;

    // 优先使用 ASCII 字符模板决定掩体行列数
    const rows = Array.isArray(TEMPLATE) && TEMPLATE.length > 0 ? TEMPLATE.length : ROWS;
    const cols = Array.isArray(TEMPLATE) && TEMPLATE.length > 0
      ? Math.max(...TEMPLATE.map((line) => line.length))
      : COLS;

    const bunkerW = cols * BLOCK_SIZE;
    const totalSpan = CONFIG.LOGIC_WIDTH - 96; // 左右各留出 48px 边距
    const spacing = COUNT > 1 ? (totalSpan - bunkerW * COUNT) / (COUNT - 1) : 0;
    const startX = 48;
    const startY = CONFIG.PLAYFIELD_HEIGHT - Y_OFFSET;

    for (let b = 0; b < COUNT; b++) {
      const grid = [];
      for (let r = 0; r < rows; r++) {
        const line = TEMPLATE && TEMPLATE[r] ? TEMPLATE[r] : '';
        const rowArr = [];
        for (let c = 0; c < cols; c++) {
          const ch = line[c] || '.';
          // '#' 或 '2' 表示 2 点耐久，'1' 表示 1 点耐久，其余为空白（0）
          const hp = ch === '#' || ch === '2' ? 2 : (ch === '1' ? 1 : 0);
          rowArr.push(hp);
        }
        grid.push(rowArr);
      }
      list.push({ x: startX + b * (bunkerW + spacing), y: startY, cols, rows, grid });
    }
    return list;
  }

  /**
   * 根据怪物列数自动计算尺寸与间距，使左右留白与 10 列基准保持一致
   * @param {Object} diffCfg 当前难度配置
   * @param {number} cols 当前阵型列数
   */
  function resolveInvaderLayout(diffCfg, cols) {
    const baseCols = 10;
    const baseWidth = diffCfg.invaderWidth ?? CONFIG.INVADERS.WIDTH;
    const baseHeight = diffCfg.invaderHeight ?? CONFIG.INVADERS.HEIGHT;
    const baseGapX = diffCfg.gapX ?? CONFIG.INVADERS.GAP_X;
    const baseGapY = diffCfg.gapY ?? CONFIG.INVADERS.GAP_Y;
    const baseScale = diffCfg.invaderScale ?? 1;

    // 10 列时的阵型总宽与左右边距（例如 600 - (10*36 + 9*12) = 132 -> 左右各 66px）
    const tenColTotalW = baseCols * CONFIG.INVADERS.WIDTH + (baseCols - 1) * CONFIG.INVADERS.GAP_X;
    const sideMargin = Math.max(16, (CONFIG.LOGIC_WIDTH - tenColTotalW) / 2);
    const targetTotalW = CONFIG.LOGIC_WIDTH - sideMargin * 2;

    // 当前列数按基础宽高与间距排列时的原始总宽
    const rawTotalW = Math.max(1, cols * baseWidth + Math.max(0, cols - 1) * baseGapX);

    // 缩放比例（按需限制范围，避免列数过多时缩得看不清）
    const ratio = Math.max(0.35, Math.min(1.5, targetTotalW / rawTotalW));

    return {
      width: baseWidth * ratio,
      height: baseHeight * ratio,
      gapX: baseGapX * ratio,
      gapY: baseGapY * ratio,
      scale: baseScale * ratio,
    };
  }
  /**
   * 生成外星入侵者阵型
   */
  function spawnWave() {
    invaders = [];
    invaderDir = 1;
    invaderStepTimer = 0;
    invaderAnimFrame = 0;
    AudioSys.resetBeat(); // 重置背景行进节奏节拍

    const diffCfg = CONFIG.DIFFICULTIES[state.difficulty];
    const mult = diffCfg.enemyCountMult || 1;
    const isSwarm = mult >= 10;

    // 优先读取当前难度的符号矩阵，其次回退到全局默认矩阵
    const template = (Array.isArray(diffCfg.template) && diffCfg.template.length > 0)
      ? diffCfg.template
      : CONFIG.INVADERS.TEMPLATE;

    const symbolMap = CONFIG.INVADERS.SYMBOL_MAP || {};
    const typeCount = CONFIG.INVADERS.TYPES.length;

    // 根据矩阵行数与最长行宽度自动计算行列数
    const rows = template.length;
    const cols = Math.max(...template.map((line) => line.length));

    const { width, height, gapX, gapY, scale } = resolveInvaderLayout(diffCfg, cols);
    const defaultBottomY = CONFIG.INVADERS.BOTTOM_Y ??
      (CONFIG.INVADERS.START_Y + (rows - 1) * (height + gapY));
    const bottomY = diffCfg.bottomY ?? defaultBottomY;

    invaderStepX = diffCfg.stepX ?? CONFIG.INVADERS.STEP_X;
    invaderStepDown = diffCfg.stepDown ?? CONFIG.INVADERS.STEP_DOWN;

    // 按矩阵最大列宽居中对齐
    const totalW = cols * width + (cols - 1) * gapX;
    const offsetX = (CONFIG.LOGIC_WIDTH - totalW) / 2 + width / 2;

    for (let r = 0; r < rows; r++) {
      const line = template[r] || '';
      const rowY = bottomY - (rows - 1 - r) * (height + gapY);

      for (let c = 0; c < cols; c++) {
        const ch = line[c] || '.';
        // '.' 或空格代表该格子不生成敌人
        if (ch === '.' || ch === ' ') continue;

        // 支持字母映射（如 'J'/'C'/'B'/'G'/'P'）或直接写数字下标（'0'~'4'）
        let typeIndex = symbolMap[ch];
        if (typeIndex === undefined && /^[0-9]$/.test(ch)) {
          typeIndex = Number(ch);
        }
        // 未识别字符跳过，防止配置错误生成异常实体
        if (typeIndex === undefined || typeIndex < 0 || typeIndex >= typeCount) continue;

        const style = CONFIG.INVADERS.TYPES[typeIndex];
        const hp = style.hp ?? 1;

        invaders.push({
          row: r,
          col: c,
          typeIndex,
          x: offsetX + c * (width + gapX),
          y: rowY,
          width,
          height,
          scale,
          hp,
          maxHp: hp,
          alive: true,
          animFrame: 0,
        });
      }
      state.totalEnemies = invaders.length;
      state.remainingEnemies = invaders.length;
    }
  }

  /**
   * 在指定坐标生成放射状粒子特效
   * @param {number} x 中心 X 坐标
   * @param {number} y 中心 Y 坐标
   * @param {Array<string>} colors 粒子可选颜色列表
   * @param {number} [count=14] 粒子数量
   */
  function spawnExplosion(x, y, colors, count = 14) {
    const shapes = ['star', 'heart', 'circle'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = 70 + Math.random() * 190;
      const maxLife = 0.35 + Math.random() * 0.35;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30, // 初始略微向上抛起，再受重力下落
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        shape: shapes[i % shapes.length],
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 8,
        life: maxLife,
        maxLife,
      });
    }
  }

  /**
   * 添加一条向上飘动并渐隐的浮动提示文字
   * @param {number} x 逻辑 X 坐标
   * @param {number} y 逻辑 Y 坐标
   * @param {string} text 显示文本
   * @param {string} [color='#ffeaa7'] 文字颜色
   */
  function addPopup(x, y, text, color = '#ffeaa7') {
    if (popups.length > 40) popups.shift(); // 限制同屏弹窗上限，避免堆积
    popups.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
  }

  /**
   * 触发屏幕震动效果
   * @param {number} [intensity=6] 震动强度
   * @param {number} [duration=0.2] 震动持续时间（秒）
   */
  function triggerShake(intensity = 6, duration = 0.2) {
    state.shakeIntensity = intensity;
    state.shakeTimer = duration;
  }

  /**
   * 按当前难度倍率增加分数，并同步更新最高分到本地存储
   * @param {number} points 基础分值
   * @returns {number} 实际获得的分数
   */
  function addScore(points) {
    const diffCfg = CONFIG.DIFFICULTIES[state.difficulty];
    const gained = Math.round(points * diffCfg.scoreMult);
    state.score += gained;
    if (state.score > state.highScore) {
      state.highScore = state.score;
      localStorage.setItem(CONFIG.STORAGE_KEY, String(state.highScore));
    }
    return gained;
  }

  /**
   * 重置所有状态并开始一局新游戏
   */
  function startNewGame() {
    AudioSys.init();
    const diffCfg = CONFIG.DIFFICULTIES[state.difficulty];
    state.score = 0;
    state.playTime = 0;
    state.maxLives = diffCfg.startLives;
    state.lives = diffCfg.startLives;
    state.activePowerup = null;
    state.powerupTimer = 0;
    state.shakeTimer = 0;
    powerupDropCount = 0;
    ufoSpawnCount = 0;

    player = createPlayer();
    bunkers = createBunkers();
    playerBullets = [];
    enemyBullets = [];
    powerups = [];
    particles = [];
    popups = [];
    ufo = {
      active: false,
      x: 0,
      y: CONFIG.UFO.Y,
      dir: 1,
      timer: 9 + Math.random() * 3,
    };

    spawnWave();
    state.status = 'PLAYING';
    inputCtrl.state.autoFire = false;
  }

  /**
     * 发射玩家武器（支持普通单发、连发冷却、三向扇形弹、双排并排弹）
     */
  function firePlayerWeapon() {
    const powerId = state.activePowerup?.id;
    const isRapid = powerId === 'rapid';
    const isSpread = powerId === 'spread';
    const isDouble = powerId === 'double';

    player.fireCooldown = isRapid ? CONFIG.PLAYER.RAPID_FIRE_COOLDOWN : CONFIG.PLAYER.BASE_FIRE_COOLDOWN;
    AudioSys.playShoot(isSpread || isDouble);

    if (isSpread) {
      // 三向糖果弹：左、中、右扇形散射
      [-0.22, 0, 0.22].forEach((angle) => {
        playerBullets.push({
          x: player.x,
          y: player.y - 20,
          vx: Math.sin(angle) * CONFIG.PLAYER.BULLET_SPEED,
          vy: -Math.cos(angle) * CONFIG.PLAYER.BULLET_SPEED,
        });
      });
    } else if (isDouble) {
      // 双排糖果弹：左右各偏移 10px 并排垂直朝上发射
      const offsetX = 10;
      [-offsetX, offsetX].forEach((dx) => {
        playerBullets.push({
          x: player.x + dx,
          y: player.y - 20,
          vx: 0,
          vy: -CONFIG.PLAYER.BULLET_SPEED,
        });
      });
    } else {
      // 普通单发
      playerBullets.push({
        x: player.x,
        y: player.y - 20,
        vx: 0,
        vy: -CONFIG.PLAYER.BULLET_SPEED,
      });
    }
  }

  /**
   * 尝试让存活入侵者中“每列最靠下”的成员发射子弹
   * @param {number} dt 帧间隔时间（秒）
   */
  function enemyTryShoot(dt) {
    const aliveInvaders = invaders.filter((inv) => inv.alive);
    if (aliveInvaders.length === 0) return;

    const diffCfg = CONFIG.DIFFICULTIES[state.difficulty];
    // 射击概率随难度与波次递增
    const fireChance = (diffCfg.enemyFireRate) * dt;
    if (Math.random() > fireChance) return;

    // 按列记录 row 最大的入侵者，避免后排敌人误伤前排同伴
    const bottomByCol = new Map();
    aliveInvaders.forEach((inv) => {
      const existing = bottomByCol.get(inv.col);
      if (!existing || inv.row > existing.row) bottomByCol.set(inv.col, inv);
    });

    const shooters = Array.from(bottomByCol.values());
    const chosen = shooters[Math.floor(Math.random() * shooters.length)];
    const maxBullets = diffCfg.enemyCountMult >= 10 ? 10  : 6 ;
    if (chosen && enemyBullets.length < maxBullets) {
      enemyBullets.push({
        x: chosen.x,
        y: chosen.y + chosen.height * 0.5,
        vy: diffCfg.enemyBulletSpeed,
      });
    }
  }

  /**
     * 检测子弹是否击中掩体方块：
     * 满血(2)命中后降至 1（开裂状态），再次命中降至 0（摧毁）
     * @param {number} bx 子弹 X 坐标
     * @param {number} by 子弹 Y 坐标
     * @param {number} [radius=4] 碰撞检测半径
     * @returns {boolean} 是否发生有效掩体碰撞
     */
  function checkBunkerHit(bx, by, radius = 4) {
    const bs = CONFIG.BUNKER.BLOCK_SIZE;
    for (const bunker of bunkers) {
      const bw = bunker.cols * bs;
      const bh = bunker.rows * bs;
      // 快速包围盒过滤
      if (bx + radius < bunker.x || bx - radius > bunker.x + bw ||
        by + radius < bunker.y || by - radius > bunker.y + bh) {
        continue;
      }
      const col = Math.floor((bx - bunker.x) / bs);
      const row = Math.floor((by - bunker.y) / bs);
      if (row >= 0 && row < bunker.rows && col >= 0 && col < bunker.cols && bunker.grid[row][col] > 0) {
        // 扣减 1 点耐久（2 -> 1 开裂；1 -> 0 摧毁）
        bunker.grid[row][col] -= 1;

        // 溅射伤害：邻近砖块同样扣 1 点耐久（若原本为 2 则变成开裂，原本为 1 则碎裂）
        if (col + 1 < bunker.cols && bunker.grid[row][col + 1] > 0 && Math.random() < 0.65) {
          bunker.grid[row][col + 1] -= 1;
        }
        if (col - 1 >= 0 && bunker.grid[row][col - 1] > 0 && Math.random() < 0.65) {
          bunker.grid[row][col - 1] -= 1;
        }

        AudioSys.playBlockChip();
        spawnExplosion(bx, by, ['#ffeaa7', '#ff9eb5', '#f6b93b'], 6);
        return true;
      }
    }
    return false;
  }

  /**
   * 单帧逻辑更新：粒子/弹窗、玩家移动与射击、入侵者步进、UFO、子弹碰撞、道具与波次结算
   * @param {number} dt 帧间隔时间（秒）
   */
  function update(dt) {
    state.time += dt;
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);

    // 1. 更新粒子特效（无论是否处于 PLAYING 均可继续衰减）
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 260 * dt; // 模拟重力下坠
      pt.rot += pt.vRot * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    // 2. 更新浮动文字提示
    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y -= 36 * dt;
      pop.life -= dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }

    // 仅在“进行中”状态下推进核心玩法逻辑
    if (state.status !== 'PLAYING') return;
    state.playTime += dt;

    // 3. 更新限时道具倒计时
    if (state.activePowerup && state.powerupTimer > 0) {
      state.powerupTimer -= dt;
      if (state.powerupTimer <= 0) state.activePowerup = null;
    }

    // 4. 更新玩家冷却与无敌状态
    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.fireCooldown > 0) player.fireCooldown = Math.max(0, player.fireCooldown - dt);

    // 5. 处理玩家移动（优先响应指针/触控跟随，否则使用左右方向输入）
    const input = inputCtrl.state;
    const halfW = CONFIG.PLAYER.WIDTH / 2 + 12;
    if (input.pointerActive && input.pointerTargetX !== null) {
      const diffX = input.pointerTargetX - player.x;
      const maxStep = CONFIG.PLAYER.SPEED * 1.45 * dt;
      if (Math.abs(diffX) <= maxStep) {
        player.vx = diffX / Math.max(dt, 0.001);
        player.x = input.pointerTargetX;
      } else {
        const dir = Math.sign(diffX);
        player.vx = dir * CONFIG.PLAYER.SPEED;
        player.x += dir * maxStep;
      }
    } else {
      let moveDir = 0;
      if (input.left) moveDir -= 1;
      if (input.right) moveDir += 1;
      player.vx = moveDir * CONFIG.PLAYER.SPEED;
      player.x += player.vx * dt;
    }
    // 限制玩家不超出左右安全边界
    player.x = Math.max(halfW, Math.min(CONFIG.LOGIC_WIDTH - halfW, player.x));

// 6. 处理玩家开火（自动射击开启、键盘开火、开火区/战区触控均可射击）
    if ((input.autoFire || input.fire || input.pointerActive) && player.fireCooldown <= 0) {
      firePlayerWeapon();
    }

    // 7. 更新外星入侵者步进节奏与位置（存活越少，移动越快）
    const aliveInvaders = invaders.filter((inv) => inv.alive);
    const totalInvaders = Math.max(1, invaders.length);
    const aliveRatio = aliveInvaders.length / totalInvaders;
    const diffCfg = CONFIG.DIFFICULTIES[state.difficulty];
    const swarmSpeedScale = diffCfg.enemyCountMult >= 10 ? 0.65 : 1.0;

    const stepInterval = Math.max(
      CONFIG.INVADERS.MIN_STEP_INTERVAL,
      (CONFIG.INVADERS.BASE_STEP_INTERVAL * swarmSpeedScale * Math.pow(aliveRatio, 0.65)) /
      (diffCfg.enemySpeedMult )
    );

    invaderStepTimer += dt;
    if (invaderStepTimer >= stepInterval && aliveInvaders.length > 0) {
      invaderStepTimer = 0;
      invaderAnimFrame = 1 - invaderAnimFrame;
      AudioSys.playMarchBeat();

      // 计算当前存活群体的左右上边界与最低 Y 坐标
      let minX = Infinity, maxX = -Infinity, maxY = -Infinity;
      aliveInvaders.forEach((inv) => {
        minX = Math.min(minX, inv.x - inv.width / 2);
        maxX = Math.max(maxX, inv.x + inv.width / 2);
        maxY = Math.max(maxY, inv.y + inv.height / 2);
      });

      const stepX = invaderStepX * invaderDir;
      const hitEdge = (invaderDir > 0 && maxX + stepX >= CONFIG.LOGIC_WIDTH - 20) ||
        (invaderDir < 0 && minX + stepX <= 20);

      if (hitEdge) {
        // 触碰边缘后转向并整体下移
        invaderDir *= -1;
        aliveInvaders.forEach((inv) => {
          inv.y += invaderStepDown;
          inv.animFrame = invaderAnimFrame;
        });
      } else {
        aliveInvaders.forEach((inv) => {
          inv.x += stepX;
          inv.animFrame = invaderAnimFrame;
        });
      }

      // 若入侵者压近玩家所在高度，判定游戏失败
      if (maxY >= player.y - 18) {
        AudioSys.playGameOver();
        state.status = 'GAMEOVER';
        return;
      }
    }

    // 8. 敌方射击判定
    enemyTryShoot(dt);

    // 9. 更新顶部 UFO 刷新与横向穿越逻辑
    const maxUfoCount = CONFIG.UFO.COUNT ?? Infinity;
    if (!ufo.active && ufoSpawnCount < maxUfoCount) {
      ufo.timer -= dt;
      if (ufo.timer <= 0) {
        ufo.active = true;
        ufoSpawnCount += 1;
        ufo.dir = Math.random() < 0.5 ? 1 : -1;
        ufo.x = ufo.dir === 1 ? -35 : CONFIG.LOGIC_WIDTH + 35;
        AudioSys.playUfoWarble();
      }
    } else {
      ufo.x += ufo.dir * CONFIG.UFO.SPEED * dt;
      if ((ufo.dir === 1 && ufo.x > CONFIG.LOGIC_WIDTH + 45) ||
        (ufo.dir === -1 && ufo.x < -45)) {
        ufo.active = false;
        ufo.timer = CONFIG.UFO.SPAWN_INTERVAL_MIN +
          Math.random() * (CONFIG.UFO.SPAWN_INTERVAL_MAX - CONFIG.UFO.SPAWN_INTERVAL_MIN);
      }
    }

    // 10. 更新玩家子弹移动及与边界、掩体、UFO、入侵者的碰撞
    for (let i = playerBullets.length - 1; i >= 0; i--) {
      const b = playerBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.y < -20 || b.x < -20 || b.x > CONFIG.LOGIC_WIDTH + 20) {
        playerBullets.splice(i, 1);
        continue;
      }
      if (checkBunkerHit(b.x, b.y, 4)) {
        playerBullets.splice(i, 1);
        continue;
      }
      // 击中 UFO：加分、震动、爆特效并掉落随机道具
      if (ufo.active && Math.abs(b.x - ufo.x) < 30 && Math.abs(b.y - ufo.y) < 18) {
        playerBullets.splice(i, 1);
        ufo.active = false;
        ufo.timer = 16 + Math.random() * 8;
        const bonus = CONFIG.UFO.SCORES[Math.floor(Math.random() * CONFIG.UFO.SCORES.length)];
        const gained = addScore(bonus);
        AudioSys.playUfoHit();
        triggerShake(7, 0.22);
        spawnExplosion(ufo.x, ufo.y, ['#ff6b81', '#ffeaa7', '#7bed9f', '#70a1ff'], 22);
        addPopup(ufo.x, ufo.y, `DONUT +${gained}!`, '#ff9ff3');

        //掉落
        const firstCount = CONFIG.POWERUPS_FIRST_COUNT ?? 2;
        const poolCfg = powerupDropCount < firstCount ? CONFIG.POWERUPS1 : CONFIG.POWERUPS2;
        powerupDropCount += 1;

        const pType = poolCfg.TYPES[Math.floor(Math.random() * poolCfg.TYPES.length)];
        powerups.push({
          x: ufo.x,
          y: ufo.y + 10,
          fallSpeed: poolCfg.FALL_SPEED,
          duration: poolCfg.DURATION,
          ...pType,
        });

        continue;
      }

      // 检测是否击中存活的外星入侵者
      let hitEnemy = false;
      for (const inv of invaders) {
        if (!inv.alive) continue;
        if (Math.abs(b.x - inv.x) < inv.width * 0.52 && Math.abs(b.y - inv.y) < inv.height * 0.52) {
          hitEnemy = true;
          inv.hp -= 1;
          const style = CONFIG.INVADERS.TYPES[inv.typeIndex ?? inv.row];

          if (inv.hp > 0) {
            // 尚未击破：扣 1 点血并给受击反馈（不加分、不触发完整击破爆炸）
            AudioSys.playBlockChip();
            if (particles.length < 180) {
              spawnExplosion(b.x, b.y, [style.body, '#ffffff'], 5);
            }
            addPopup(inv.x, inv.y - 10, `${inv.hp} HP`, '#f3a8ff');
          } else {
            // HP 归零：正式击破
            inv.alive = false;
            state.remainingEnemies = Math.max(0, state.remainingEnemies - 1);
            const gained = addScore(style.score);
            AudioSys.playEnemyPop(4 - (inv.typeIndex ?? inv.row));
            if (particles.length < 180) {
              spawnExplosion(inv.x, inv.y, [style.body, '#ffffff', '#ffeaa7'], diffCfg.enemyCountMult >= 10 ? 5 : 12);
            }
            addPopup(inv.x, inv.y - 8, `+${gained}`, style.body);
          }
          break;
        }
      }
      if (hitEnemy) playerBullets.splice(i, 1);
    }

    // 11. 更新敌方子弹移动及与底部边界、掩体、玩家的碰撞
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const eb = enemyBullets[i];
      eb.y += eb.vy * dt;

      if (eb.y > CONFIG.LOGIC_HEIGHT + 20) {
        enemyBullets.splice(i, 1);
        continue;
      }
      if (checkBunkerHit(eb.x, eb.y, 5)) {
        enemyBullets.splice(i, 1);
        continue;
      }
      // 击中玩家判定
      if (Math.abs(eb.x - player.x) < 22 && Math.abs(eb.y - player.y) < 16) {
        enemyBullets.splice(i, 1);
        if (player.invulnTimer > 0) continue;

        // 若有护盾则消耗护盾并给予短暂无敌
        if (player.hasShield) {
          player.hasShield = false;
          player.invulnTimer = 1.0;
          AudioSys.playPowerup();
          spawnExplosion(player.x, player.y, ['#7bed9f', '#ffffff'], 16);
          addPopup(player.x, player.y - 24, '护盾抵挡!', '#7bed9f');
          continue;
        }

        // 扣血、清除当前限时道具并触发受击反馈
        state.lives -= 1;
        player.invulnTimer = CONFIG.PLAYER.INVULNERABLE_TIME;
        state.activePowerup = null;
        state.powerupTimer = 0;
        AudioSys.playPlayerHit();
        triggerShake(9, 0.3);
        spawnExplosion(player.x, player.y, ['#ff6b81', '#ffeaa7', '#ffffff'], 20);

        if (state.lives <= 0) {
          AudioSys.playGameOver();
          state.status = 'GAMEOVER';
          return;
        }
      }
    }

    // 12. 更新掉落道具下落与拾取效果
    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i];
      const fallSpeed = p.fallSpeed ?? CONFIG.POWERUPS2?.FALL_SPEED ?? 150;
      p.y += fallSpeed * dt;
      if (p.y > CONFIG.LOGIC_HEIGHT + 24) {
        powerups.splice(i, 1);
        continue;
      }
      if (Math.abs(p.x - player.x) < 32 && Math.abs(p.y - player.y) < 26) {
        powerups.splice(i, 1);
        AudioSys.playPowerup();
        spawnExplosion(player.x, player.y - 10, [p.color, '#ffffff'], 14);
        addPopup(player.x, player.y - 28, `${p.icon} ${p.label}!`, p.color);

        if (p.id === 'shield') {
          // 护盾道具：激活护盾并尝试恢复 1 点生命（不超过上限）
          player.hasShield = true;
          if (state.lives < state.maxLives) state.lives += 1;
        } else {
          // 其他道具（如连发、散射）：刷新持续时间
          state.activePowerup = p;
          state.powerupTimer = p.duration ?? CONFIG.POWERUPS2?.DURATION ?? 9.0;
        }
      }
    }

// 13. 通关检测：当前唯一关卡的入侵者全部被消灭后判定通关
    if (invaders.every((inv) => !inv.alive)) {
      AudioSys.playWaveClear();
      addPopup(CONFIG.LOGIC_WIDTH / 2, CONFIG.LOGIC_HEIGHT * 0.42, '🎉 STAGE CLEAR!', '#7bed9f');
      playerBullets = [];
      enemyBullets = [];
      state.status = 'GAMEOVER';
    }
  }

  /**
   * 渲染一帧画面：自适应高分屏（DPR）缩放、屏幕震动与分层绘制
   */
  function render() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    // 根据实际 CSS 尺寸与设备像素比动态调整画布物理像素分辨率，保证清晰度
    if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }

    ctx.save();
    // 将逻辑坐标系映射至当前 Canvas 像素尺寸
    ctx.scale(canvas.width / CONFIG.LOGIC_WIDTH, canvas.height / CONFIG.LOGIC_HEIGHT);

    // 应用屏幕震动偏移
    if (state.shakeTimer > 0) {
      const sx = (Math.random() - 0.5) * 2 * state.shakeIntensity;
      const sy = (Math.random() - 0.5) * 2 * state.shakeIntensity;
      ctx.translate(sx, sy);
    }

    const pressedKey = inputCtrl ? inputCtrl.state.pressedKey : null;

    // 按渲染层级从后到前绘制各游戏元素与 UI
    Renderer.drawBackground(ctx, state.time);
    Renderer.drawBunkers(ctx, bunkers);
    Renderer.drawUfo(ctx, ufo, state.time);

    invaders.forEach((inv) => {
      if (inv.alive) Renderer.drawInvader(ctx, inv);
    });

    if (player) Renderer.drawPlayer(ctx, player, state.time);

    Renderer.drawBullets(ctx, playerBullets, enemyBullets, state.time);
    Renderer.drawPowerups(ctx, powerups, state.time);
    Renderer.drawParticlesAndPopups(ctx, particles, popups);
    Renderer.drawHUD(ctx, state, uiRects, AudioSys.isMuted(), padVisible, pressedKey, inputCtrl ? inputCtrl.state : null);
    Renderer.drawOverlay(ctx, state, uiRects, pressedKey, state.time);

    ctx.restore();
  }

  /**
   * 将浏览器视口坐标（clientX, clientY）转换为游戏逻辑坐标系下的坐标
   * @param {number} clientX 视口 X
   * @param {number} clientY 视口 Y
   * @returns {{x: number, y: number}} 逻辑坐标
   */
  function clientToLogic(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(CONFIG.LOGIC_WIDTH, ((clientX - rect.left) / rect.width) * CONFIG.LOGIC_WIDTH)),
      y: Math.max(0, Math.min(CONFIG.LOGIC_HEIGHT, ((clientY - rect.top) / rect.height) * CONFIG.LOGIC_HEIGHT)),
    };
  }

  /**
   * 判断逻辑坐标点是否落在指定矩形区域内
   * @param {{x: number, y: number}} pt 逻辑坐标点
   * @param {{x: number, y: number, w: number, h: number}} r 目标矩形
   * @returns {boolean} 是否命中
   */
  function hitRect(pt, r) {
    return pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
  }

  /**
   * 统一处理 UI 按钮及功能动作
   * @param {string} key 动作标识符
   */
  function handleAction(key) {
    AudioSys.init(); // 确保用户交互时解锁/初始化 Web Audio
    if (key === 'topPad') {
      padVisible = !padVisible;
    } else if (key === 'topMute') {
      AudioSys.setMuted(!AudioSys.isMuted());
    } else if (key === 'topPause') {
      if (state.status === 'PLAYING') state.status = 'PAUSED';
      else if (state.status === 'PAUSED') state.status = 'PLAYING';
    } else if (key === 'diffCasual') {
      state.difficulty = 'casual';
      spawnWave(); // 切换难度后预览对应第一波阵型
    } else if (key === 'diffHard') {
      state.difficulty = 'hard';
      spawnWave();
    } else if (key === 'startBtn' || key === 'restartBtn' || key === 'restartPauseBtn') {
      startNewGame();
    } else if (key === 'resumeBtn') {
      state.status = 'PLAYING';
    }
  }

  // 主循环时间戳记录与驱动函数
  let lastTimestamp = 0;
  function loop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    // 钳制单帧 dt 最大为 0.05s，防止切出标签页后恢复导致物理步进突变
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // 对外暴露启动入口
  return {
    boot() {
      // 主菜单背景预先生成静态/演示用的玩家、掩体与第一波敌群
      player = createPlayer();
      bunkers = createBunkers();
      spawnWave();

      inputCtrl = createInputController({
        canvas,
        getStatus: () => state.status,
        getPadVisible: () => padVisible,
        getUiRects: () => uiRects,
        onAction: handleAction,
        onInteract: () => AudioSys.init(),
        onTogglePause: () => {
          if (state.status === 'PLAYING') state.status = 'PAUSED';
          else if (state.status === 'PAUSED') state.status = 'PLAYING';
        },
      });
      requestAnimationFrame(loop);
    },
  };
})();

// 页面加载执行到此即启动游戏引擎
GameEngine.boot();