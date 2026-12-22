// game.js - 核心状态机、多关加载（丛林 / 雪地水平推进）、按 ] 跳关及固定步进主循环

import {
  CANVAS_W,
  CANVAS_H,
  LEVEL_LENGTH,
  WATER_Y,
  GRAVITY,
  MAX_FALL_SPEED,
  BOSS_X,
  BOSS_Y,
  STAGES,
  rectCircleHit,
  rectsOverlap
} from './config.js';
import { audio } from './audio.js';
import { InputManager } from './input.js';
import { Renderer } from './render.js';
import { Player, Enemy, BaseWallBoss } from './entities.js';

class ContraGame {
  constructor(canvas) {
    this.input = new InputManager();
    this.renderer = new Renderer(canvas);
    this.state = 'TITLE'; // 'TITLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'STAGE_CLEAR'
    this.highScore = 20000;
    this.stageIndex = 0;
    this.stageConfig = STAGES[0];
    this.enemyMoveSpeed = 1.2;
    this.player = new Player();
    this.loadStage(0, false);
  }

  loadStage(index, preserveStats = false) {
    this.stageIndex = ((index % STAGES.length) + STAGES.length) % STAGES.length;
    this.stageConfig = STAGES[this.stageIndex];
    this.level = this.stageConfig.createData();
    this.stageTick = 0;

    if (!preserveStats) {
      this.player.lives = 5;
      this.player.score = 0;
      this.player.weapon = 'N';
    }
    this.player.rapid = false;

    this.cameraX = 0;
    this.player.reset(this.stageConfig.spawn.x, this.stageConfig.spawn.y);
    this.boss = new BaseWallBoss(
      this.stageConfig.bossX ?? BOSS_X,
      this.stageConfig.bossY ?? BOSS_Y
    );

    this.enemies = [];
    this.playerBullets = [];
    this.enemyBullets = [];
    this.flyingCapsules = [];
    this.powerupDrops = [];
    this.particles = [];
    this.pendingGrenadeFragments = [];
    this.runnerSpawnTimer = 60;

    this.level.fixedEnemies.forEach(fe => {
      this.enemies.push(new Enemy(fe.type, fe.x, fe.y, fe.hp));
    });

    const sniperCount = this.stageConfig.bossSniperCount || 0;
    const spacing = 36;
    const firstSniperX = this.boss.x + 82 - ((sniperCount - 1) * spacing) / 2;
    for (let i = 0; i < sniperCount; i++) {
      this.enemies.push(
        new Enemy('sniper', firstSniperX + i * spacing, this.boss.y - 210, 2)
      );
    }
  }

  skipToNextStage() {
    audio.init();
    const nextIndex = (this.stageIndex + 1) % STAGES.length;
    this.loadStage(nextIndex, true);
    this.state = 'PLAYING';
    audio.startBgm();
  }

  resetToTitle() {
    this.state = 'TITLE';
    audio.stopBgm();
    this.loadStage(0, false);
  }

  startGame() {
    this.loadStage(this.stageIndex, false);
    this.state = 'PLAYING';
    audio.startBgm();
  }

