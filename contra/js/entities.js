// entities.js - 玩家、敌人与基地墙 Boss 实体定义

import {
  CANVAS_H,
  CANVAS_W,
  LEVEL_LENGTH,
  WATER_Y,
  GRAVITY,
  MAX_FALL_SPEED,
  PLAYER_BULLET_LIMITS,
  rectCircleHit
} from './config.js';
import { audio } from './audio.js';

export class Player {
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
          const preferredX = Math.max(game.cameraX + 60, 80);
          const safe = game.findSafeSpawn(preferredX);
          if (safe.x > game.cameraX + CANVAS_W * 0.45) {
            const maxCam = game.boss
              ? game.boss.x - CANVAS_W + 145
              : (game.stageConfig.levelLength || LEVEL_LENGTH) - CANVAS_W;
            game.cameraX = Math.min(Math.max(0, safe.x - 70), maxCam);
          }
          this.weapon = 'N';
          this.rapid = false;
          this.reset(safe.x, safe.y);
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

    const moveSpeed = this.inWater ? 1.65 : 2.25;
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
          this.vy = -6.4;
          this.onGround = false;
          this.variableJumpActive = true;
          this.spinAngle = 0;
          audio.jump();
        }
      } else if (this.inWater) {
        this.vy = -5.8;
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
    } else if (!game.stageConfig.hasWater && !this.onGround && !this.dead && this.y >= CANVAS_H + 18) {
      // 深渊掉落不受复活无敌保护，掉出底缘立即扣血
      this.kill(game, true);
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

    const canAutoFire =
      this.weapon === 'M' ||
      this.weapon === 'S' ||
      this.weapon === 'L' ||
      this.weapon === 'F' ||
      this.weapon === 'H' ||
      this.weapon === 'C' ||
      this.weapon === 'W' ||
      this.rapid;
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
      const spreadCount = 5;
      if (remaining < spreadCount) return;

      const angles = [0, -0.17, 0.17, -0.34, 0.34];
      angles.forEach(offset => {
        const a = baseAngle + offset;
        game.playerBullets.push({
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(a) * 6.5 * speedMult,
          vy: Math.sin(a) * 6.5 * speedMult,
          type: 'S',
          damage: 1.0,
          radius: 3.5,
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
        damage: 1.5,
        radius: 4.5,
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
    } else if (this.weapon === 'F') {
      game.playerBullets.push({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(baseAngle) * 6.0 * speedMult,
        vy: Math.sin(baseAngle) * 6.0 * speedMult,
        gravity: 0.24,
        bounceVy: -4.2,
        type: 'F',
        damage: 2.0,
        radius: 4.5,
        life: 85
      });
      spawned = 1;
      this.fireCooldown = this.rapid ? 6 : 8;
    } else if (this.weapon === 'H') {
      // 追踪导弹：初始略微上扬后自动搜敌转向
      const initAngle = baseAngle - 0.18 * (this.facing || 1);
      const speed = 5.4 * speedMult;
      game.playerBullets.push({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(initAngle) * speed,
        vy: Math.sin(initAngle) * speed,
        angle: initAngle,
        speed,
        turnRate: 0.11,
        type: 'H',
        damage: 2.0,
        radius: 4.5,
        life: 110
      });
      spawned = 1;
      this.fireCooldown = this.rapid ? 9 : 13;
    } else if (this.weapon === 'C') {
      // 爆裂榴弹：命中目标或平台即引爆 36px 范围 AOE 溅射
      game.playerBullets.push({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(baseAngle) * 7.2 * speedMult,
        vy: Math.sin(baseAngle) * 7.2 * speedMult,
        angle: baseAngle,
        gravity: 0.06,
        splashRadius: 38,
        splashDamage: 3.5,
        type: 'C',
        damage: 3.5,
        radius: 5,
        life: 80
      });
      spawned = 1;
      this.fireCooldown = this.rapid ? 12 : 16;
    } else if (this.weapon === 'W') {
      // 双螺旋波纹弹：必须凑齐 2 发配额才齐射一对反相正弦波
      if (remaining < 2) return;
      const speed = 6.6 * speedMult;
      [1, -1].forEach(dir => {
        game.playerBullets.push({
          x: muzzleX,
          y: muzzleY,
          originX: muzzleX,
          originY: muzzleY,
          angle: baseAngle,
          speed,
          dist: 0,
          waveDir: dir,
          waveAmp: 14,
          waveFreq: 0.09,
          vx: Math.cos(baseAngle) * speed,
          vy: Math.sin(baseAngle) * speed,
          type: 'W',
          damage: 1.4,
          radius: 4,
          life: 75
        });
        spawned++;
      });
      this.fireCooldown = this.rapid ? 8 : 11;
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

  kill(game, ignoreInvuln = false) {
    if (this.dead || (!ignoreInvuln && this.invulnTimer > 0)) return;
    this.dead = true;
    this.deathTimer = 70;
    this.vy = -5.5;
    this.lives--;
    game.spawnExplosion(this.x, this.y - 18, false);
    audio.playerDeath();
  }
}

export class Enemy {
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
    this.dying = false;
    this.deathTimer = 0;
    this.recoilVX = 0;
    this.recoilVY = 0;
  }

  getHitbox() {
    if (this.type === 'turret') {
      return { x: this.x - 14, y: this.y - 34, w: 28, h: 34 };
    }
    return { x: this.x - 9, y: this.y - 34, w: 18, h: 34 };
  }

  update(game) {
    if (this.dying) {
      if (this.flashTimer > 0) this.flashTimer--;
      this.deathTimer--;
      this.x += this.recoilVX;
      this.recoilVX *= 0.78;
      this.recoilVY = Math.min(this.recoilVY + GRAVITY, 6);
      this.y += this.recoilVY;
      if (this.deathTimer <= 0) {
        this.dead = true;
        game.spawnRingExplosion(this.x, this.y - 16);
        audio.explosion(false);
      }
      return;
    }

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

      if (!landed) {
        for (const bridge of game.level.bridges) {
          const activeStart = bridge.startX + bridge.explodedCount * bridge.segW;
          const activeEnd = bridge.startX + bridge.segments * bridge.segW;
          if (activeStart < activeEnd && this.x + 6 >= activeStart && this.x - 6 <= activeEnd) {
            if (prevY <= bridge.y + 4 && this.y >= bridge.y && this.vy >= 0) {
              this.y = bridge.y;
              this.vy = 0;
              landed = true;
              const aheadX = this.x + this.facing * 14;
              if (aheadX < activeStart || aheadX > activeEnd) {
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
      if (this.type === 'runner' || this.type === 'sniper') {
        this.dying = true;
        this.deathTimer = 14;
        const awayFromPlayer = this.x >= game.player.x ? 1 : -1;
        this.recoilVX = awayFromPlayer * 2.2;
        this.recoilVY = -3.8;
      } else {
        this.dead = true;
        game.spawnRingExplosion(this.x, this.y - 16);
        audio.explosion(false);
      }
      game.player.score += (this.type === 'turret' ? 500 : (this.type === 'sniper' ? 300 : 100));
    }
  }
}

export class BossTurret {
  constructor(muzzleOffsetY, shootInterval = 20) {
    this.hp = 18;
    this.maxHp = 18;
    this.flashTimer = 0;
    this.muzzleOffsetY = muzzleOffsetY;
    this.shootInterval = shootInterval;
    this.shootTimer = 20 + Math.floor(Math.random() * shootInterval);
  }

  update(game, boss) {
    if (this.flashTimer > 0) this.flashTimer--;
    if (this.hp <= 0 || game.player.dead) return;

    this.shootTimer--;
    if (this.shootTimer <= 0) {
      const muzzleX = boss.x + 16;
      const muzzleY = boss.y + this.muzzleOffsetY;
      const direction = game.player.x >= muzzleX ? 1 : -1;
      const initialSpeed = 2.5 + Math.random() * 3;

      game.enemyBullets.push({
        x: muzzleX,
        y: muzzleY,
        vx: direction * initialSpeed,
        vy: -Math.random() * 0.5,
        radius: 4.5,
        isBossOrb: true
      });
      this.shootTimer = this.shootInterval - Math.floor(Math.random() * 10);
    }
  }

  getHitbox(boss) {
    if (this.muzzleOffsetY === -145) {
      return { x: boss.x + 10, y: boss.y - 160, w: 30, h: 26 };
    }
    return { x: boss.x + 10, y: boss.y - 110, w: 30, h: 26 };
  }
}

export class BaseWallBoss {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 130;
    this.h = 220;
    this.coreHp = 45;
    this.maxCoreHp = 45;
    this.coreFlash = 0;
    this.turrets = [
      new BossTurret(-145, 95),
      new BossTurret(-95, 95)
    ];
    this.defeated = false;
    this.explosionSequence = 0;
  }

  update(game) {
    if (this.coreFlash > 0) this.coreFlash--;

    if (this.defeated) {
      this.explosionSequence++;
      if (this.explosionSequence % 8 === 0 && this.explosionSequence < 110) {
        const rx = this.x + 15 + Math.random() * 90;
        const ry = this.y - 20 - Math.random() * 170;
        game.spawnRingExplosion(rx, ry);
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

    for (const turret of this.turrets) {
      turret.update(game, this);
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
        game.spawnRingExplosion(coreBox.x + 16, coreBox.y + 18);
        audio.explosion(true);
      }
      return true;
    }

    for (const turret of this.turrets) {
      if (turret.hp <= 0) continue;
      const turretBox = turret.getHitbox(this);
      if (rectCircleHit(turretBox, bullet)) {
        turret.hp -= bullet.damage;
        turret.flashTimer = 4;
        if (turret.hp <= 0) {
          game.player.score += 1000;
          game.spawnRingExplosion(turretBox.x + 15, turretBox.y + 13);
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