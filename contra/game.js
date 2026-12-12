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
  PLAYER_BULLET_LIMITS,
  STAGES,
  rectCircleHit,
  rectsOverlap
} from './config.js';
import { audio } from './audio.js';
import { InputManager } from './input.js';
import { Renderer } from './render.js';

class Player {
  constructor() {
    this.reset(80, 120);
    this.lives = 5;
    this.score = 0;
    this.weapon = 'N'; // N:普通, S:散弹, M:机枪, L:激光
    this.rapid = false;
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.w = 20;
    this.h = 38;
    this.facing = 1;
    this.aimX = 1;
    this.aimY = 0;
    this.onGround = false;
    this.inWater = false;
    this.crouching = false;
    this.dropThroughTimer = 0;
    this.invulnTimer = 150;
    this.dead = false;
    this.deathTimer = 0;
    this.fireCooldown = 0;
    this.animFrame = 0;
    this.spinAngle = 0;
    this.currentPlatformType = null;
    this.jumpHeld = false;
    this.variableJumpActive = false;
  }

  getHitbox() {
    if (this.inWater) {
      return { x: this.x - 9, y: this.y - 20, w: 18, h: 20 };
    }
    if (this.crouching && this.onGround) {
      return { x: this.x - 14, y: this.y - 16, w: 28, h: 16 };
    }
    return { x: this.x - 9, y: this.y - 36, w: 18, h: 36 };
  }

