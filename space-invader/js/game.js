import { CONFIG } from './config.js';
import { Renderer } from './render.js';
import { AudioSys } from './audio.js';
import { createInputController } from './input.js';

const GameEngine = (() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const LEVELS = CONFIG.LEVELS || ['stage1', 'stage2', 'stage3'];

  function getDifficultyKeyForLevel(level) {
    const idx = Math.max(0, Math.min(LEVELS.length - 1, (level || 1) - 1));
    return LEVELS[idx];
  }

  const state = {
    status: 'MENU', // 'MENU' | 'PLAYING' | 'PAUSED' | 'LEVEL_CLEAR' | 'GAMEOVER'
    level: 1,
    difficulty: 'stage1',
    score: 0,
    highScore: parseInt(localStorage.getItem(CONFIG.STORAGE_KEY) || '0', 10),
    isClear: false,
    remainingEnemies: 0,
    totalEnemies: 0,
    lives: 3,
    maxLives: 3,
    time: 0,
    playTime: 0,
    shotsFired: 0, // 累计发射子弹数
    shotsHit: 0,   // 累计命中目标（怪物/UFO）子弹数
    ufoHits: 0,    // 累计击落 UFO 数量
    ufoSpawns: 0, // 累计出现 UFO 总数
    shakeTimer: 0,
    shakeIntensity: 0,
    activePowerup: null,
    powerupTimer: 0,
  };

  const uiRects = {
    topPad: { x: 472, y: 14, w: 36, h: 36, r: 12 },
    topMute: { x: 514, y: 14, w: 36, h: 36, r: 12 },
    topPause: { x: 556, y: 14, w: 36, h: 36, r: 12 },

    padLeft: { x: 18, y: CONFIG.LOGIC_HEIGHT - 84, w: 62, h: 62, r: 20 },
    padRight: { x: 92, y: CONFIG.LOGIC_HEIGHT - 84, w: 62, h: 62, r: 20 },
    padFire: { x: CONFIG.LOGIC_WIDTH - 80, y: CONFIG.LOGIC_HEIGHT - 84, w: 62, h: 62, r: 20 },

    startBtn: { x: 0, y: 0, w: 380, h: 52, r: 20 },
    resumeBtn: { x: 0, y: 0, w: 360, h: 50, r: 20 },
    nextLevelBtn: { x: 0, y: 0, w: 370, h: 50, r: 20 },
    restartBtn: { x: 0, y: 0, w: 370, h: 50, r: 20 },
  };

  let powerupDropCount = 0;
  let ufoSpawnCount = 0;
  let padVisible = true;
  let inputCtrl = null;

  let player = null;
  let invaders = [];
  let invaderDir = 1;
  let invaderStepTimer = 0;
  let invaderAnimFrame = 0;
  let invaderStepX = CONFIG.INVADERS.STEP_X;
  let invaderStepDown = CONFIG.INVADERS.STEP_DOWN;
  let playerBullets = [];
  let enemyBullets = [];
  let bunkers = [];
  let powerups = [];
  let particles = [];
  let popups = [];
  let ufo = { active: false, x: 0, y: CONFIG.UFO.Y, dir: 1, timer: 10 };

  function createPlayer() {
    return {
      x: CONFIG.LOGIC_WIDTH / 2,
      y: CONFIG.PLAYFIELD_HEIGHT - CONFIG.PLAYER.Y_OFFSET,
      vx: 0,
      fireCooldown: 0,
      invulnTimer: 0,
      hasShield: false,
    };
  }

  function createBunkers() {
    const list = [];
    const { COUNT, COLS, ROWS, BLOCK_SIZE, Y_OFFSET, TEMPLATE } = CONFIG.BUNKER;

    const rows = Array.isArray(TEMPLATE) && TEMPLATE.length > 0 ? TEMPLATE.length : ROWS;
    const cols = Array.isArray(TEMPLATE) && TEMPLATE.length > 0
      ? Math.max(...TEMPLATE.map((line) => line.length))
      : COLS;

    const bunkerW = cols * BLOCK_SIZE;
    const totalSpan = CONFIG.LOGIC_WIDTH - 96;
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
          const hp = ch === '#' || ch === '2' ? 2 : (ch === '1' ? 1 : 0);
          rowArr.push(hp);
        }
        grid.push(rowArr);
      }
      list.push({ x: startX + b * (bunkerW + spacing), y: startY, cols, rows, grid });
    }
    return list;
  }

  function resolveInvaderLayout(diffCfg, cols) {
    const baseCols = 10;
    const baseWidth = diffCfg.invaderWidth ?? CONFIG.INVADERS.WIDTH;
    const baseHeight = diffCfg.invaderHeight ?? CONFIG.INVADERS.HEIGHT;
    const baseGapX = diffCfg.gapX ?? CONFIG.INVADERS.GAP_X;
    const baseGapY = diffCfg.gapY ?? CONFIG.INVADERS.GAP_Y;
    const baseScale = diffCfg.invaderScale ?? 1;

    const tenColTotalW = baseCols * CONFIG.INVADERS.WIDTH + (baseCols - 1) * CONFIG.INVADERS.GAP_X;
    const sideMargin = Math.max(16, (CONFIG.LOGIC_WIDTH - tenColTotalW) / 2);
    const targetTotalW = CONFIG.LOGIC_WIDTH - sideMargin * 2;

    const rawTotalW = Math.max(1, cols * baseWidth + Math.max(0, cols - 1) * baseGapX);
    const ratio = Math.max(0.35, Math.min(1.5, targetTotalW / rawTotalW));

    return {
      width: baseWidth * ratio,
      height: baseHeight * ratio,
      gapX: baseGapX * ratio,
      gapY: baseGapY * ratio,
      scale: baseScale * ratio,
    };
  }

  function spawnWave() {
    invaders = [];
    invaderDir = 1;
    invaderStepTimer = 0;
    invaderAnimFrame = 0;
    AudioSys.resetBeat();

    state.difficulty = getDifficultyKeyForLevel(state.level);
    const diffCfg = CONFIG.DIFFICULTIES[state.difficulty];

    const template = (Array.isArray(diffCfg.template) && diffCfg.template.length > 0)
      ? diffCfg.template
      : CONFIG.INVADERS.TEMPLATE;

    const symbolMap = CONFIG.INVADERS.SYMBOL_MAP || {};
    const typeCount = CONFIG.INVADERS.TYPES.length;

    const rows = template.length;
    const cols = Math.max(...template.map((line) => line.length));

    const { width, height, gapX, gapY, scale } = resolveInvaderLayout(diffCfg, cols);
    const defaultBottomY = CONFIG.INVADERS.BOTTOM_Y ??
      (CONFIG.INVADERS.START_Y + (rows - 1) * (height + gapY));
    const bottomY = diffCfg.bottomY ?? defaultBottomY;

    invaderStepX = diffCfg.stepX ?? CONFIG.INVADERS.STEP_X;
    invaderStepDown = diffCfg.stepDown ?? CONFIG.INVADERS.STEP_DOWN;

    const totalW = cols * width + (cols - 1) * gapX;
    const offsetX = (CONFIG.LOGIC_WIDTH - totalW) / 2 + width / 2;

    for (let r = 0; r < rows; r++) {
      const line = template[r] || '';
      const rowY = bottomY - (rows - 1 - r) * (height + gapY);

      for (let c = 0; c < cols; c++) {
        const ch = line[c] || '.';
        if (ch === '.' || ch === ' ') continue;

        let typeIndex = symbolMap[ch];
        if (typeIndex === undefined && /^[0-9]$/.test(ch)) {
          typeIndex = Number(ch);
        }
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
    }

    state.totalEnemies = invaders.length;
    state.remainingEnemies = invaders.length;
  }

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
        vy: Math.sin(angle) * speed - 30,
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

  function addPopup(x, y, text, color = '#ffeaa7') {
    if (popups.length > 40) popups.shift();
    popups.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
  }

  function triggerShake(intensity = 6, duration = 0.2) {
    state.shakeIntensity = intensity;
    state.shakeTimer = duration;
  }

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

  function startNewGame() {
    AudioSys.init();
    state.level = 1;
    state.difficulty = getDifficultyKeyForLevel(1);
    const diffCfg = CONFIG.DIFFICULTIES[state.difficulty];

    state.score = 0;
    state.isClear = false;
    state.playTime = 0;
    state.maxLives = CONFIG.PLAYER.MAX_LIVES;
    state.lives = state.maxLives;
    state.activePowerup = null;
    state.powerupTimer = 0;
    state.shakeTimer = 0;
    powerupDropCount = 0;
    ufoSpawnCount = 0;
    state.shotsFired = 0;
    state.shotsHit = 0;
    state.ufoHits = 0;
    state.ufoSpawns = 0;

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
    if (inputCtrl) inputCtrl.state.autoFire = false;
  }

  function advanceToNextLevel() {
    state.level += 1;
    state.difficulty = getDifficultyKeyForLevel(state.level);
    const nextCfg = CONFIG.DIFFICULTIES[state.difficulty];

    // 重置掩体与生命值，并清理上一关遗留状态
    bunkers = createBunkers();
    state.activePowerup = null;
    state.powerupTimer = 0;

    if (player) {
      player.hasShield = false;
      player.invulnTimer = 0;
      player.fireCooldown = 0;
    }

    playerBullets = [];
    enemyBullets = [];
    powerups = [];
    ufo.active = false;
    ufo.timer = 6 + Math.random() * 4;
    ufoSpawnCount = 0;

    spawnWave();
    state.status = 'PLAYING';
    addPopup(
      CONFIG.LOGIC_WIDTH / 2,
      CONFIG.LOGIC_HEIGHT * 0.42,
      `第 ${state.level} 关：${nextCfg.label}！`,
      '#ffeaa7'
    );
  }

  function firePlayerWeapon() {
    const powerId = state.activePowerup?.id;
    const isRapid = powerId === 'rapid';
    const isSpread = powerId === 'spread';
    const isDouble = powerId === 'double';

    player.fireCooldown = isRapid ? CONFIG.PLAYER.RAPID_FIRE_COOLDOWN : CONFIG.PLAYER.BASE_FIRE_COOLDOWN;
    AudioSys.playShoot(isSpread || isDouble);

    if (isSpread) {
      state.shotsFired += 3;
      [-0.22, 0, 0.22].forEach((angle) => {
        playerBullets.push({
          x: player.x,
          y: player.y - 20,
          vx: Math.sin(angle) * CONFIG.PLAYER.BULLET_SPEED,
          vy: -Math.cos(angle) * CONFIG.PLAYER.BULLET_SPEED,
        });
      });
    } else if (isDouble) {
      state.shotsFired += 2;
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
      state.shotsFired += 1;
      playerBullets.push({
        x: player.x,
        y: player.y - 20,
        vx: 0,
        vy: -CONFIG.PLAYER.BULLET_SPEED,
      });
    }
  }

  function enemyTryShoot(dt) {
    const aliveInvaders = invaders.filter((inv) => inv.alive);
    if (aliveInvaders.length === 0) return;

    const diffCfg = CONFIG.DIFFICULTIES[state.difficulty];
    const fireChance = diffCfg.enemyFireRate * dt;
    if (Math.random() > fireChance) return;

    const bottomByCol = new Map();
    aliveInvaders.forEach((inv) => {
      const existing = bottomByCol.get(inv.col);
      if (!existing || inv.row > existing.row) bottomByCol.set(inv.col, inv);
    });

    const shooters = Array.from(bottomByCol.values());
    const chosen = shooters[Math.floor(Math.random() * shooters.length)];
    const maxBullets = diffCfg.enemyCountMult >= 10 ? 10 : 6;
    if (chosen && enemyBullets.length < maxBullets) {
      enemyBullets.push({
        x: chosen.x,
        y: chosen.y + chosen.height * 0.5,
        vy: diffCfg.enemyBulletSpeed,
      });
    }
  }

  function checkBunkerHit(bx, by, radius = 4) {
    const bs = CONFIG.BUNKER.BLOCK_SIZE;
    for (const bunker of bunkers) {
      const bw = bunker.cols * bs;
      const bh = bunker.rows * bs;
      if (bx + radius < bunker.x || bx - radius > bunker.x + bw ||
        by + radius < bunker.y || by - radius > bunker.y + bh) {
        continue;
      }
      const col = Math.floor((bx - bunker.x) / bs);
      const row = Math.floor((by - bunker.y) / bs);
      if (row >= 0 && row < bunker.rows && col >= 0 && col < bunker.cols && bunker.grid[row][col] > 0) {
        bunker.grid[row][col] -= 1;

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

  function update(dt) {
    state.time += dt;
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 260 * dt;
      pt.rot += pt.vRot * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    for (let i = popups.length - 1; i >= 0; i--) {
      const pop = popups[i];
      pop.y -= 36 * dt;
      pop.life -= dt;
      if (pop.life <= 0) popups.splice(i, 1);
    }

    if (state.status !== 'PLAYING') return;
    state.playTime += dt;

    if (state.activePowerup && state.powerupTimer > 0) {
      state.powerupTimer -= dt;
      if (state.powerupTimer <= 0) state.activePowerup = null;
    }

    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.fireCooldown > 0) player.fireCooldown = Math.max(0, player.fireCooldown - dt);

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
    player.x = Math.max(halfW, Math.min(CONFIG.LOGIC_WIDTH - halfW, player.x));

    if ((input.autoFire || input.fire || input.pointerActive) && player.fireCooldown <= 0) {
      firePlayerWeapon();
    }

    const aliveInvaders = invaders.filter((inv) => inv.alive);
    const totalInvaders = Math.max(1, invaders.length);
    const aliveRatio = aliveInvaders.length / totalInvaders;
    const diffCfg = CONFIG.DIFFICULTIES[state.difficulty];
    const swarmSpeedScale = diffCfg.enemyCountMult >= 10 ? 0.65 : 1.0;

    const stepInterval = Math.max(
      CONFIG.INVADERS.MIN_STEP_INTERVAL,
      (CONFIG.INVADERS.BASE_STEP_INTERVAL * swarmSpeedScale * Math.pow(aliveRatio, 0.65)) /
      (diffCfg.enemySpeedMult)
    );

    invaderStepTimer += dt;
    if (invaderStepTimer >= stepInterval && aliveInvaders.length > 0) {
      invaderStepTimer = 0;
      invaderAnimFrame = 1 - invaderAnimFrame;
      AudioSys.playMarchBeat();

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

      if (maxY >= player.y - 18) {
        AudioSys.playGameOver();
        state.isClear = false;
        state.status = 'GAMEOVER';
        return;
      }
    }

    enemyTryShoot(dt);

    const maxUfoCount = CONFIG.UFO.COUNT ?? Infinity;
    if (!ufo.active && ufoSpawnCount < maxUfoCount) {
      ufo.timer -= dt;
      if (ufo.timer <= 0) {
        ufo.active = true;
        ufoSpawnCount += 1;
        state.ufoSpawns += 1;
        ufo.dir = Math.random() < 0.5 ? 1 : -1;
        ufo.x = ufo.dir === 1 ? -35 : CONFIG.LOGIC_WIDTH + 35;
        AudioSys.playUfoWarble();
      }
    }else if (ufo.active) {
      ufo.x += ufo.dir * CONFIG.UFO.SPEED * dt;
      if ((ufo.dir === 1 && ufo.x > CONFIG.LOGIC_WIDTH + 45) ||
        (ufo.dir === -1 && ufo.x < -45)) {
        ufo.active = false;
        ufo.timer = CONFIG.UFO.SPAWN_INTERVAL_MIN +
          Math.random() * (CONFIG.UFO.SPAWN_INTERVAL_MAX - CONFIG.UFO.SPAWN_INTERVAL_MIN);
      }
    }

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
      if (ufo.active && Math.abs(b.x - ufo.x) < 30 && Math.abs(b.y - ufo.y) < 18) {
        state.shotsHit += 1;
        state.ufoHits += 1;
        playerBullets.splice(i, 1);
        ufo.active = false;
        ufo.timer = 16 + Math.random() * 8;
        const bonus = CONFIG.UFO.SCORES[Math.floor(Math.random() * CONFIG.UFO.SCORES.length)];
        const gained = addScore(bonus);
        AudioSys.playUfoHit();
        triggerShake(7, 0.22);
        spawnExplosion(ufo.x, ufo.y, ['#ff6b81', '#ffeaa7', '#7bed9f', '#70a1ff'], 22);
        addPopup(ufo.x, ufo.y, `DONUT +${gained}!`, '#ff9ff3');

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

      let hitEnemy = false;
      for (const inv of invaders) {
        if (!inv.alive) continue;
        if (Math.abs(b.x - inv.x) < inv.width * 0.52 && Math.abs(b.y - inv.y) < inv.height * 0.52) {
          state.shotsHit += 1;
          hitEnemy = true;
          inv.hp -= 1;
          const style = CONFIG.INVADERS.TYPES[inv.typeIndex ?? inv.row];

          if (inv.hp > 0) {
            AudioSys.playBlockChip();
            if (particles.length < 180) {
              spawnExplosion(b.x, b.y, [style.body, '#ffffff'], 5);
            }
            addPopup(inv.x, inv.y - 10, `${inv.hp} HP`, '#f3a8ff');
          } else {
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
      if (Math.abs(eb.x - player.x) < 22 && Math.abs(eb.y - player.y) < 16) {
        enemyBullets.splice(i, 1);
        if (player.invulnTimer > 0) continue;

        if (player.hasShield) {
          player.hasShield = false;
          player.invulnTimer = 1.0;
          AudioSys.playPowerup();
          spawnExplosion(player.x, player.y, ['#7bed9f', '#ffffff'], 16);
          addPopup(player.x, player.y - 24, '护盾抵挡!', '#7bed9f');
          continue;
        }

        state.lives -= 1;
        player.invulnTimer = CONFIG.PLAYER.INVULNERABLE_TIME;
        state.activePowerup = null;
        state.powerupTimer = 0;
        AudioSys.playPlayerHit();
        triggerShake(9, 0.3);
        spawnExplosion(player.x, player.y, ['#ff6b81', '#ffeaa7', '#ffffff'], 20);

        if (state.lives <= 0) {
          AudioSys.playGameOver();
          state.isClear = false;
          state.status = 'GAMEOVER';
          return;
        }
      }
    }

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
          player.hasShield = true;
          if (state.lives < state.maxLives) state.lives += 1;
        } else {
          state.activePowerup = p;
          state.powerupTimer = p.duration ?? CONFIG.POWERUPS2?.DURATION ?? 9.0;
        }
      }
    }

    // 关卡清理判定：除最后一关外弹出过关结算，最后一关全部通关结束
    if (invaders.length > 0 && invaders.every((inv) => !inv.alive)) {
      AudioSys.playWaveClear();
      playerBullets = [];
      enemyBullets = [];
      if (state.level < LEVELS.length) {
        state.status = 'LEVEL_CLEAR';
      } else {
        addPopup(CONFIG.LOGIC_WIDTH / 2, CONFIG.LOGIC_HEIGHT * 0.42, '🎉 ALL CLEAR!', '#7bed9f');
        state.isClear = true;
        state.status = 'GAMEOVER';
      }
    }
  }

  function render() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }

    ctx.save();
    ctx.scale(canvas.width / CONFIG.LOGIC_WIDTH, canvas.height / CONFIG.LOGIC_HEIGHT);

    if (state.shakeTimer > 0) {
      const sx = (Math.random() - 0.5) * 2 * state.shakeIntensity;
      const sy = (Math.random() - 0.5) * 2 * state.shakeIntensity;
      ctx.translate(sx, sy);
    }

    const pressedKey = inputCtrl ? inputCtrl.state.pressedKey : null;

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

  function handleAction(key) {
    AudioSys.init();
    if (key === 'topPad') {
      padVisible = !padVisible;
    } else if (key === 'topMute') {
      AudioSys.setMuted(!AudioSys.isMuted());
    } else if (key === 'topPause') {
      if (state.status === 'PLAYING') state.status = 'PAUSED';
      else if (state.status === 'PAUSED') state.status = 'PLAYING';
    } else if (key === 'nextLevelBtn') {
      advanceToNextLevel();
    } else if (key === 'startBtn' || key === 'restartBtn') {
      startNewGame();
    } else if (key === 'resumeBtn') {
      state.status = 'PLAYING';
    }
  }
  let lastTimestamp = 0;
  function loop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;

    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  /**
   * 测试辅助：一键清除当前屏幕内所有存活怪物（走正常波次/关卡结算流程）
   */
  function clearScreenEnemies() {
    if (state.status !== 'PLAYING') return;

    const aliveList = invaders.filter((inv) => inv.alive);
    if (aliveList.length === 0) return;

    const diffCfg = CONFIG.DIFFICULTIES[state.difficulty];
    const isSwarm = (diffCfg?.enemyCountMult || 1) >= 10;

    aliveList.forEach((inv, idx) => {
      inv.alive = false;
      inv.hp = 0;
      const style = CONFIG.INVADERS.TYPES[inv.typeIndex ?? inv.row];
      if (style && particles.length < 180) {
        spawnExplosion(
          inv.x,
          inv.y,
          [style.body, '#ffffff', '#ffeaa7'],
          isSwarm ? (idx % 3 === 0 ? 3 : 0) : 6
        );
      }
    });

    state.remainingEnemies = 0;
    enemyBullets = [];
    AudioSys.playEnemyPop(0);
    addPopup(CONFIG.LOGIC_WIDTH / 2, CONFIG.LOGIC_HEIGHT * 0.34, '🧹 清屏测试!', '#7bed9f');
  }

  return {
    boot() {
      state.level = 1;
      state.difficulty = getDifficultyKeyForLevel(1);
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
        onClearEnemies: clearScreenEnemies,
        onEnter: () => {
          if (state.status === 'MENU') handleAction('startBtn');
          else if (state.status === 'LEVEL_CLEAR') handleAction('nextLevelBtn');
          else if (state.status === 'GAMEOVER') handleAction('restartBtn');
          else if (state.status === 'PAUSED') handleAction('resumeBtn');
          else if (state.status === 'PLAYING') handleAction('topPause');
        },
        onTogglePause: () => {
          if (state.status === 'PLAYING') state.status = 'PAUSED';
          else if (state.status === 'PAUSED') state.status = 'PLAYING';
        },
      });
      requestAnimationFrame(loop);
    },
  };
})();

GameEngine.boot();