  spawnExplosion(x, y, big = false) {
    const count = big ? 22 : 12;
    const colors = ['#ffffff', '#fef08a', '#f97316', '#ef4444'];
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (0.5 + Math.random() * (big ? 3.5 : 2.2));
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: (big ? 4 : 3) + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: (big ? 28 : 18) + Math.floor(Math.random() * 10)
      });
    }
  }

  spawnRingExplosion(x, y) {
    const life = 24;
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: 0,
      ringRadius: 2,
      ringExpand: 1.8,
      ringMaxRadius: 34,
      size: 6,
      color: '#ffffff',
      life,
      maxLife: life,
      ring: true
    });
  }

  hasGroundBelow(x, minY = 60) {
    if (this.level.flameJets) {
      for (const fj of this.level.flameJets) {
        if (Math.abs(x - fj.x) < 22) return null;
      }
    }
    for (const p of this.level.platforms) {
      if (p.y >= minY && x >= p.x + 14 && x <= p.x + p.w - 14) {
        return p.y;
      }
    }
    for (const b of this.level.bridges) {
      const activeStart = b.startX + b.explodedCount * b.segW;
      const activeEnd = b.startX + b.segments * b.segW;
      if (b.y >= minY && activeStart < activeEnd && x >= activeStart + 10 && x <= activeEnd - 10) {
        return b.y;
      }
    }
    return null;
  }

  findSafeSpawn(preferredX) {
    const stageLen = this.stageConfig.levelLength || LEVEL_LENGTH;
    const maxSafeX = this.boss ? this.boss.x - 40 : stageLen - 60;
    const baseX = Math.min(Math.max(preferredX, 80), maxSafeX);

    // 如果首选位置脚下就有平台，直接用它
    const directGroundY = this.hasGroundBelow(baseX, 60);
    if (directGroundY !== null) {
      return { x: baseX, y: Math.min(60, directGroundY - 50) };
    }

    // 脚下是深渊：以 16px 为步长向前（向右）搜索最近的安全平台
    for (let offset = 16; offset <= 700; offset += 16) {
      const forwardX = baseX + offset;
      if (forwardX <= maxSafeX) {
        const groundY = this.hasGroundBelow(forwardX, 60);
        if (groundY !== null) {
          return { x: forwardX, y: Math.min(60, groundY - 50) };
        }
      }
    }

    // 极端兜底（例如已到关卡最末端）：往回找最近平台
    for (let offset = 16; offset <= 500; offset += 16) {
      const backX = baseX - offset;
      if (backX >= 40) {
        const groundY = this.hasGroundBelow(backX, 60);
        if (groundY !== null) {
          return { x: backX, y: Math.min(60, groundY - 50) };
        }
      }
    }

    return { x: baseX, y: 60 };
  }

  burstGrenade(bullet) {
    if (bullet.burstTriggered) return;
    bullet.burstTriggered = true;
    bullet.life = 0;

    for (const angleDegrees of [45, 135, 225, 315]) {
      const angle = angleDegrees * Math.PI / 180;
      this.pendingGrenadeFragments.push({
        x: bullet.x,
        y: bullet.y,
        vx: Math.cos(angle) * 7.8,
        vy: Math.sin(angle) * 7.8,
        type: 'M',
        damage: 1.5,
        radius: 4.5,
        life: 75
      });
    }
  }

  update() {
    // 数字键 1~8 一键切换武器调试（不加任何 DOM 按钮）
    const debugWeapons = {
      Digit1: 'N',
      Digit2: 'M',
      Digit3: 'S',
      Digit4: 'L',
      Digit5: 'F',
      Digit6: 'H',
      Digit7: 'C',
      Digit8: 'W'
    };
    for (const [code, weapon] of Object.entries(debugWeapons)) {
      if (this.input.wasPressed(code)) {
        this.player.weapon = weapon;
        audio.powerup();
      }
    }
    // 按 ] 键直接跳关（不加任何 DOM 按钮）
    if (this.input.wasPressed('BracketRight')) {
      this.skipToNextStage();
      this.input.clearJustPressed();
      return;
    }

    if (this.state === 'PAUSED') {
      if (this.input.wasPressed('Enter')) {
        this.state = 'PLAYING';
      }
      this.input.clearJustPressed();
      return;
    }

    if (this.state !== 'PLAYING') {
      if (
        this.input.wasPressed('Enter') ||
        this.input.wasPressed('KeyJ') ||
        this.input.wasPressed('KeyZ')
      ) {
        if (this.state === 'STAGE_CLEAR') {
          this.skipToNextStage();
        } else {
          this.startGame();
        }
      }
      this.input.clearJustPressed();
      return;
    }

    if (this.input.wasPressed('Enter')) {
      this.state = 'PAUSED';
      this.input.clearJustPressed();
      return;
    }

    this.player.update(this);

    const targetCam = this.player.x - CANVAS_W * 0.36;
    const maxCam = this.boss.x - CANVAS_W + 145;
    if (targetCam > this.cameraX) {
      this.cameraX = Math.min(targetCam, maxCam);
    }

    for (const b of this.level.bridges) {
      if (b.triggered && b.explodedCount < b.segments) {
        b.timer++;
        if (b.timer >= 14) {
          b.timer = 0;
          const expX = b.startX + b.explodedCount * b.segW + b.segW / 2;
          this.spawnExplosion(expX, b.y + 6, true);
          audio.explosion(false);
          b.explodedCount++;
        }
      }
    }

    for (const ct of this.level.capsuleTriggers) {
      if (!ct.spawned && this.player.x >= ct.triggerX) {
        ct.spawned = true;
        this.flyingCapsules.push({
          x: this.cameraX - 15,
          baseY: ct.y,
          y: ct.y,
          vx: 2.3,
          phase: 0,
          weapon: ct.weapon,
          dead: false
        });
      }
    }

    for (const fc of this.flyingCapsules) {
      if (fc.dead) continue;
      fc.x += fc.vx;
      fc.phase += 0.12;
      fc.y = fc.baseY + Math.sin(fc.phase) * 18;
      if (fc.x > this.cameraX + CANVAS_W + 40) {
        fc.dead = true;
      }
    }

    for (const drop of this.powerupDrops) {
      if (drop.dead) continue;
      if (!drop.onGround) {
        drop.vx *= 0.98;
        drop.x += drop.vx;
        drop.vy = Math.min(drop.vy + GRAVITY * 0.65, 5);
        const prevY = drop.y;
        drop.y += drop.vy;

        for (const p of this.level.platforms) {
          if (drop.x >= p.x && drop.x <= p.x + p.w && prevY <= p.y && drop.y >= p.y) {
            drop.y = p.y;
            drop.vy = 0;
            drop.vx = 0;
            drop.onGround = true;
            break;
          }
        }
        if (!drop.onGround && this.stageConfig.hasWater && drop.y >= WATER_Y) {
          drop.y = WATER_Y;
          drop.vy = 0;
          drop.vx = 0;
          drop.onGround = true;
        }
      }

      const pBox = this.player.getHitbox();
      const dBox = { x: drop.x - 12, y: drop.y - 16, w: 24, h: 16 };
      if (!this.player.dead && rectsOverlap(pBox, dBox)) {
        drop.dead = true;
        this.player.score += 1000;
        if (drop.weapon === 'R') {
          this.player.rapid = true;
        } else {
          this.player.weapon = drop.weapon;
        }
        audio.powerup();
      }
    }

    if (this.cameraX < this.boss.x - 520) {
      this.runnerSpawnTimer--;
      if (this.runnerSpawnTimer <= 0) {
        this.runnerSpawnTimer = 120 + Math.floor(Math.random() * 55);
        const fromRight = Math.random() < 0.78;
        const spawnX = fromRight ? this.cameraX + CANVAS_W + 16 : this.cameraX - 16;
        const vx = fromRight
          ? -this.enemyMoveSpeed
          : this.enemyMoveSpeed * 1.15;
        this.enemies.push(new Enemy('runner', spawnX, 140, 1, vx));
      }
    }

    const pBox = this.player.getHitbox();
    for (const e of this.enemies) {
      e.update(this);
      if (!e.dead && !e.dying && !this.player.dead && rectsOverlap(pBox, e.getHitbox())) {
        this.player.kill(this);
      }
    }

    this.stageTick++;
    if (this.level.flameJets && !this.player.dead) {
      for (const fj of this.level.flameJets) {
        const phase = (this.stageTick + (fj.offset || 0)) % fj.cycle;
        fj.state = phase >= fj.fireStart ? 'fire' : (phase >= fj.warnStart ? 'warn' : 'idle');
        if (fj.state === 'fire') {
          const flameBox = {
            x: fj.x - 8,
            y: fj.y - fj.height,
            w: 16,
            h: fj.height
          };
          if (rectsOverlap(pBox, flameBox)) {
            this.player.kill(this);
            break;
          }
        }
      }
    }

    this.boss.update(this);

    for (const b of this.playerBullets) {
      const prevY = b.y;

      if (b.type === 'F') {
        b.vy = Math.min((b.vy || 0) + (b.gravity || 0.24), 6.5);
      } else if (b.type === 'H') {
        // 搜寻屏幕内最近的存活敌人或 Boss 核心
        let targetX = null;
        let targetY = null;
        let bestDist = Infinity;

        for (const e of this.enemies) {
          if (e.dead || e.dying) continue;
          if (e.x < this.cameraX - 10 || e.x > this.cameraX + CANVAS_W + 20) continue;
          const d = Math.hypot(e.x - b.x, (e.y - 18) - b.y);
          if (d < bestDist) {
            bestDist = d;
            targetX = e.x;
            targetY = e.y - 18;
          }
        }

        if (targetX === null && this.boss && !this.boss.defeated && this.boss.x < this.cameraX + CANVAS_W + 40) {
          targetX = this.boss.x + 26;
          targetY = this.boss.y - 40;
        }

        if (targetX !== null) {
          const desired = Math.atan2(targetY - b.y, targetX - b.x);
          let diff = desired - b.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const turn = Math.max(-b.turnRate, Math.min(b.turnRate, diff));
          b.angle += turn;
        }

        b.vx = Math.cos(b.angle) * b.speed;
        b.vy = Math.sin(b.angle) * b.speed;

        // 导弹尾焰小火花
        if (b.life % 3 === 0) {
          this.particles.push({
            x: b.x - Math.cos(b.angle) * 6,
            y: b.y - Math.sin(b.angle) * 6,
            vx: (Math.random() - 0.5) * 0.6,
            vy: (Math.random() - 0.5) * 0.6,
            size: 2.5,
            color: '#cbd5e1',
            life: 8
          });
        }
      } 

      if (b.type === 'W') {
        // 沿发射轴线推进，同时在垂直方向做正弦交织摆动
        b.dist += b.speed;
        const perp = Math.sin(b.dist * b.waveFreq) * b.waveAmp * b.waveDir;
        const cosA = Math.cos(b.angle);
        const sinA = Math.sin(b.angle);
        b.x = b.originX + cosA * b.dist - sinA * perp;
        b.y = b.originY + sinA * b.dist + cosA * perp;
      } else {
        b.x += b.vx;
        b.y += b.vy;
      }
      b.life--;

      if (b.type === 'C' && b.life <= 0) {
        this.burstGrenade(b);
      }

      // F 弹触地反弹
      if (b.type === 'F' && b.life > 0 && b.vy >= 0) {
        let bounced = false;
        for (const p of this.level.platforms) {
          if (b.x + b.radius >= p.x && b.x - b.radius <= p.x + p.w) {
            if (prevY + b.radius <= p.y + 4 && b.y + b.radius >= p.y) {
              b.y = p.y - b.radius;
              b.vy = b.bounceVy ?? -4.2;
              bounced = true;
              break;
            }
          }
        }
        if (!bounced) {
          for (const br of this.level.bridges) {
            const activeStart = br.startX + br.explodedCount * br.segW;
            const activeEnd = br.startX + br.segments * br.segW;
            if (activeStart < activeEnd && b.x + b.radius >= activeStart && b.x - b.radius <= activeEnd) {
              if (prevY + b.radius <= br.y + 4 && b.y + b.radius >= br.y) {
                b.y = br.y - b.radius;
                b.vy = b.bounceVy ?? -4.2;
                break;
              }
            }
          }
        }
      }

      // C 弹（爆裂榴弹）碰到地面/平台时爆出四颗 M 子弹
      if (b.type === 'C' && b.life > 0 && b.vy >= 0) {
        for (const p of this.level.platforms) {
          if (b.x >= p.x && b.x <= p.x + p.w && prevY <= p.y + 4 && b.y >= p.y) {
            b.y = p.y;
            this.burstGrenade(b);
            break;
          }
        }
      }

      for (const fc of this.flyingCapsules) {
        if (!fc.dead && rectCircleHit({ x: fc.x - 14, y: fc.y - 10, w: 28, h: 20 }, b)) {
          fc.dead = true;
          if (!b.pierce) b.life = 0;
          this.spawnExplosion(fc.x, fc.y, false);
          audio.explosion(false);
          this.powerupDrops.push({
            x: fc.x, y: fc.y,
            vx: 1.4, vy: -3.8,
            weapon: fc.weapon,
            onGround: false,
            dead: false
          });
        }
      }

      for (const ws of this.level.wallSensors) {
        if (!ws.dead && rectCircleHit({ x: ws.x - 12, y: ws.y - 12, w: 24, h: 24 }, b)) {
          ws.hp -= b.damage;        
          if (b.type === 'C') this.burstGrenade(b);
          if (!b.pierce) b.life = 0;
          if (ws.hp <= 0) {
            ws.dead = true;
            this.spawnExplosion(ws.x, ws.y, false);
            audio.explosion(false);
            this.powerupDrops.push({
              x: ws.x, y: ws.y,
              vx: -1.2, vy: -3.5,
              weapon: ws.weapon,
              onGround: false,
              dead: false
            });
          }
        }
      }

      for (const e of this.enemies) {
        if (!e.dead && !e.dying && b.life > 0 && rectCircleHit(e.getHitbox(), b)) {
          e.damage(b.damage, this);
          if (b.type === 'C') this.burstGrenade(b);
          if (!b.pierce) b.life = 0;
        }
      }

      if (b.life > 0 && this.boss.checkBulletHit(b, this)) {
        if (b.type === 'C') this.burstGrenade(b);
        if (!b.pierce) b.life = 0;
      }
    }
    if (this.pendingGrenadeFragments.length > 0) {
      this.playerBullets.push(...this.pendingGrenadeFragments);
      this.pendingGrenadeFragments = [];
    }
    this.playerBullets = this.playerBullets.filter(
      b =>
        b.life > 0 &&
        b.x > this.cameraX - 30 &&
        b.x < this.cameraX + CANVAS_W + 30 &&
        b.y > -10
    );

    for (const eb of this.enemyBullets) {
      eb.x += eb.vx;
      if (eb.isBossOrb) {
        eb.vy = Math.min(eb.vy + GRAVITY, MAX_FALL_SPEED);
      }
      eb.y += eb.vy;
      if (!this.player.dead && rectCircleHit(pBox, eb)) {
        eb.dead = true;
        this.player.kill(this);
      }
    }
    this.enemyBullets = this.enemyBullets.filter(
      eb => !eb.dead && eb.x > this.cameraX - 30 && eb.x < this.cameraX + CANVAS_W + 30 && eb.y > -20 && eb.y < CANVAS_H + 20
    );

    for (const pt of this.particles) {
      if (pt.ring) {
        pt.ringRadius = Math.min(pt.ringMaxRadius, pt.ringRadius + pt.ringExpand);
      } else {
        pt.x += pt.vx;
        pt.y += pt.vy;
      }
      pt.life--;
    }
    this.particles = this.particles.filter(pt => pt.life > 0);
    this.enemies = this.enemies.filter(e => !e.dead);

    if (this.player.score > this.highScore) {
      this.highScore = this.player.score;
    }

    this.input.clearJustPressed();
  }

  draw() {
    this.renderer.render(this);
  }
}

const canvas = document.getElementById('gameCanvas');
const game = new ContraGame(canvas);

document.getElementById('muteBtn').addEventListener('click', (e) => {
  audio.init();
  const muted = audio.toggleMute();
  e.currentTarget.textContent = muted ? '🔇 音效: 关' : '🔊 音效: 开';
  e.currentTarget.blur();
});

document.getElementById('resetBtn').addEventListener('click', (e) => {
  audio.init();
  game.resetToTitle();
  e.currentTarget.blur();
});

let lastTime = 0;
const STEP = 1000 / 60;
let accumulator = 0;

function gameLoop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const delta = Math.min(timestamp - lastTime, 100);
  lastTime = timestamp;
  accumulator += delta;

  while (accumulator >= STEP) {
    game.update();
    accumulator -= STEP;
  }

  game.draw();
  requestAnimationFrame(gameLoop);
}

window.onload = function () {
  requestAnimationFrame(gameLoop);
};