  update(game) {
    const keys = game.input;

    if (this.dead) {
      this.deathTimer--;
      this.vy += GRAVITY * 0.6;
      this.y += this.vy;
      this.x -= this.facing * 1.2;
      if (this.deathTimer <= 0) {
        if (this.lives > 0) {
          const spawnX = Math.max(game.cameraX + 60, 80);
          this.weapon = 'N';
          this.rapid = false;
          this.reset(spawnX, 60);
        } else {
          game.state = 'GAME_OVER';
          audio.stopBgm();
        }
      }
      return;
    }

    if (this.invulnTimer > 0) this.invulnTimer--;
    if (this.fireCooldown > 0) this.fireCooldown--;
    if (this.dropThroughTimer > 0) this.dropThroughTimer--;

    const left = keys.isDown('ArrowLeft') || keys.isDown('KeyA');
    const right = keys.isDown('ArrowRight') || keys.isDown('KeyD');
    const up = keys.isDown('ArrowUp') || keys.isDown('KeyW');
    const down = keys.isDown('ArrowDown') || keys.isDown('KeyS');
    const jumpHeld = keys.isDown('KeyK') || keys.isDown('KeyX') || keys.isDown('Space');
    const jumpPressed = keys.wasPressed('KeyK') || keys.wasPressed('KeyX') || keys.wasPressed('Space');
    const jumpReleased = this.jumpHeld && !jumpHeld;
    this.jumpHeld = jumpHeld;
    const shootHeld = keys.isDown('KeyJ') || keys.isDown('KeyZ');
    const shootPressed = keys.wasPressed('KeyJ') || keys.wasPressed('KeyZ');

    const moveSpeed = this.inWater ? 1.8 : 2.55;
    this.vx = 0;
    if (left && !right) {
      this.vx = -moveSpeed;
      this.facing = -1;
    } else if (right && !left) {
      this.vx = moveSpeed;
      this.facing = 1;
    }

    this.crouching = this.onGround && !this.inWater && down && !left && !right;

    if (this.crouching) {
      this.aimX = this.facing;
      this.aimY = 0;
    } else if (this.inWater) {
      if (up && (left || right)) {
        this.aimX = this.facing;
        this.aimY = -1;
      } else if (up) {
        this.aimX = 0;
        this.aimY = -1;
      } else {
        this.aimX = this.facing;
        this.aimY = 0;
      }
    } else {
      if (up && (left || right)) {
        this.aimX = this.facing;
        this.aimY = -1;
      } else if (down && (left || right)) {
        this.aimX = this.facing;
        this.aimY = 1;
      } else if (up) {
        this.aimX = 0;
        this.aimY = -1;
      } else if (down && !this.onGround) {
        this.aimX = 0;
        this.aimY = 1;
      } else {
        this.aimX = this.facing;
        this.aimY = 0;
      }
    }

    if (jumpPressed) {
      if (this.onGround) {
        if (down && this.currentPlatformType && this.currentPlatformType !== 'ground') {
          this.dropThroughTimer = 14;
          this.onGround = false;
          this.variableJumpActive = false;
          this.y += 4;
        } else {
          this.vy = -8.4;
          this.onGround = false;
          this.variableJumpActive = true;
          this.spinAngle = 0;
          audio.jump();
        }
      } else if (this.inWater) {
        this.vy = -7.8;
        this.inWater = false;
        this.variableJumpActive = true;
        audio.jump();
      }
    }

    // 玩家在上升途中松开跳跃键：削减向上速度，实现点按小跳、长按大跳
    if (jumpReleased && this.variableJumpActive && this.vy < -2.2) {
      this.vy *= 0.45;
      this.variableJumpActive = false;
    }

    this.x += this.vx;
    const minX = game.cameraX + 14;
    const stageLen = game.stageConfig.levelLength || LEVEL_LENGTH;
    const maxX = game.boss ? game.boss.x - 16 : stageLen - 40;
    if (this.x < minX) this.x = minX;
    if (this.x > maxX) this.x = maxX;

    const prevY = this.y;
    if (!this.inWater) {
      if (this.vy >= 0) {
        this.variableJumpActive = false;
      }
      const gravityScale = (this.variableJumpActive && this.vy < 0 && jumpHeld) ? 0.78 : 1.0;
      this.vy = Math.min(this.vy + GRAVITY * gravityScale, MAX_FALL_SPEED);
    } else {
      this.vy = 0;
      this.variableJumpActive = false;
    }
    this.y += this.vy;

    this.onGround = false;
    this.currentPlatformType = null;

    if (this.vy >= 0) {
      for (const p of game.level.platforms) {
        if (this.dropThroughTimer > 0 && p.type !== 'ground') continue;
        if (this.x + 7 >= p.x && this.x - 7 <= p.x + p.w) {
          if (prevY <= p.y + 4 && this.y >= p.y) {
            this.y = p.y;
            this.vy = 0;
            this.onGround = true;
            this.inWater = false;
            this.currentPlatformType = p.type;
            break;
          }
        }
      }

      if (!this.onGround) {
        for (const b of game.level.bridges) {
          const activeStart = b.startX + b.explodedCount * b.segW;
          const activeEnd = b.startX + b.segments * b.segW;
          if (activeStart < activeEnd && this.x + 6 >= activeStart && this.x - 6 <= activeEnd) {
            if (prevY <= b.y + 4 && this.y >= b.y) {
              this.y = b.y;
              this.vy = 0;
              this.onGround = true;
              this.inWater = false;
              this.currentPlatformType = 'ground';
              b.triggered = true;
              break;
            }
          }
        }
      }
    }

    if (game.stageConfig.hasWater && !this.onGround && this.y >= WATER_Y) {
      this.y = WATER_Y;
      this.vy = 0;
      this.inWater = true;
    } else if (!game.stageConfig.hasWater && !this.onGround && !this.dead && this.y > CANVAS_H + 18) {
      // 雪地关无水面，掉入深渊沟壑直接判定阵亡
      this.kill(game);
      return;
    } else if (this.onGround) {
      this.inWater = false;
    }

    if (Math.abs(this.vx) > 0.1 && this.onGround) {
      this.animFrame += 0.22;
    } else {
      this.animFrame = 0;
    }
    if (!this.onGround && !this.inWater) {
      this.spinAngle += 0.34 * this.facing;
    }

    const canAutoFire = this.weapon === 'M' || this.weapon === 'S' || this.weapon === 'L' || this.rapid;
    const wantsToShoot = canAutoFire ? shootHeld : (shootPressed || (shootHeld && this.fireCooldown === 0));
    if (wantsToShoot && this.fireCooldown <= 0) {
      this.fireWeapon(game);
    }
  }

