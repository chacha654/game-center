// CabalGame 游戏逻辑与 Canvas 渲染
class CabalGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new InputManager(canvas);

    this.state = 'TITLE'; // TITLE | PLAYING | PAUSED | STAGE_CLEAR | VICTORY | GAMEOVER
    this.levelIndex = 0;
    this.score = 0;
    this.highScore = 10000;

    // 画面震动参数
    this.shakeTimer = 0;
    this.shakeIntensity = 0;

    // 主角状态
    this.player = {
      x: CONFIG.CANVAS_WIDTH / 2,
      y: CONFIG.GROUND_Y,
      crosshairX: CONFIG.CANVAS_WIDTH / 2,
      crosshairY: 300,
      hp: 1,
      lives: CONFIG.PLAYER.INITIAL_LIVES,
      grenades: CONFIG.PLAYER.INITIAL_GRENADES,
      weapon: 'RIFLE',
      weaponTimer: 0,
      fireCooldown: 0,
      isRolling: false,
      rollDir: 1,
      rollTimer: 0,
      rollCooldown: 0,
      invulnTimer: 0,
      walkAnim: 0,
      recoilAnim: 0,
      rollGhosts: []
    };

    // 关卡动态对象集合
    this.covers = [];
    this.enemies = [];
    this.enemyBullets = [];
    this.playerTracers = [];
    this.grenades = [];
    this.pickups = [];
    this.particles = [];
    this.floatingTexts = [];

    // 关卡进度与波次控制
    this.stageProgress = 0;
    this.stageTarget = 100;
    this.spawnTimer = 0;
    this.bossSpawned = false;
    this.celebrationTimer = 0;

    this.lastTime = 0;
    this.loop = this.loop.bind(this);
  }

  start() {
    requestAnimationFrame(this.loop);
  }

  startNewGame() {
    this.score = 0;
    this.levelIndex = 0;
    this.player.lives = CONFIG.PLAYER.INITIAL_LIVES;
    this.player.grenades = CONFIG.PLAYER.INITIAL_GRENADES;
    this.player.weapon = 'RIFLE';
    this.player.weaponTimer = 0;
    this.loadLevel(0);
  }

  loadLevel(index) {
    this.levelIndex = index;
    const lvl = CONFIG.LEVELS[index];
    this.state = 'PLAYING';
    this.stageProgress = 0;
    this.stageTarget = lvl.targetProgress;
    this.spawnTimer = 0.6;
    this.bossSpawned = false;
    this.celebrationTimer = 0;

    // 重置主角位置与状态
    this.player.x = CONFIG.CANVAS_WIDTH / 2;
    this.player.y = CONFIG.GROUND_Y;
    this.player.crosshairX = CONFIG.CANVAS_WIDTH / 2;
    this.player.crosshairY = 290;
    this.player.isRolling = false;
    this.player.invulnTimer = 1.2;
    this.player.rollGhosts = [];

    // 清空残留物
    this.enemies = [];
    this.enemyBullets = [];
    this.playerTracers = [];
    this.grenades = [];
    this.pickups = [];
    this.particles = [];
    this.floatingTexts = [];

    // 生成可破坏掩体
    this.covers = lvl.covers.map((c) => ({
      ...c,
      maxHp: c.hp,
      hitFlash: 0,
      destroyed: false
    }));
  }

  addShake(intensity, duration = 0.2) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity * 0.5);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  addFloatingText(x, y, text, color = '#ffffff') {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 0.9,
      maxLife: 0.9
    });
  }

  /**
   * 推进关卡进度（击杀敌人或破坏掩体时调用）
   */
  advanceProgress(amount) {
    if (this.state !== 'PLAYING') return;
    this.stageProgress = Math.min(this.stageTarget, this.stageProgress + amount);
    if (this.stageProgress >= this.stageTarget) {
      this.triggerStageClear();
    }
  }

  triggerStageClear() {
    this.state = 'STAGE_CLEAR';
    this.celebrationTimer = 3.2;
    this.enemyBullets = [];
    this.grenades = [];
    sfx.stageClear();

    // 场景内剩余敌人全部炸飞并加分
    this.enemies.forEach((e) => {
      this.spawnExplosion(e.x, e.y - 15, 28, '#f97316');
      this.score += 200;
    });
    this.enemies = [];
  }

  /**
   * 主循环更新
   */
  loop(timestamp) {
    if (!this.lastTime) this.lastTime = timestamp;
    const dt = Math.min(0.05, (timestamp - this.lastTime) / 1000);
    this.lastTime = timestamp;

    this.update(dt);
    this.render();
    this.input.clearFrameTriggers();

    requestAnimationFrame(this.loop);
  }

  update(dt) {
    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      if (this.shakeTimer <= 0) this.shakeIntensity = 0;
    }

    // 处理标题、过关、通关、失败界面的交互跳转
    if (this.state === 'TITLE') {
      if (
        this.input.justPressed.fire ||
        this.input.justPressed.roll ||
        this.input.justPressed.enter
      ) {
        this.startNewGame();
      }
      return;
    }

    if (this.state === 'VICTORY' || this.state === 'GAMEOVER') {
      if (
        this.input.justPressed.fire ||
        this.input.justPressed.roll ||
        this.input.justPressed.enter
      ) {
        this.startNewGame();
      }
      return;
    }

    if (this.state === 'PAUSED') {
      if (this.input.justPressed.enter) {
        this.state = 'PLAYING';
      }
      return;
    }

    // 过关庆祝动画阶段（经典背影欢呼跑向下一关）
    if (this.state === 'STAGE_CLEAR') {
      this.celebrationTimer -= dt;
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);

      // 主角向画面中央移动，随后高举双手跳跃欢呼并向远景跑去
      const targetX = CONFIG.CANVAS_WIDTH / 2;
      if (this.celebrationTimer > 1.2) {
        const diff = targetX - this.player.x;
        if (Math.abs(diff) > 3) {
          this.player.x += Math.sign(diff) * 180 * dt;
        }
      } else {
        // 最后 1.2 秒跑向远方地平线
        this.player.y -= 170 * dt;
      }

      if (this.celebrationTimer <= 0) {
        if (this.levelIndex + 1 < CONFIG.LEVELS.length) {
          this.loadLevel(this.levelIndex + 1);
        } else {
          this.state = 'VICTORY';
        }
      }
      return;
    }

    // Debug 快捷键 P：直接清空当前关卡进度测试过关
    if (this.input.justPressed.skipStage) {
      this.advanceProgress(this.stageTarget);
      return;
    }

    // 在 PLAYING 分支（正常战斗更新之前）加入：
    if (this.input.justPressed.enter) {
      this.state = 'PAUSED';
      this.input.keys.fire = false;
      this.input.keys.roll = false;
      this.input.keys.grenade = false;
      return;
    }

    // 正常战斗更新
    this.updatePlayer(dt);
    this.updateSpawning(dt);
    this.updateEnemies(dt);
    this.updateEnemyBullets(dt);
    this.updateGrenades(dt);
    this.updatePickups(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    if (this.score > this.highScore) {
      this.highScore = this.score;
    }
  }

  /**
   * 核心机制：人在前、准星在后 + 翻滚无敌帧 + 武器开火
   */
  updatePlayer(dt) {
    const p = this.player;

    if (p.invulnTimer > 0) p.invulnTimer -= dt;
    if (p.rollCooldown > 0) p.rollCooldown -= dt;
    if (p.fireCooldown > 0) p.fireCooldown -= dt;
    if (p.recoilAnim > 0) p.recoilAnim -= dt * 8;

    // 特殊武器倒计时
    if (p.weapon !== 'RIFLE') {
      p.weaponTimer -= dt;
      if (p.weaponTimer <= 0) {
        p.weapon = 'RIFLE';
        this.addFloatingText(p.x, p.y - 45, '恢复默认步枪', '#cbd5e1');
      }
    }

    // 1. 触发侧向翻滚（无敌帧躲避）
    if (this.input.justPressed.roll && !p.isRolling && p.rollCooldown <= 0) {
      p.isRolling = true;
      p.rollTimer = CONFIG.PLAYER.ROLL_DURATION;
      p.rollCooldown = CONFIG.PLAYER.ROLL_COOLDOWN;
      p.invulnTimer = Math.max(p.invulnTimer, CONFIG.PLAYER.ROLL_INVULN);
      // 翻滚方向优先取当前按下的左右键，否则朝向准星方向
      if (this.input.keys.left) p.rollDir = -1;
      else if (this.input.keys.right) p.rollDir = 1;
      else p.rollDir = p.crosshairX >= p.x ? 1 : -1;
      sfx.roll();
    }

    // 2. 翻滚位移或常规移动/瞄准
    if (p.isRolling) {
      p.rollTimer -= dt;
      p.x += p.rollDir * CONFIG.PLAYER.ROLL_SPEED * dt;
      p.x = Math.max(32, Math.min(CONFIG.CANVAS_WIDTH - 32, p.x));

      // 记录残影
      if (Math.random() < 0.65) {
        p.rollGhosts.push({ x: p.x, y: p.y, alpha: 0.65, dir: p.rollDir });
      }

      if (p.rollTimer <= 0) {
        p.isRolling = false;
      }
    } else {
      // 鼠标模式：鼠标直接定位准星，左右键随时移动主角
      if (this.input.mouseActive) {
        p.crosshairX = this.input.mouseX;
        p.crosshairY = this.input.mouseY;

        let moveX = 0;
        if (this.input.keys.left) moveX -= 1;
        if (this.input.keys.right) moveX += 1;
        if (moveX !== 0) {
          p.x += moveX * CONFIG.PLAYER.SPEED * dt;
          p.walkAnim += dt * 12;
        }
      } else {
        // 经典 FC《勇士们》单十字键逻辑：
        // 按住射击时：主角站桩开火，十字键移动准星！
        // 松开射击时：十字键左右移动主角，上下微调准星高度！
        if (this.input.keys.fire) {
          let cx = 0, cy = 0;
          if (this.input.keys.left) cx -= 1;
          if (this.input.keys.right) cx += 1;
          if (this.input.keys.up) cy -= 1;
          if (this.input.keys.down) cy += 1;
          p.crosshairX += cx * CONFIG.PLAYER.CROSSHAIR_SPEED * dt;
          p.crosshairY += cy * CONFIG.PLAYER.CROSSHAIR_SPEED * dt;
        } else {
          let moveX = 0;
          if (this.input.keys.left) moveX -= 1;
          if (this.input.keys.right) moveX += 1;
          if (moveX !== 0) {
            p.x += moveX * CONFIG.PLAYER.SPEED * dt;
            // 准星跟随主角水平微幅联动，保持手感顺滑
            p.crosshairX += moveX * CONFIG.PLAYER.SPEED * 2 * dt;
            p.walkAnim += dt * 12;
          }
          if (this.input.keys.up) p.crosshairY -= CONFIG.PLAYER.CROSSHAIR_SPEED * 0.8 * dt;
          if (this.input.keys.down) p.crosshairY += CONFIG.PLAYER.CROSSHAIR_SPEED * 0.8 * dt;
        }
      }

      // 边界限制
      p.x = Math.max(32, Math.min(CONFIG.CANVAS_WIDTH - 32, p.x));
      p.crosshairX = Math.max(20, Math.min(CONFIG.CANVAS_WIDTH - 20, p.crosshairX));
      p.crosshairY = Math.max(CONFIG.PLAYFIELD_TOP, Math.min(CONFIG.PLAYFIELD_BOTTOM, p.crosshairY));
    }

    // 更新翻滚残影透明度
    for (let i = p.rollGhosts.length - 1; i >= 0; i--) {
      p.rollGhosts[i].alpha -= dt * 2.8;
      if (p.rollGhosts[i].alpha <= 0) p.rollGhosts.splice(i, 1);
    }

    // 3. 射击判定（翻滚中不可开火）
    if (this.input.keys.fire && !p.isRolling && p.fireCooldown <= 0) {
      this.fireWeapon();
    }

    // 4. 投掷手雷判定
    if (this.input.justPressed.grenade && p.grenades > 0 && !p.isRolling) {
      this.throwGrenade();
    }
  }

  /**
   * 玩家开火：瞬间命中准星散布范围并生成曳光弹特效
   */
  fireWeapon() {
    const p = this.player;
    const w = CONFIG.WEAPONS[p.weapon];
    p.fireCooldown = w.fireRate;
    p.recoilAnim = 1.0;
    sfx.shoot(p.weapon);

    for (let i = 0; i < w.pellets; i++) {
      const offsetX = (Math.random() - 0.5) * w.spread * 2;
      const offsetY = (Math.random() - 0.5) * w.spread * 1.4;
      const hitX = p.crosshairX + offsetX;
      const hitY = p.crosshairY + offsetY;

      // 添加枪口到落点的曳光弹轨迹
      this.playerTracers.push({
        startX: p.x + (hitX >= p.x ? 8 : -8),
        startY: p.y - 26,
        endX: hitX,
        endY: hitY,
        color: w.color,
        life: 0.08
      });

      this.resolveBulletImpact(hitX, hitY, w.damage);
    }
  }

  /**
   * 子弹落点判定：优先检测敌人（未躲在完整掩体后），再检测掩体与敌方子弹
   */
  resolveBulletImpact(x, y, damage) {
    let hitSomething = false;

    // 1. 击落迎面飞来的敌方炮弹/手雷（经典街机爽点）
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      if (b.destructible && Math.hypot(b.x - x, b.y - y) < 16) {
        this.spawnSpark(b.x, b.y, '#38bdf8');
        this.enemyBullets.splice(i, 1);
        this.score += 50;
        hitSomething = true;
      }
    }

    // 2. 检测是否击中掩体（如果敌人蹲在未摧毁的掩体后，掩体会挡住子弹）
    let blockedByCover = false;
    for (const c of this.covers) {
      if (c.destroyed || c.type === 'roadblock') continue;
      if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) {
        blockedByCover = true;
        this.damageCover(c, damage);
        this.spawnSpark(x, y, '#fef08a');
        hitSomething = true;
        break;
      }
    }

    // 3. 检测敌人命中
    if (!blockedByCover) {
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        const hw = e.w * 0.55;
        const hh = e.h * 0.55;
        if (Math.abs(x - e.x) <= hw && Math.abs(y - (e.y - e.h * 0.45)) <= hh) {
          this.damageEnemy(e, damage);
          this.spawnSpark(x, y, '#ef4444');
          hitSomething = true;
          break;
        }
      }
    }

    // 打空地面或墙壁激起尘土
    if (!hitSomething) {
      this.spawnSpark(x, y, '#94a3b8');
    }
  }

  damageCover(cover, damage, source = 'player') {
    if (cover.destroyed) return;
    cover.hp -= damage;
    cover.hitFlash = 0.08;

    if (cover.hp <= 0) {
      cover.destroyed = true;
      if (source === 'player') {
        this.score += 150;
        this.advanceProgress(6);
      }

      // 油桶引爆：触发大范围爆炸伤害周围敌人和掩体！
      if (cover.type === 'barrel') {
        sfx.explosion(true);
        this.addShake(8, 0.35);
        const cx = cover.x + cover.w / 2;
        const cy = cover.y + cover.h / 2;
        this.spawnExplosion(cx, cy, CONFIG.BARREL.BLAST_RADIUS, '#ef4444');
        this.addFloatingText(cx, cy - 20, '油桶引爆!', '#fb923c');
        this.applyAreaDamage(cx, cy, CONFIG.BARREL.BLAST_RADIUS, CONFIG.BARREL.DAMAGE);
      } else {
        sfx.explosion(false);
        this.addShake(4, 0.18);
        const cx = cover.x + cover.w / 2;
        const cy = cover.y + cover.h / 2;
        this.spawnExplosion(cx, cy, 38, '#eab308');
        if (source === 'player') this.maybeSpawnPickup(cx, cy);
      }
    }
  }

  damageEnemy(enemy, damage) {
    enemy.hp -= damage;
    enemy.hitFlash = 0.08;
    if (enemy.hp <= 0 && !enemy.dead) {
      enemy.dead = true;
      const isBoss = enemy.type === 'jeep' || enemy.type === 'chopper';
      sfx.explosion(isBoss);
      this.addShake(isBoss ? 5 : 0, isBoss ? 0.4 : 0);

      const cy = enemy.y - enemy.h * 0.4;
      this.spawnExplosion(enemy.x, cy, isBoss ? 65 : 28, '#f97316');
      this.score += enemy.score;
      this.advanceProgress(enemy.progressValue);
      this.addFloatingText(enemy.x, cy - 15, `+${enemy.score}`, '#fde047');

      if (isBoss || Math.random() < 0.22) {
        this.maybeSpawnPickup(enemy.x, enemy.y, isBoss);
      }
    }
  }

  applyAreaDamage(cx, cy, radius, damage) {
    this.enemies.forEach((e) => {
      const dist = Math.hypot(e.x - cx, (e.y - e.h * 0.4) - cy);
      if (dist <= radius + e.w * 0.4) {
        this.damageEnemy(e, damage);
      }
    });
    this.covers.forEach((c) => {
      if (!c.destroyed) {
        const dist = Math.hypot((c.x + c.w / 2) - cx, (c.y + c.h / 2) - cy);
        if (dist <= radius + 20) {
          this.damageCover(c, damage * 0.75);
        }
      }
    });
  }

  /**
   * 道具掉落逻辑（S散弹、M机枪、G手雷、勋章加分）
   */
  maybeSpawnPickup(x, y, guaranteed = false) {
    if (!guaranteed && Math.random() > 0.42) return;
    const roll = Math.random();
    let type = 'MEDAL';
    if (roll < 0.28) type = 'MACHINE';
    else if (roll < 0.56) type = 'SHOTGUN';
    else if (roll < 0.78) type = 'GRENADE';

    this.pickups.push({
      x,
      y,
      vy: 95,
      type,
      life: 11.0,
      bob: 0
    });
  }

  throwGrenade() {
    const p = this.player;
    p.grenades--;
    sfx.roll();
    this.grenades.push({
      startX: p.x,
      startY: p.y - 25,
      targetX: p.crosshairX,
      targetY: p.crosshairY,
      timer: 0,
      duration: CONFIG.GRENADE.FLIGHT_TIME
    });
  }

  updateGrenades(dt) {
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.timer += dt;
      if (g.timer >= g.duration) {
        // 手雷落地爆炸
        sfx.explosion(true);
        this.addShake(7, 0.28);
        this.spawnExplosion(g.targetX, g.targetY, CONFIG.GRENADE.BLAST_RADIUS, '#f59e0b');
        this.applyAreaDamage(g.targetX, g.targetY, CONFIG.GRENADE.BLAST_RADIUS, CONFIG.GRENADE.DAMAGE);
        // 清除爆炸圈内的敌方子弹
        for (let j = this.enemyBullets.length - 1; j >= 0; j--) {
          const b = this.enemyBullets[j];
          if (Math.hypot(b.x - g.targetX, b.y - g.targetY) <= CONFIG.GRENADE.BLAST_RADIUS) {
            this.enemyBullets.splice(j, 1);
          }
        }
        this.grenades.splice(i, 1);
      }
    }
  }

  /**
   * 敌人波次生成与小 Boss 触发
   */
  updateSpawning(dt) {
    const lvl = CONFIG.LEVELS[this.levelIndex];

    // 关卡进度达到 45% 时刷出关卡小 Boss（吉普车 / 武装直升机）
    if (!this.bossSpawned && this.stageProgress >= lvl.targetProgress * 0.45) {
      this.bossSpawned = true;
      this.spawnBoss(lvl.bossType);
    }

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.enemies.length < lvl.maxEnemies) {
      this.spawnTimer = lvl.spawnInterval * (0.8 + Math.random() * 0.4);
      this.spawnRegularEnemy(lvl);
    }
  }

  spawnRegularEnemy(lvl) {
    const r = Math.random();
    let type = 'rifleman';
    if (r < lvl.enemyWeights.rifleman) type = 'rifleman';
    else if (r < lvl.enemyWeights.rifleman + lvl.enemyWeights.grenadier) type = 'grenadier';
    else type = 'rusher';

    const fromLeft = Math.random() < 0.5;
    const spawnX = fromLeft ? -25 : CONFIG.CANVAS_WIDTH + 25;
    const laneY = type === 'rusher' ? 385 + Math.random() * 55 : 255 + Math.random() * 120;

    this.enemies.push({
      type,
      x: spawnX,
      y: laneY,
      w: 28,
      h: 42,
      hp: type === 'rusher' ? 24 : 32,
      maxHp: type === 'rusher' ? 24 : 32,
      speed: type === 'rusher' ? 125 : 75,
      dir: fromLeft ? 1 : -1,
      stateTimer: 1.0 + Math.random() * 1.5,
      shootTimer: 1.3 + Math.random() * 1.4,
      isCrouching: false,
      hitFlash: 0,
      dead: false,
      score: type === 'grenadier' ? 350 : 250,
      progressValue: 7,
      anim: Math.random() * 6
    });
  }

  spawnBoss(bossType) {
    if (bossType === 'jeep') {
      this.addFloatingText(CONFIG.CANVAS_WIDTH / 2, 175, '警告：装甲吉普车接近!', '#ef4444');
      this.enemies.push({
        type: 'jeep',
        x: -70,
        y: 318,
        w: 96,
        h: 52,
        hp: 260,
        maxHp: 260,
        speed: 95,
        dir: 1,
        shootTimer: 1.5,
        hitFlash: 0,
        dead: false,
        score: 2000,
        progressValue: 28,
        anim: 0
      });
    } else {
      this.addFloatingText(CONFIG.CANVAS_WIDTH / 2, 162, '警告：武装直升机来袭!', '#ef4444');
      this.enemies.push({
        type: 'chopper',
        x: CONFIG.CANVAS_WIDTH + 80,
        y: 206,
        w: 115,
        h: 54,
        hp: 340,
        maxHp: 340,
        speed: 115,
        dir: -1,
        shootTimer: 1.2,
        hitFlash: 0,
        dead: false,
        score: 3000,
        progressValue: 35,
        anim: 0
      });
    }
  }

  updateEnemies(dt) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.dead) {
        this.enemies.splice(i, 1);
        continue;
      }
      if (e.hitFlash > 0) e.hitFlash -= dt;
      e.anim += dt * 10;

      // 载具 Boss 行为逻辑
      if (e.type === 'jeep' || e.type === 'chopper') {
        e.x += e.dir * e.speed * dt;
        if (e.type === 'chopper') {
          e.y = 200 + Math.sin(e.anim * 0.4) * 14;
        }
        if (e.x > CONFIG.CANVAS_WIDTH - 75) e.dir = -1;
        if (e.x < 75) e.dir = 1;

        e.shootTimer -= dt;
        if (e.shootTimer <= 0) {
          e.shootTimer = e.type === 'chopper' ? 1.15 : 1.45;
          // 发射三连发扇形或重型炮弹
          this.fireEnemyBullet(e.x, e.y - 12, this.player.x, this.player.y - 18, 220, true);
          if (e.type === 'chopper') {
            this.fireEnemyBullet(e.x - 20, e.y - 10, this.player.x - 55, this.player.y - 18, 200, false);
            this.fireEnemyBullet(e.x + 20, e.y - 10, this.player.x + 55, this.player.y - 18, 200, false);
          }
        }
        continue;
      }

      // 普通步兵 / 掷弹兵 / 突击兵行为
      e.stateTimer -= dt;
      if (e.type === 'rusher') {
        // 左右快速穿梭并开火
        e.x += e.dir * e.speed * dt;
        if (e.x > CONFIG.CANVAS_WIDTH - 40) e.dir = -1;
        if (e.x < 40) e.dir = 1;
      } else {
        // 步兵与掷弹兵：跑动一段时间后停下蹲伏射击
        if (!e.isCrouching) {
          e.x += e.dir * e.speed * dt;
          if (e.x > CONFIG.CANVAS_WIDTH - 45) e.dir = -1;
          if (e.x < 45) e.dir = 1;
          if (e.stateTimer <= 0) {
            e.isCrouching = true;
            e.stateTimer = 1.8 + Math.random() * 1.2;
          }
        } else if (e.stateTimer <= 0) {
          e.isCrouching = false;
          e.dir = Math.random() < 0.5 ? -1 : 1;
          e.stateTimer = 1.2 + Math.random() * 1.2;
        }
      }

      // 敌兵开火
      e.shootTimer -= dt;
      if (e.shootTimer <= 0) {
        if (e.type === 'grenadier') {
          e.shootTimer = 2.6 + Math.random() * 1.0;
          this.fireEnemyBullet(e.x, e.y - 24, this.player.x + (Math.random() - 0.5) * 40, this.player.y - 15, 195, true);
        } else {
          e.shootTimer = 1.9 + Math.random() * 1.2;
          this.fireEnemyBullet(e.x, e.y - 22, this.player.x + (Math.random() - 0.5) * 30, this.player.y - 18, 210, false);
        }
      }
    }
  }

  /**
   * 发射敌方子弹（包含纵深透视缩放感）
   */
  fireEnemyBullet(startX, startY, targetX, targetY, speed, destructible = false) {
    const dx = targetX - startX;
    const dy = targetY - startY;
    const dist = Math.hypot(dx, dy) || 1;
    this.enemyBullets.push({
      startX,
      startY,
      x: startX,
      y: startY,
      vx: (dx / dist) * speed,
      vy: (dy / dist) * speed,
      totalDist: dist,
      destructible,
      damage: CONFIG.ENEMY_BULLET.DAMAGE,
      age: 0
    });
  }

  updateEnemyBullets(dt) {
    const p = this.player;
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.age += dt;

      // 计算子弹飞行进度（0 -> 1），用于透视缩放大小（越靠近主角越大）
      const traveled = Math.hypot(b.x - b.startX, b.y - b.startY);
      const progress = Math.min(1.2, traveled / b.totalDist);
      b.scale = 0.45 + progress * 0.95;

      // 己方路障拦截敌方子弹，但不会挡住玩家射击
      const blockingCover = this.covers.find((c) =>
        !c.destroyed &&
        c.faction === 0 &&
        b.x >= c.x && b.x <= c.x + c.w &&
        b.y >= c.y && b.y <= c.y + c.h
      );
      if (blockingCover) {
        this.spawnSpark(b.x, b.y, '#facc15');
        this.damageCover(blockingCover, b.damage, 'enemy');
        this.enemyBullets.splice(i, 1);
        continue;
      }

      // 命中主角判定（仅当子弹接近地面高度，且主角处于非无敌状态）
      if (b.y >= p.y - 34 && b.y <= p.y + 8) {
        if (Math.abs(b.x - p.x) <= CONFIG.PLAYER.HITBOX_RADIUS) {
          if (p.invulnTimer <= 0 && !p.isRolling) {
            this.damagePlayer(b.damage);
            this.enemyBullets.splice(i, 1);
            continue;
          }
        }
      }

      // 飞出屏幕底部移除
      if (b.y > CONFIG.CANVAS_HEIGHT + 20 || b.x < -30 || b.x > CONFIG.CANVAS_WIDTH + 30) {
        this.enemyBullets.splice(i, 1);
      }
    }
  }

  damagePlayer(damage) {
    const p = this.player;
    p.hp -= damage;
    if (p.hp <= 0) {
      p.lives--;
      p.hp = 1;
    }
    p.weapon = 'RIFLE';
    p.weaponTimer = 0;
    p.invulnTimer = CONFIG.PLAYER.RESPAWN_INVULN;
    sfx.hitPlayer();
    this.addShake(10, 0.35);
    this.spawnExplosion(p.x, p.y - 20, 42, '#ef4444');
    this.addFloatingText(p.x, p.y - 45, '中弹!', '#ef4444');

    if (p.lives <= 0) {
      this.state = 'GAMEOVER';
    }
  }

  /**
   * 道具掉落落地并供主角拾取
   */
  updatePickups(dt) {
    const p = this.player;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const item = this.pickups[i];
      item.life -= dt;
      item.bob += dt * 6;

      if (item.y < CONFIG.GROUND_Y - 12) {
        item.y += item.vy * dt;
      }

      // 主角走过去拾取道具
      if (Math.abs(item.x - p.x) < 30 && Math.abs(item.y - (p.y - 16)) < 32) {
        sfx.powerup();
        if (item.type === 'MACHINE') {
          p.weapon = 'MACHINE';
          p.weaponTimer = CONFIG.WEAPONS.MACHINE.duration;
          this.addFloatingText(p.x, p.y - 48, '重机枪 (M)!', '#38bdf8');
        } else if (item.type === 'SHOTGUN') {
          p.weapon = 'SHOTGUN';
          p.weaponTimer = CONFIG.WEAPONS.SHOTGUN.duration;
          this.addFloatingText(p.x, p.y - 48, '散弹枪 (S)!', '#fb923c');
        } else if (item.type === 'GRENADE') {
          p.grenades = Math.min(9, p.grenades + 3);
          this.addFloatingText(p.x, p.y - 48, '手雷 +3!', '#facc15');
        } else {
          this.score += 1000;
          this.addFloatingText(p.x, p.y - 48, '勋章 +1000!', '#fde047');
        }
        this.pickups.splice(i, 1);
        continue;
      }

      if (item.life <= 0) {
        this.pickups.splice(i, 1);
      }
    }
  }

  spawnExplosion(x, y, radius, mainColor) {
    this.particles.push({
      type: 'ring',
      x,
      y,
      radius: 6,
      maxRadius: radius,
      color: mainColor,
      life: 0.28,
      maxLife: 0.28
    });

    const count = Math.min(24, Math.floor(radius * 0.45));
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * (radius * 2.2);
      this.particles.push({
        type: 'spark',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        size: 3 + Math.random() * 4,
        color: i % 2 === 0 ? mainColor : '#fef08a',
        life: 0.25 + Math.random() * 0.25,
        maxLife: 0.5
      });
    }
  }

  spawnSpark(x, y, color) {
    for (let i = 0; i < 4; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 30 + Math.random() * 80;
      this.particles.push({
        type: 'spark',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.5,
        color,
        life: 0.14,
        maxLife: 0.14
      });
    }
  }

  updateParticles(dt) {
    for (let i = this.playerTracers.length - 1; i >= 0; i--) {
      this.playerTracers[i].life -= dt;
      if (this.playerTracers[i].life <= 0) this.playerTracers.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.type === 'ring') {
        const prog = 1 - pt.life / pt.maxLife;
        pt.radius = 6 + (pt.maxRadius - 6) * prog;
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 180 * dt;
      }
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
  }

  updateFloatingTexts(dt) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 28 * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  /**
   * ==========================================================================
   * 5. Canvas 矢量渲染管线（景深分层 + 复古卡通街机质感）
   * ==========================================================================
   */
  render() {
    const ctx = this.ctx;
    ctx.save();

    // 屏幕震动偏移
    if (this.shakeIntensity > 0) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity * 2;
      const sy = (Math.random() - 0.5) * this.shakeIntensity * 2;
      ctx.translate(sx, sy);
    }

    // 1. 绘制关卡背景（远景天空、山脉/基地围墙、纵深沙地/水泥地面）
    this.drawBackground(ctx);

    // 2. 绘制手雷落点预警圈
    this.drawGrenades(ctx);

    // 3. 按 Y 轴深度排序渲染掩体与敌人（还原纵深遮挡关系）
    const renderList = [];
    this.covers.forEach((c) => {
      if (!c.destroyed) renderList.push({ sortY: c.y + c.h, kind: 'cover', obj: c });
    });
    this.enemies.forEach((e) => {
      renderList.push({ sortY: e.y, kind: 'enemy', obj: e });
    });
    renderList.sort((a, b) => a.sortY - b.sortY);

    renderList.forEach((item) => {
      if (item.kind === 'cover') this.drawCover(ctx, item.obj);
      else this.drawEnemy(ctx, item.obj);
    });

    // 4. 绘制掉落道具
    this.drawPickups(ctx);

    // 5. 绘制玩家曳光弹
    this.playerTracers.forEach((t) => {
      ctx.strokeStyle = t.color;
      ctx.lineWidth = 2;
      ctx.globalAlpha = Math.max(0, t.life / 0.08);
      ctx.beginPath();
      ctx.moveTo(t.startX, t.startY);
      ctx.lineTo(t.endX, t.endY);
      ctx.stroke();
      ctx.globalAlpha = 1;
    });

    // 6. 绘制近景主角突击队员（背影视角）
    this.drawPlayer(ctx);

    // 7. 绘制迎面飞来的敌方子弹（带透视缩放与阴影）
    this.drawEnemyBullets(ctx);

    // 8. 绘制爆炸粒子与飘字
    this.drawParticles(ctx);
    this.drawFloatingTexts(ctx);

    // 9. 绘制准星（仅战斗中显示）
    if (this.state === 'PLAYING') {
      this.drawCrosshair(ctx);
    }

    // 10. 绘制顶部/底部经典街机 HUD（生命、手雷、武器、ENEMY 红色进度条）
    this.drawHUD(ctx);

    // 11. 绘制状态覆盖层（开始界面 / 过关欢呼字幕 / 通关 / 失败）
    this.drawOverlayScreens(ctx);

    ctx.restore();
  }

  drawBackground(ctx) {
    const lvl = CONFIG.LEVELS[this.levelIndex] || CONFIG.LEVELS[0];
    const theme = lvl.theme;

    // 天空渐变
    const skyGrad = ctx.createLinearGradient(0, 0, 0, CONFIG.HORIZON_Y);
    if (theme === 'fortress') {
      skyGrad.addColorStop(0, '#1e3a8a');
      skyGrad.addColorStop(1, '#60a5fa');
    } else if (theme === 'canyon') {
      skyGrad.addColorStop(0, '#c2410c');
      skyGrad.addColorStop(1, '#fdba74');
    } else if (theme === 'night') {
      skyGrad.addColorStop(0, '#090d16');
      skyGrad.addColorStop(1, '#1e293b');
    } else {
      skyGrad.addColorStop(0, '#0284c7');
      skyGrad.addColorStop(1, '#bae6fd');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.HORIZON_Y);

    // 远景山脉或基地剪影
    if (theme === 'fortress') ctx.fillStyle = '#334155';
    else if (theme === 'canyon') ctx.fillStyle = '#9a3412';
    else if (theme === 'night') ctx.fillStyle = '#0f172a';
    else ctx.fillStyle = '#d97706';

    ctx.beginPath();
    ctx.moveTo(0, CONFIG.HORIZON_Y);
    ctx.lineTo(112, 148);
    ctx.lineTo(238, 181);
    ctx.lineTo(388, 135);
    ctx.lineTo(550, 178);
    ctx.lineTo(700, 144);
    ctx.lineTo(800, 175);
    ctx.lineTo(800, CONFIG.HORIZON_Y);
    ctx.closePath();
    ctx.fill();

    // 纵深战场地面
    const groundGrad = ctx.createLinearGradient(0, CONFIG.HORIZON_Y, 0, CONFIG.CANVAS_HEIGHT);
    if (theme === 'fortress') {
      groundGrad.addColorStop(0, '#64748b');
      groundGrad.addColorStop(0.5, '#475569');
      groundGrad.addColorStop(1, '#334155');
    } else if (theme === 'canyon') {
      groundGrad.addColorStop(0, '#fb923c');
      groundGrad.addColorStop(0.5, '#ea580c');
      groundGrad.addColorStop(1, '#7c2d12');
    } else if (theme === 'night') {
      groundGrad.addColorStop(0, '#334155');
      groundGrad.addColorStop(0.5, '#1e293b');
      groundGrad.addColorStop(1, '#0f172a');
    } else {
      groundGrad.addColorStop(0, '#fcd34d');
      groundGrad.addColorStop(0.45, '#f59e0b');
      groundGrad.addColorStop(1, '#b45309');
    }
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, CONFIG.HORIZON_Y, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT - CONFIG.HORIZON_Y);

    // 透视地面纹理线（增强纵深感）
    ctx.strokeStyle = (theme === 'fortress' || theme === 'night')
      ? 'rgba(255,255,255,0.12)'
      : 'rgba(120,53,15,0.16)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i <= 5; i++) {
      const y = CONFIG.HORIZON_Y + Math.pow(i / 5, 1.4) * (CONFIG.CANVAS_HEIGHT - CONFIG.HORIZON_Y);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CONFIG.CANVAS_WIDTH, y);
      ctx.stroke();
    }

    // 主角底部战壕防线
    ctx.fillStyle = (theme === 'fortress' || theme === 'night') ? '#1e293b' : '#78350f';
    ctx.fillRect(0, CONFIG.GROUND_Y + 8, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT - CONFIG.GROUND_Y);
  }

  drawCover(ctx, c) {
    ctx.save();
    if (c.hitFlash > 0) {
      c.hitFlash -= 0.016;
      ctx.filter = 'brightness(1.8)';
    }

    // 地面阴影
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(c.x + c.w / 2, c.y + c.h, c.w * 0.52, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (c.type === 'sandbag') {
      // 沙袋堆
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      const rows = 2;
      const cols = 3;
      const bw = c.w / cols;
      const bh = c.h / rows;
      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const bx = c.x + col * bw + (r % 2 === 1 ? 3 : 0);
          const by = c.y + r * bh;
          ctx.beginPath();
          ctx.roundRect(bx, by, bw - 2, bh - 1, 6);
          ctx.fill();
          ctx.stroke();
        }
      }
    } else if (c.type === 'crate') {
      // 军用补给木箱
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.strokeRect(c.x, c.y, c.w, c.h);
      // 对角加固木条
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(c.x + c.w, c.y + c.h);
      ctx.moveTo(c.x + c.w, c.y);
      ctx.lineTo(c.x, c.y + c.h);
      ctx.stroke();
    } else if (c.type === 'barrel') {
      // 红色高爆油桶
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.w, c.h, 6);
      ctx.fill();
      ctx.stroke();
      // 黄色警示带
      ctx.fillStyle = '#facc15';
      ctx.fillRect(c.x + 2, c.y + c.h * 0.35, c.w - 4, 8);
      ctx.fillStyle = '#7f1d1d';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TNT', c.x + c.w / 2, c.y + c.h * 0.35 + 7);
} else if (c.type === 'roadblock') {
      // 己方防弹路障（严格裁剪在边框内）
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.w, c.h, 5);
      ctx.fillStyle = '#365314';
      ctx.fill();

      ctx.clip(); // 后续斜条与描边均限制在路障内部

      ctx.fillStyle = '#facc15';
      const stripeW = Math.max(8, c.h * 0.24);
      const step = stripeW * 2.1;
      const slant = c.h * 0.36;
      for (let x = c.x - slant; x < c.x + c.w + slant; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, c.y + c.h);
        ctx.lineTo(x + slant, c.y);
        ctx.lineTo(x + slant + stripeW, c.y);
        ctx.lineTo(x + stripeW, c.y + c.h);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();

      // 最后再描一层外边框，盖住可能露出的锯齿
      ctx.strokeStyle = '#1a2e05';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.w, c.h, 5);
      ctx.stroke();
    } else if (c.type === 'wall') {
      // 石砖掩体墙
      ctx.fillStyle = '#94a3b8';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.strokeRect(c.x, c.y, c.w, c.h);
      // 砖缝细节
      ctx.beginPath();
      ctx.moveTo(c.x, c.y + c.h * 0.5);
      ctx.lineTo(c.x + c.w, c.y + c.h * 0.5);
      ctx.moveTo(c.x + c.w * 0.5, c.y);
      ctx.lineTo(c.x + c.w * 0.5, c.y + c.h * 0.5);
      ctx.stroke();
    } else if (c.type === 'bunker') {
      // 混凝土碉堡
      ctx.fillStyle = '#64748b';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(c.x + 12, c.y);
      ctx.lineTo(c.x + c.w - 12, c.y);
      ctx.lineTo(c.x + c.w, c.y + c.h);
      ctx.lineTo(c.x, c.y + c.h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 射击孔
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(c.x + c.w * 0.22, c.y + c.h * 0.32, c.w * 0.56, 12);
    }

    // 受损裂纹提示
    if (c.hp < c.maxHp * 0.55) {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c.x + c.w * 0.3, c.y + 4);
      ctx.lineTo(c.x + c.w * 0.45, c.y + c.h * 0.5);
      ctx.lineTo(c.x + c.w * 0.35, c.y + c.h - 4);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawEnemy(ctx, e) {
    ctx.save();
    if (e.hitFlash > 0) ctx.filter = 'brightness(2)';

    // 地面阴影
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y, e.w * 0.48, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (e.type === 'jeep') {
      // 装甲吉普车小 Boss
      ctx.fillStyle = '#3f6212';
      ctx.strokeStyle = '#1a2e05';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(e.x - 45, e.y - 36, 90, 26, 5);
      ctx.fill();
      ctx.stroke();

      // 车顶机枪塔
      ctx.fillStyle = '#4d7c0f';
      ctx.fillRect(e.x - 18, e.y - 50, 36, 15);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(e.x - 4, e.y - 45, 8, 16);

      // 车轮
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(e.x - 28, e.y - 10, 11, 0, Math.PI * 2);
      ctx.arc(e.x + 28, e.y - 10, 11, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'chopper') {
      // 武装直升机小 Boss
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      // 机身
      ctx.beginPath();
      ctx.ellipse(e.x, e.y - 24, 46, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 驾驶舱玻璃
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(e.x + e.dir * 22, e.y - 24, 16, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      // 旋转主旋翼
      const bladeW = 55 * Math.abs(Math.sin(e.anim * 3));
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(e.x - bladeW, e.y - 46);
      ctx.lineTo(e.x + bladeW, e.y - 46);
      ctx.stroke();
    } else {
      // 卡通街机敌兵（步兵/掷弹兵/突击兵）
      const crouchOffset = e.isCrouching ? 10 : 0;
      const stride = e.isCrouching ? 0 : Math.sin(e.anim) * 4;

      // 腿部
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(e.x - 8, e.y - 14 + crouchOffset * 0.5, 6, 14 - crouchOffset * 0.5 + stride * 0.4);
      ctx.fillRect(e.x + 2, e.y - 14 + crouchOffset * 0.5, 6, 14 - crouchOffset * 0.5 - stride * 0.4);

      // 军服躯干（按兵种区分颜色）
      ctx.fillStyle = e.type === 'grenadier' ? '#7c3aed' : (e.type === 'rusher' ? '#dc2626' : '#15803d');
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(e.x - 10, e.y - 30 + crouchOffset, 20, 18, 4);
      ctx.fill();
      ctx.stroke();

      // 头部与钢盔
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(e.x, e.y - 36 + crouchOffset, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(e.x, e.y - 38 + crouchOffset, 7.5, Math.PI, 0);
      ctx.fill();

      // 枪械
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(e.x - 2, e.y - 24 + crouchOffset, 5, 11);
    }

    // Boss 血条提示
    if (e.type === 'jeep' || e.type === 'chopper') {
      const bw = 70;
      const ratio = Math.max(0, e.hp / e.maxHp);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(e.x - bw / 2, e.y - e.h - 14, bw, 6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(e.x - bw / 2 + 1, e.y - e.h - 13, (bw - 2) * ratio, 4);
    }

    ctx.restore();
  }

  /**
   * 绘制主角突击队员（经典 FC《勇士们》背影风格 + 翻滚残影 + 过关欢呼动作）
   */
  drawPlayer(ctx) {
    const p = this.player;

    // 1. 绘制翻滚残影
    p.rollGhosts.forEach((g) => {
      ctx.save();
      ctx.globalAlpha = g.alpha * 0.45;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(g.x, g.y - 18, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    ctx.save();
    // 无敌帧闪烁效果
    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    // 地面阴影
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // 过关庆祝动画（标志性背影高举双手跳跃欢呼）
    if (this.state === 'STAGE_CLEAR') {
      const jumpOffset = Math.abs(Math.sin(this.celebrationTimer * 9)) * 18;
      const py = p.y - jumpOffset;

      // 迷彩裤与军靴
      ctx.fillStyle = '#365314';
      ctx.fillRect(p.x - 10, py - 18, 8, 18);
      ctx.fillRect(p.x + 2, py - 18, 8, 18);

      // 蓝色背心躯干
      ctx.fillStyle = '#2563eb';
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(p.x - 12, py - 38, 24, 22, 5);
      ctx.fill();
      ctx.stroke();

      // 高举欢呼的双臂
      ctx.strokeStyle = '#fdba74';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x - 11, py - 34);
      ctx.lineTo(p.x - 20, py - 52);
      ctx.moveTo(p.x + 11, py - 34);
      ctx.lineTo(p.x + 20, py - 52);
      ctx.stroke();

      // 头部与红色头带
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.arc(p.x, py - 45, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(p.x - 9, py - 47, 18, 4);
      ctx.restore();
      return;
    }

    // 翻滚动作（团身旋转球形特效）
    if (p.isRolling) {
      const angle = (1 - p.rollTimer / CONFIG.PLAYER.ROLL_DURATION) * Math.PI * 4 * p.rollDir;
      ctx.translate(p.x, p.y - 18);
      ctx.rotate(angle);

      ctx.fillStyle = '#2563eb';
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 翻滚动态条纹
      ctx.strokeStyle = '#93c5fd';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 1.2);
      ctx.stroke();

      ctx.restore();
      return;
    }

    // 常规战斗姿态（背影视角）
    const walkBob = Math.abs(Math.sin(p.walkAnim)) * 3;
    const recoilY = p.recoilAnim * 2.5;
    const py = p.y - walkBob + recoilY;

    // 迷彩长裤与双腿
    ctx.fillStyle = '#3f6212';
    ctx.strokeStyle = '#1a2e05';
    ctx.lineWidth = 1.8;
    const legSwing = Math.sin(p.walkAnim) * 3;
    ctx.fillRect(p.x - 10, py - 18 + legSwing, 8, 18 - legSwing);
    ctx.strokeRect(p.x - 10, py - 18 + legSwing, 8, 18 - legSwing);
    ctx.fillRect(p.x + 2, py - 18 - legSwing, 8, 18 + legSwing);
    ctx.strokeRect(p.x + 2, py - 18 - legSwing, 8, 18 + legSwing);

    // 经典蓝色战斗背心
    ctx.fillStyle = '#2563eb';
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(p.x - 12, py - 38, 24, 22, 5);
    ctx.fill();
    ctx.stroke();

    // 健壮手臂
    ctx.fillStyle = '#fdba74';
    ctx.fillRect(p.x - 16, py - 35, 5, 13);
    ctx.fillRect(p.x + 11, py - 35, 5, 13);

    // 头部与标志性红头带
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(p.x, py - 45, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(p.x - 9, py - 47, 18, 4);
    // 飘动的红头带尾端
    ctx.beginPath();
    ctx.moveTo(p.x + 8, py - 45);
    ctx.lineTo(p.x + 16, py - 41 + Math.sin(p.walkAnim) * 2);
    ctx.lineTo(p.x + 14, py - 38);
    ctx.fill();

    // 指向准星方向的突击步枪
    const aimAngle = Math.atan2(p.crosshairY - (py - 30), p.crosshairX - p.x);
    ctx.save();
    ctx.translate(p.x + 6, py - 30);
    ctx.rotate(aimAngle);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, -3, 20, 6);
    // 枪口火光
    if (p.recoilAnim > 0.65) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(23, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  drawEnemyBullets(ctx) {
    this.enemyBullets.forEach((b) => {
      const r = (b.destructible ? 7 : 5.5) * (b.scale || 1);

      // 地面投影（增强弹道高度感）
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + 12 * (b.scale || 1), r * 0.9, r * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // 炮弹本体
      ctx.fillStyle = b.destructible ? '#f97316' : '#ef4444';
      ctx.beginPath();
      ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
      ctx.fill();

      // 高光核心
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(b.x - r * 0.25, b.y - r * 0.25, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  drawGrenades(ctx) {
    this.grenades.forEach((g) => {
      const t = g.timer / g.duration;
      const curX = g.startX + (g.targetX - g.startX) * t;
      const arcHeight = Math.sin(t * Math.PI) * 95;
      const curY = g.startY + (g.targetY - g.startY) * t - arcHeight;

      // 目标落点红圈预警
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(g.targetX, g.targetY, 14 * (1 - t * 0.5), 0, Math.PI * 2);
      ctx.stroke();

      // 飞行中的手雷
      ctx.fillStyle = '#15803d';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(curX, curY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  drawPickups(ctx) {
    this.pickups.forEach((item) => {
      const y = item.y + Math.sin(item.bob) * 3;
      const colors = {
        MACHINE: { bg: '#0284c7', label: 'M' },
        SHOTGUN: { bg: '#ea580c', label: 'S' },
        GRENADE: { bg: '#16a34a', label: 'G' },
        MEDAL:   { bg: '#eab308', label: '★' }
      };
      const cfg = colors[item.type] || colors.MEDAL;

      ctx.fillStyle = cfg.bg;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(item.x - 13, y - 13, 26, 26, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cfg.label, item.x, y + 1);
    });
  }

  drawCrosshair(ctx) {
    const cx = this.player.crosshairX;
    const cy = this.player.crosshairY;
    const isFiring = this.input.keys.fire;
    const radius = isFiring ? 15 : 13;

    ctx.save();
    ctx.strokeStyle = isFiring ? '#ef4444' : '#ffffff';
    ctx.lineWidth = 2.2;

    // 外圈
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    // 十字刻度线
    ctx.beginPath();
    ctx.moveTo(cx - radius - 5, cy);
    ctx.lineTo(cx - radius + 4, cy);
    ctx.moveTo(cx + radius - 4, cy);
    ctx.lineTo(cx + radius + 5, cy);
    ctx.moveTo(cx, cy - radius - 5);
    ctx.lineTo(cx, cy - radius + 4);
    ctx.moveTo(cx, cy + radius - 4);
    ctx.lineTo(cx, cy + radius + 5);
    ctx.stroke();

    // 中心红点
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawParticles(ctx) {
    this.particles.forEach((pt) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      if (pt.type === 'ring') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      }
      ctx.restore();
    });
  }

  drawFloatingTexts(ctx) {
    this.floatingTexts.forEach((ft) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    });
  }

  /**
   * 绘制复古街机 HUD（顶部得分与关卡，底部经典 ENEMY 红色进度条与武器状态）
   */
  drawHUD(ctx) {
    const p = this.player;
    const lvl = CONFIG.LEVELS[this.levelIndex] || CONFIG.LEVELS[0];

    // 顶部半透明信息条
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, 34);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`1UP: ${String(this.score).padStart(6, '0')}`, 14, 21);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.fillText(lvl.name, CONFIG.CANVAS_WIDTH / 2, 21);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`HI: ${String(this.highScore).padStart(6, '0')}`, CONFIG.CANVAS_WIDTH - 14, 21);

    // 底部状态栏（还原 FC《勇士们》底部生命图标 + 红色 ENEMY 进度条）
    const hudY = CONFIG.CANVAS_HEIGHT - 32;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(0, hudY, CONFIG.CANVAS_WIDTH, 32);

    // 生命值与手雷数量
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`生命: ${'♥'.repeat(Math.max(0, p.lives))}`, 14, hudY + 21);

    ctx.fillStyle = '#facc15';
    ctx.fillText(`手雷: ${p.grenades}`, 120, hudY + 21);

    // 当前武器状态
    const wInfo = CONFIG.WEAPONS[p.weapon];
    ctx.fillStyle = wInfo.color;
    const timerStr = p.weapon === 'RIFLE' ? '' : ` (${Math.ceil(p.weaponTimer)}s)`;
    ctx.fillText(`武器: ${wInfo.name}${timerStr}`, 205, hudY + 21);

    // 标志性 ENEMY 进度条（随击杀逐渐清空）
    const barW = 300;
    const barH = 14;
    const barX = CONFIG.CANVAS_WIDTH - barW - 18;
    const remainRatio = Math.max(0, 1 - this.stageProgress / this.stageTarget);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('ENEMY', barX - 48, hudY + 20);

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.fillRect(barX, hudY + 9, barW, barH);
    ctx.strokeRect(barX, hudY + 9, barW, barH);

    // 剩余敌军红色能量槽
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(barX + 2, hudY + 11, (barW - 4) * remainRatio, barH - 4);
  }

  drawOverlayScreens(ctx) {
    if (this.state === 'PLAYING') return;

    ctx.save();
    if (this.state === 'STAGE_CLEAR') {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.font = '900 32px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText('STAGE CLEAR!', CONFIG.CANVAS_WIDTH / 2, 200);
      ctx.fillText('STAGE CLEAR!', CONFIG.CANVAS_WIDTH / 2, 200);

      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.strokeText('阵地肃清！向下一防线前进！', CONFIG.CANVAS_WIDTH / 2, 236);
      ctx.fillText('阵地肃清！向下一防线前进！', CONFIG.CANVAS_WIDTH / 2, 236);
      ctx.restore();
      return;
    }

    // 半透明遮罩
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

    ctx.textAlign = 'center';

    if (this.state === 'TITLE') {
      ctx.fillStyle = '#facc15';
      ctx.font = '900 44px sans-serif';
      ctx.fillText('CABAL · 勇士们', CONFIG.CANVAS_WIDTH / 2, 205);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('FC 经典打靶掩体射击游戏原型', CONFIG.CANVAS_WIDTH / 2, 250);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px sans-serif';
      ctx.fillText('按住射击锁定站桩瞄准 · 翻滚具备无敌帧 · 摧毁掩体爆出强力武器', CONFIG.CANVAS_WIDTH / 2, 295);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('点击画面 或 按 [射击 / J / 空格] 开始任务', CONFIG.CANVAS_WIDTH / 2, 370);
    } else if (this.state === 'VICTORY') {
      ctx.fillStyle = '#4ade80';
      ctx.font = '900 40px sans-serif';
      ctx.fillText('MISSION COMPLETE!', CONFIG.CANVAS_WIDTH / 2, 215);

      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 22px monospace';
      ctx.fillText(`FINAL SCORE: ${this.score}`, CONFIG.CANVAS_WIDTH / 2, 270);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('按 [射击 / J / 空格] 再次挑战', CONFIG.CANVAS_WIDTH / 2, 345);
    } else if (this.state === 'GAMEOVER') {
      ctx.fillStyle = '#ef4444';
      ctx.font = '900 42px sans-serif';
      ctx.fillText('GAME OVER', CONFIG.CANVAS_WIDTH / 2, 220);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(`SCORE: ${this.score}`, CONFIG.CANVAS_WIDTH / 2, 270);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('按 [射击 / J / 空格] 投币续关', CONFIG.CANVAS_WIDTH / 2, 345);
    } else if (this.state === 'PAUSED') {
      ctx.fillStyle = '#facc15';
      ctx.font = '900 42px sans-serif';
      ctx.fillText('PAUSED', CONFIG.CANVAS_WIDTH / 2, 235);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('按 [Enter] 继续战斗', CONFIG.CANVAS_WIDTH / 2, 295);
    }


    ctx.restore();
  }
}

// 启动游戏实例
window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('gameCanvas');
  const game = new CabalGame(canvas);
  game.start();
});