  fireWeapon(game) {
    const limit = PLAYER_BULLET_LIMITS[this.weapon] ?? 4;
    const activeCount = game.playerBullets.filter(b => b.type === this.weapon && b.life > 0).length;
    const remaining = limit - activeCount;
    if (remaining <= 0) return;

    const speedMult = this.rapid ? 1.35 : 1.0;
    let muzzleX = this.x + this.aimX * 14;
    let muzzleY = this.y - 24 + this.aimY * 10;
    if (this.crouching) {
      muzzleX = this.x + this.facing * 20;
      muzzleY = this.y - 9;
    } else if (this.inWater) {
      muzzleX = this.x + this.aimX * 14;
      muzzleY = this.y - 12 + this.aimY * 10;
    } else if (this.aimX === 0 && this.aimY === -1) {
      muzzleX = this.x + this.facing * 3;
      muzzleY = this.y - 42;
    }

    const baseAngle = Math.atan2(this.aimY, this.aimX);
    let spawned = 0;

    if (this.weapon === 'S') {
      const angles = [0, -0.17, 0.17, -0.34, 0.34].slice(0, remaining);
      angles.forEach(offset => {
        const a = baseAngle + offset;
        game.playerBullets.push({
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(a) * 6.5 * speedMult,
          vy: Math.sin(a) * 6.5 * speedMult,
          type: 'S',
          damage: 1.5,
          radius: 4.5,
          life: 70
        });
        spawned++;
      });
      this.fireCooldown = this.rapid ? 6 : 8;
    } else if (this.weapon === 'M') {
      game.playerBullets.push({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(baseAngle) * 7.8 * speedMult,
        vy: Math.sin(baseAngle) * 7.8 * speedMult,
        type: 'M',
        damage: 1.3,
        radius: 3.5,
        life: 75
      });
      spawned = 1;
      this.fireCooldown = this.rapid ? 6 : 8;
    } else if (this.weapon === 'L') {
      game.playerBullets.push({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(baseAngle) * 9.5 * speedMult,
        vy: Math.sin(baseAngle) * 9.5 * speedMult,
        angle: baseAngle,
        type: 'L',
        damage: 3.0,
        radius: 5,
        pierce: true,
        life: 60
      });
      spawned = 1;
      this.fireCooldown = this.rapid ? 6 : 8;
    } else {
      game.playerBullets.push({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(baseAngle) * 6.4 * speedMult,
        vy: Math.sin(baseAngle) * 6.4 * speedMult,
        type: 'N',
        damage: 1,
        radius: 2.8,
        life: 80
      });
      spawned = 1;
      this.fireCooldown = this.rapid ? 6 : 8;
    }

    if (spawned > 0) {
      audio.shoot(this.weapon);
    }
  }

  kill(game) {
    if (this.dead || this.invulnTimer > 0) return;
    this.dead = true;
    this.deathTimer = 70;
    this.vy = -5.5;
    this.lives--;
    game.spawnExplosion(this.x, this.y - 18, false);
    audio.playerDeath();
  }
}

class Enemy {
  constructor(type, x, y, hp = 1, vx = 0) {
    this.type = type;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = 0;
    this.hp = hp;
    this.maxHp = hp;
    this.dead = false;
    this.facing = vx >= 0 ? 1 : -1;
    this.onGround = false;
    this.shootTimer = 60 + Math.floor(Math.random() * 60);
    this.turretAngle = Math.PI;
    this.anim = 0;
    this.flashTimer = 0;
  }

  getHitbox() {
    if (this.type === 'turret') {
      return { x: this.x - 14, y: this.y - 34, w: 28, h: 34 };
    }
    return { x: this.x - 9, y: this.y - 34, w: 18, h: 34 };
  }

  update(game) {
    if (this.dead) return;
    if (this.flashTimer > 0) this.flashTimer--;

    const p = game.player;
    const distToPlayer = p.x - this.x;

    if (this.type === 'runner') {
      this.anim += 0.2;
      const prevY = this.y;
      this.x += this.vx;
      this.vy = Math.min(this.vy + GRAVITY, MAX_FALL_SPEED);
      this.y += this.vy;

      let landed = false;
      for (const plat of game.level.platforms) {
        if (this.x + 6 >= plat.x && this.x - 6 <= plat.x + plat.w) {
          if (prevY <= plat.y + 4 && this.y >= plat.y && this.vy >= 0) {
            this.y = plat.y;
            this.vy = 0;
            landed = true;
            const aheadX = this.x + this.facing * 14;
            if (aheadX < plat.x || aheadX > plat.x + plat.w) {
              if (Math.random() < 0.65) {
                this.vy = -7.0;
                landed = false;
              } else {
                this.facing *= -1;
                this.vx = this.facing * Math.abs(this.vx);
              }
            }
            break;
          }
        }
      }
      this.onGround = landed;

      if (this.y > CANVAS_H + 20 || this.x < game.cameraX - 80 || this.x > game.cameraX + CANVAS_W + 120) {
        this.dead = true;
      }
    } else if (this.type === 'sniper') {
      this.facing = distToPlayer >= 0 ? 1 : -1;
      if (this.x > game.cameraX - 10 && this.x < game.cameraX + CANVAS_W + 10) {
        this.shootTimer--;
        if (this.shootTimer <= 0 && !p.dead) {
          const angle = Math.atan2((p.y - 18) - (this.y - 24), p.x - this.x);
          game.enemyBullets.push({
            x: this.x + this.facing * 14,
            y: this.y - 24,
            vx: Math.cos(angle) * 2.9,
            vy: Math.sin(angle) * 2.9,
            radius: 3.5
          });
          this.shootTimer = 115 + Math.floor(Math.random() * 45);
        }
      }
    } else if (this.type === 'turret') {
      if (this.x > game.cameraX - 20 && this.x < game.cameraX + CANVAS_W + 20) {
        const muzzlePivotY = this.y - 24;
        const rawAngle = Math.atan2((p.y - 16) - muzzlePivotY, p.x - this.x);
        const step = Math.PI / 6;
        this.turretAngle = Math.round(rawAngle / step) * step;

        this.shootTimer--;
        if (this.shootTimer <= 0 && !p.dead) {
          game.enemyBullets.push({
            x: this.x + Math.cos(this.turretAngle) * 16,
            y: muzzlePivotY + Math.sin(this.turretAngle) * 16,
            vx: Math.cos(this.turretAngle) * 2.7,
            vy: Math.sin(this.turretAngle) * 2.7,
            radius: 3.8
          });
          this.shootTimer = 105;
        }
      }
    }
  }

  damage(dmg, game) {
    this.hp -= dmg;
    this.flashTimer = 4;
    if (this.hp <= 0) {
      this.dead = true;
      game.player.score += (this.type === 'turret' ? 500 : (this.type === 'sniper' ? 300 : 100));
      game.spawnExplosion(this.x, this.y - 16, false);
      audio.explosion(false);
    }
  }
}

class BaseWallBoss {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 130;
    this.h = 220;
    this.coreHp = 45;
    this.maxCoreHp = 45;
    this.topTurretHp = 18;
    this.botTurretHp = 18;
    this.coreFlash = 0;
    this.topFlash = 0;
    this.botFlash = 0;
    this.shootTimer = 60;
    this.defeated = false;
    this.explosionSequence = 0;
  }

  update(game) {
    if (this.coreFlash > 0) this.coreFlash--;
    if (this.topFlash > 0) this.topFlash--;
    if (this.botFlash > 0) this.botFlash--;

    if (this.defeated) {
      this.explosionSequence++;
      if (this.explosionSequence % 8 === 0 && this.explosionSequence < 110) {
        const rx = this.x + 15 + Math.random() * 90;
        const ry = this.y - 20 - Math.random() * 170;
        game.spawnExplosion(rx, ry, true);
        audio.explosion(true);
      }
      if (this.explosionSequence >= 120) {
        game.state = 'STAGE_CLEAR';
        audio.stopBgm();
        audio.stageClear();
      }
      return;
    }

    if (game.player.x < this.x - 420) return;

    this.shootTimer--;
    if (this.shootTimer <= 0 && !game.player.dead) {
      if (this.topTurretHp > 0) {
        const tx = this.x + 26;
        const ty = this.y - 145;
        const baseA = Math.atan2((game.player.y - 16) - ty, game.player.x - tx);
        [-0.22, 0.22].forEach(off => {
          game.enemyBullets.push({
            x: tx, y: ty,
            vx: Math.cos(baseA + off) * 3.0,
            vy: Math.sin(baseA + off) * 3.0,
            radius: 4.5,
            isBossOrb: true
          });
        });
      }
      if (this.botTurretHp > 0) {
        const bx = this.x + 26;
        const by = this.y - 95;
        const angle = Math.atan2((game.player.y - 16) - by, game.player.x - bx);
        game.enemyBullets.push({
          x: bx, y: by,
          vx: Math.cos(angle) * 3.2,
          vy: Math.sin(angle) * 3.2,
          radius: 4.5,
          isBossOrb: true
        });
      }
      this.shootTimer = 95;
    }
  }

  checkBulletHit(bullet, game) {
    if (this.defeated) return false;

    const coreBox = { x: this.x + 12, y: this.y - 58, w: 32, h: 36 };
    if (rectCircleHit(coreBox, bullet)) {
      this.coreHp -= bullet.damage;
      this.coreFlash = 4;
      if (this.coreHp <= 0) {
        this.coreHp = 0;
        this.defeated = true;
        game.player.score += 5000;
        game.enemyBullets = [];
        game.spawnExplosion(coreBox.x + 16, coreBox.y + 18, true);
        audio.explosion(true);
      }
      return true;
    }

    if (this.topTurretHp > 0) {
      const topBox = { x: this.x + 10, y: this.y - 160, w: 30, h: 26 };
      if (rectCircleHit(topBox, bullet)) {
        this.topTurretHp -= bullet.damage;
        this.topFlash = 4;
        if (this.topTurretHp <= 0) {
          game.player.score += 1000;
          game.spawnExplosion(topBox.x + 15, topBox.y + 13, true);
          audio.explosion(true);
        }
        return true;
      }
    }

    if (this.botTurretHp > 0) {
      const botBox = { x: this.x + 10, y: this.y - 110, w: 30, h: 26 };
      if (rectCircleHit(botBox, bullet)) {
        this.botTurretHp -= bullet.damage;
        this.botFlash = 4;
        if (this.botTurretHp <= 0) {
          game.player.score += 1000;
          game.spawnExplosion(botBox.x + 15, botBox.y + 13, true);
          audio.explosion(true);
        }
        return true;
      }
    }

    const wallBox = { x: this.x + 28, y: this.y - this.h, w: this.w - 28, h: this.h };
    if (rectCircleHit(wallBox, bullet)) {
      return true;
    }

    return false;
  }
}

class ContraGame {
  constructor(canvas) {
    this.input = new InputManager();
    this.renderer = new Renderer(canvas);
    this.state = 'TITLE'; // 'TITLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER' | 'STAGE_CLEAR'
    this.highScore = 20000;
    this.stageIndex = 0;
    this.stageConfig = STAGES[0];
    this.player = new Player();
    this.loadStage(0, false);
  }

  loadStage(index, preserveStats = false) {
    this.stageIndex = ((index % STAGES.length) + STAGES.length) % STAGES.length;
    this.stageConfig = STAGES[this.stageIndex];
    this.level = this.stageConfig.createData();

    if (!preserveStats) {
      this.player.lives = 5;
      this.player.score = 0;
      this.player.weapon = 'N';
      this.player.rapid = false;
    }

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
    this.runnerSpawnTimer = 60;

    this.level.fixedEnemies.forEach(fe => {
      this.enemies.push(new Enemy(fe.type, fe.x, fe.y, fe.hp));
    });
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

  update() {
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
        this.runnerSpawnTimer = 85 + Math.floor(Math.random() * 55);
        const fromRight = Math.random() < 0.78;
        const spawnX = fromRight ? this.cameraX + CANVAS_W + 16 : this.cameraX - 16;
        const vx = fromRight ? -1.85 : 2.1;
        this.enemies.push(new Enemy('runner', spawnX, 140, 1, vx));
      }
    }

    const pBox = this.player.getHitbox();
    for (const e of this.enemies) {
      e.update(this);
      if (!e.dead && !this.player.dead && rectsOverlap(pBox, e.getHitbox())) {
        this.player.kill(this);
      }
    }

    this.boss.update(this);

    for (const b of this.playerBullets) {
      b.x += b.vx;
      b.y += b.vy;
      b.life--;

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
        if (!e.dead && b.life > 0 && rectCircleHit(e.getHitbox(), b)) {
          e.damage(b.damage, this);
          if (!b.pierce) b.life = 0;
        }
      }

      if (b.life > 0 && this.boss.checkBulletHit(b, this)) {
        if (!b.pierce) b.life = 0;
      }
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
      pt.x += pt.vx;
      pt.y += pt.vy;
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