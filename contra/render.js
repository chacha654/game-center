// render.js - 纯 Canvas 2D 8-Bit 像素渲染器（支持丛林 / 雪地水平推进）

import { CANVAS_W, CANVAS_H, WATER_Y } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  render(game) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

    if (game.state === 'TITLE') {
      this.drawTitleScreen(ctx, game.highScore, game.stageConfig);
      return;
    }

    const isSnow = game.stageConfig.theme === 'snow';

    // 1. 背景（第一关丛林蓝天 / 第二关冰原雪山）
    this.drawParallaxBackground(ctx, game.cameraX, isSnow);

    // 2. 背景树林 / 雪松
    this.drawJungleTrees(ctx, game.level.trees, game.cameraX, isSnow);

    // 3. 地形平台（丛林岩草 / 雪地冰岩与积雪覆盖）
    this.drawPlatforms(ctx, game.level.platforms, game.cameraX, isSnow);

    // 4. 爆破木桥 / 冰桥
    this.drawBridges(ctx, game.level.bridges, game.cameraX, isSnow);

    // 5. 壁挂武器传感器
    this.drawWallSensors(ctx, game.level.wallSensors, game.cameraX);

    // 6. 水域（仅第一关显示）
    if (game.stageConfig.hasWater) {
      this.drawWater(ctx);
    }

    // 7. 终点基地防御墙 Boss
    this.drawBoss(ctx, game.boss, game.cameraX, isSnow);

    // 8. 敌人、飞行胶囊、掉落道具
    for (const e of game.enemies) {
      this.drawEnemy(ctx, e, game.cameraX);
    }
    this.drawCapsulesAndDrops(ctx, game.flyingCapsules, game.powerupDrops, game.cameraX);

    // 9. 玩家角色
    this.drawPlayer(ctx, game.player, game.cameraX);

    // 10. 子弹与激光
    this.drawBullets(ctx, game.playerBullets, game.enemyBullets, game.cameraX);

    // 11. 雪地飘雪粒子（仅雪地关）
    if (isSnow) {
      this.drawSnowflakes(ctx, game.cameraX);
    }

    // 12. 爆炸粒子
    for (const pt of game.particles) {
      ctx.fillStyle = pt.color;
      ctx.fillRect(
        Math.round(pt.x - game.cameraX - pt.size / 2),
        Math.round(pt.y - pt.size / 2),
        Math.round(pt.size),
        Math.round(pt.size)
      );
    }

    // 13. 顶部经典 NES HUD
    this.drawHUD(ctx, game.player, game.highScore, game.stageConfig);

    // 14. 暂停 / Game Over / Stage Clear 覆盖层
    if (game.state === 'PAUSED') {
      this.drawPauseOverlay(ctx, game.player.score);
    } else if (game.state === 'GAME_OVER') {
      this.drawOverlay(ctx, 'GAME OVER', '#ef4444', '按 ENTER 键重新挑战（按 ] 跳关）', game.player.score);
    } else if (game.state === 'STAGE_CLEAR') {
      this.drawOverlay(
        ctx,
        `${game.stageConfig.name} CLEAR!`,
        '#facc15',
        '按 ENTER 进入下一关（按 ] 随时跳关）',
        game.player.score
      );
    }
  }

  drawPauseOverlay(ctx, score) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.textAlign = 'center';
    ctx.font = 'bold 28px "Press Start 2P", monospace';
    ctx.fillStyle = '#000000';
    ctx.fillText('PAUSED', CANVAS_W / 2 + 3, CANVAS_H / 2 - 15);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('PAUSED', CANVAS_W / 2, CANVAS_H / 2 - 18);

    ctx.font = '12px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`SCORE: ${score}`, CANVAS_W / 2, CANVAS_H / 2 + 22);

    if (Math.floor(Date.now() / 350) % 2 === 0) {
      ctx.font = '11px monospace';
      ctx.fillStyle = '#fde047';
      ctx.fillText('按 ENTER 键继续游戏（按 ] 跳关）', CANVAS_W / 2, CANVAS_H / 2 + 62);
    }
  }

  drawParallaxBackground(ctx, cameraX, isSnow) {
    if (isSnow) {
      ctx.fillStyle = '#1e3a5f';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // 飘浮雪云
      ctx.fillStyle = '#e2e8f0';
      const cloudParallax = cameraX * 0.14;
      for (let i = 0; i < 8; i++) {
        const cx = ((i * 220 - cloudParallax) % (CANVAS_W + 180) + (CANVAS_W + 180)) % (CANVAS_W + 180) - 90;
        const cy = 38 + (i % 3) * 22;
        ctx.fillRect(cx, cy, 58, 10);
        ctx.fillRect(cx + 12, cy - 5, 34, 5);
      }

      // 远处雪峰
      const mountainParallax = cameraX * 0.28;
      for (let i = -1; i < 6; i++) {
        const mx = i * 170 - (mountainParallax % 170);
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.moveTo(mx, 290);
        ctx.lineTo(mx + 85, 120);
        ctx.lineTo(mx + 170, 290);
        ctx.closePath();
        ctx.fill();

        // 山顶积雪帽
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(mx + 60, 175);
        ctx.lineTo(mx + 85, 120);
        ctx.lineTo(mx + 110, 175);
        ctx.closePath();
        ctx.fill();
      }
      return;
    }

    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.fillStyle = '#dbeafe';
    const cloudParallax = cameraX * 0.15;
    for (let i = 0; i < 8; i++) {
      const cx = ((i * 220 - cloudParallax) % (CANVAS_W + 180) + (CANVAS_W + 180)) % (CANVAS_W + 180) - 90;
      const cy = 42 + (i % 3) * 24;
      ctx.fillRect(cx, cy, 56, 10);
      ctx.fillRect(cx + 10, cy - 6, 36, 6);
    }

    const mountainParallax = cameraX * 0.3;
    ctx.fillStyle = '#1e40af';
    for (let i = -1; i < 6; i++) {
      const mx = i * 160 - (mountainParallax % 160);
      ctx.beginPath();
      ctx.moveTo(mx, 280);
      ctx.lineTo(mx + 80, 135);
      ctx.lineTo(mx + 160, 280);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawJungleTrees(ctx, trees, cameraX, isSnow) {
    for (const t of trees) {
      const sx = Math.round(t.x - cameraX);
      if (sx < -60 || sx > CANVAS_W + 60) continue;

      if (isSnow) {
        // 雪地枯木/覆雪松树
        ctx.fillStyle = '#334155';
        ctx.fillRect(sx, 285 - t.h, t.trunkW, t.h);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(sx + 2, 285 - t.h, 3, t.h);

        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(sx - 20, 285 - t.h - 14, t.trunkW + 40, 16);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(sx - 14, 285 - t.h - 22, t.trunkW + 28, 10);
        continue;
      }

      ctx.fillStyle = '#451a03';
      ctx.fillRect(sx, 280 - t.h, t.trunkW, t.h);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(sx + 3, 280 - t.h, 4, t.h);

      ctx.fillStyle = '#14532d';
      ctx.fillRect(sx - 24, 280 - t.h - 18, t.trunkW + 48, 24);
      ctx.fillStyle = '#166534';
      ctx.fillRect(sx - 16, 280 - t.h - 28, t.trunkW + 32, 14);
    }
  }

  drawPlatforms(ctx, platforms, cameraX, isSnow) {
    for (const p of platforms) {
      const sx = Math.round(p.x - cameraX);
      if (sx + p.w < -10 || sx > CANVAS_W + 10) continue;

      if (isSnow) {
        if (p.type === 'ground') {
          ctx.fillStyle = '#334155';
          ctx.fillRect(sx, p.y, p.w, p.h);

          ctx.fillStyle = '#475569';
          for (let rx = sx + 6; rx < sx + p.w - 12; rx += 26) {
            for (let ry = p.y + 16; ry < p.y + p.h - 10; ry += 24) {
              ctx.fillRect(rx, ry, 15, 11);
            }
          }

          // 顶部厚积雪与雪檐
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(sx, p.y, p.w, 9);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx, p.y, p.w, 4);
        } else {
          ctx.fillStyle = '#64748b';
          ctx.fillRect(sx, p.y, p.w, p.h);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(sx, p.y, p.w, 5);
          ctx.fillStyle = '#cbd5e1';
          for (let gx = sx + 4; gx < sx + p.w - 6; gx += 12) {
            ctx.fillRect(gx, p.y + p.h, 6, 3);
          }
        }
        continue;
      }

      if (p.type === 'ground') {
        ctx.fillStyle = '#7c2d12';
        ctx.fillRect(sx, p.y, p.w, p.h);

        ctx.fillStyle = '#9a3412';
        for (let rx = sx + 6; rx < sx + p.w - 12; rx += 24) {
          for (let ry = p.y + 14; ry < p.y + p.h - 10; ry += 22) {
            ctx.fillRect(rx, ry, 14, 12);
          }
        }

        ctx.fillStyle = '#16a34a';
        ctx.fillRect(sx, p.y, p.w, 8);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(sx, p.y, p.w, 3);
      } else {
        ctx.fillStyle = '#15803d';
        ctx.fillRect(sx, p.y, p.w, p.h);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(sx, p.y, p.w, 4);
        ctx.fillStyle = '#14532d';
        for (let gx = sx + 4; gx < sx + p.w - 6; gx += 12) {
          ctx.fillRect(gx, p.y + p.h, 6, 4);
        }
      }
    }
  }

  drawBridges(ctx, bridges, cameraX, isSnow) {
    for (const b of bridges) {
      for (let i = b.explodedCount; i < b.segments; i++) {
        const segX = Math.round(b.startX + i * b.segW - cameraX);
        if (segX + b.segW < 0 || segX > CANVAS_W) continue;

        ctx.fillStyle = isSnow ? '#0284c7' : '#b45309';
        ctx.fillRect(segX + 1, b.y, b.segW - 2, 10);
        ctx.fillStyle = isSnow ? '#e0f2fe' : '#fbbf24';
        ctx.fillRect(segX + 2, b.y + 1, b.segW - 4, 2);
        ctx.fillStyle = isSnow ? '#0c4a6e' : '#451a03';
        ctx.fillRect(segX + 4, b.y + 10, 4, 6);
        ctx.fillRect(segX + b.segW - 8, b.y + 10, 4, 6);
      }
    }
  }

  drawWallSensors(ctx, wallSensors, cameraX) {
    const pulse = Math.floor(Date.now() / 160) % 2 === 0;
    for (const ws of wallSensors) {
      if (ws.dead) continue;
      const sx = Math.round(ws.x - cameraX);
      if (sx < -20 || sx > CANVAS_W + 20) continue;

      ctx.fillStyle = '#475569';
      ctx.fillRect(sx - 12, ws.y - 12, 24, 24);
      ctx.fillStyle = pulse ? '#ef4444' : '#991b1b';
      ctx.beginPath();
      ctx.arc(sx, ws.y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawWater(ctx) {
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, WATER_Y, CANVAS_W, CANVAS_H - WATER_Y);

    ctx.fillStyle = '#38bdf8';
    const waveShift = Math.floor(Date.now() / 140) % 16;
    for (let wx = -16; wx < CANVAS_W + 16; wx += 16) {
      ctx.fillRect(wx + waveShift, WATER_Y, 10, 3);
    }
  }

  drawSnowflakes(ctx, cameraX) {
    const t = Date.now() * 0.04;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    for (let i = 0; i < 28; i++) {
      const fx = (((i * 73 - cameraX * 0.4 + Math.sin(t * 0.03 + i) * 14) % CANVAS_W) + CANVAS_W) % CANVAS_W;
      const fy = ((i * 41 + t + (i % 5) * 12) % CANVAS_H);
      const sz = (i % 3 === 0) ? 3 : 2;
      ctx.fillRect(Math.round(fx), Math.round(fy), sz, sz);
    }
  }

  drawBoss(ctx, boss, cameraX, isSnow = false) {
    const sx = Math.round(boss.x - cameraX);
    const sy = Math.round(boss.y);
    if (sx > CANVAS_W + 20) return;

    ctx.save();
    ctx.translate(sx, sy);

    ctx.fillStyle = boss.defeated ? '#1f2937' : (isSnow ? '#1e293b' : '#334155');
    ctx.fillRect(26, -210, 110, 210);

    ctx.fillStyle = '#0f172a';
    for (let row = -200; row < -10; row += 35) {
      ctx.fillRect(32, row, 98, 4);
    }
    ctx.fillStyle = isSnow ? '#94a3b8' : '#64748b';
    ctx.fillRect(26, -210, 6, 210);
    if (isSnow) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(24, -213, 114, 5);
    }

    const blink = Math.floor(Date.now() / 200) % 2 === 0;
    ctx.fillStyle = (!boss.defeated && blink) ? '#ef4444' : '#7f1d1d';
    ctx.fillRect(36, -222, 16, 12);

    this._drawWallTurret(ctx, 24, -147, boss.topTurretHp > 0, boss.topFlash > 0);
    this._drawWallTurret(ctx, 24, -97, boss.botTurretHp > 0, boss.botFlash > 0);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(10, -60, 34, 40);
    if (!boss.defeated) {
      const pulse = Math.sin(Date.now() * 0.015) * 3;
      ctx.fillStyle = boss.coreFlash > 0 ? '#ffffff' : '#dc2626';
      ctx.beginPath();
      ctx.arc(26, -40, 13 + pulse * 0.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fca5a5';
      ctx.beginPath();
      ctx.arc(23, -43, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#090d16';
      ctx.fillRect(14, -56, 26, 32);
    }

    if (!boss.defeated && sx < CANVAS_W - 20) {
      const barW = 90;
      const ratio = Math.max(0, boss.coreHp / boss.maxCoreHp);
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(15, -242, barW + 4, 10);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(17, -240, Math.round(barW * ratio), 6);
    }

    ctx.restore();
  }

  _drawWallTurret(ctx, x, y, alive, flash) {
    ctx.save();
    ctx.translate(x, y);
    if (!alive) {
      ctx.fillStyle = '#111827';
      ctx.fillRect(-12, -10, 24, 20);
      ctx.restore();
      return;
    }
    ctx.fillStyle = flash ? '#ffffff' : '#475569';
    ctx.fillRect(-12, -11, 24, 22);
    ctx.fillStyle = flash ? '#ffffff' : '#ef4444';
    ctx.fillRect(-24, -4, 16, 8);
    ctx.restore();
  }

  drawEnemy(ctx, enemy, camX) {
    if (enemy.dead) return;
    const sx = Math.round(enemy.x - camX);
    const sy = Math.round(enemy.y);
    if (sx < -40 || sx > CANVAS_W + 40) return;

    ctx.save();
    ctx.translate(sx, sy);

    if (enemy.flashTimer > 0) {
      ctx.filter = 'brightness(2.5)';
    }

    if (enemy.type === 'turret') {
      ctx.fillStyle = '#475569';
      ctx.fillRect(-14, -19, 28, 19);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-12, -19, 24, 3);

      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.arc(0, -24, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(-4, -28, 4, 4);

      ctx.save();
      ctx.translate(0, -24);
      ctx.rotate(enemy.turretAngle);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(4, -3, 14, 6);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(15, -2, 3, 4);
      ctx.restore();
    } else {
      ctx.scale(enemy.facing, 1);
      const isSniper = enemy.type === 'sniper';
      const stride = enemy.type === 'runner' ? Math.sin(enemy.anim) * 4 : 0;
      ctx.fillStyle = isSniper ? '#1e3a8a' : '#991b1b';
      ctx.fillRect(-6 + stride, -16, 5, 16);
      ctx.fillRect(1 - stride, -16, 5, 16);

      ctx.fillStyle = isSniper ? '#15803d' : '#16a34a';
      ctx.fillRect(-6, -29, 12, 14);

      ctx.fillStyle = '#fcd34d';
      ctx.fillRect(-4, -37, 8, 8);
      ctx.fillStyle = isSniper ? '#14532d' : '#dc2626';
      ctx.fillRect(-5, -39, 10, 4);

      if (isSniper) {
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(3, -25, 15, 3);
      }
    }

    ctx.restore();
  }

  drawCapsulesAndDrops(ctx, flyingCapsules, powerupDrops, cameraX) {
    for (const fc of flyingCapsules) {
      if (fc.dead) continue;
      const sx = Math.round(fc.x - cameraX);
      const sy = Math.round(fc.y);

      ctx.fillStyle = '#dc2626';
      ctx.fillRect(sx - 12, sy - 6, 24, 12);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(sx - 16, sy - 3, 6, 6);
      ctx.fillRect(sx + 10, sy - 3, 6, 6);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(sx - 4, sy - 3, 8, 6);
    }

    for (const drop of powerupDrops) {
      if (drop.dead) continue;
      const sx = Math.round(drop.x - cameraX);
      const sy = Math.round(drop.y - 8);

      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(sx - 12, sy - 8, 24, 16);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(sx - 10, sy - 6, 20, 12);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(drop.weapon, sx, sy + 1);
    }
  }

  drawPlayer(ctx, player, camX) {
    if (player.invulnTimer > 0 && Math.floor(player.invulnTimer / 3) % 2 === 0 && !player.dead) {
      return;
    }

    const sx = Math.round(player.x - camX);
    const sy = Math.round(player.y);

    ctx.save();
    ctx.translate(sx, sy);

    if (player.dead) {
      ctx.scale(player.facing, 1);
      ctx.rotate(-0.6);
      this._drawPlayerBodyPixels(ctx, player, true);
      ctx.restore();
      return;
    }

    if (!player.onGround && !player.inWater) {
      ctx.translate(0, -18);
      ctx.rotate(player.spinAngle);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(-9, -9, 18, 18);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-6, -6, 12, 12);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-8, -3, 16, 4);
      ctx.restore();
      return;
    }

    if (player.inWater) {
      ctx.fillStyle = '#e0f2fe';
      const wave = Math.sin(Date.now() * 0.015) * 2;
      ctx.fillRect(-13, -3, 26, 3);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-10 + wave, -5, 20, 2);

      ctx.scale(player.facing, 1);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-6, -15, 12, 12);
      ctx.fillRect(-5, -24, 10, 9);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-6, -26, 11, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-6, -22, 12, 3);
      ctx.fillRect(-10, -21, 4, 2);

      ctx.fillStyle = '#374151';
      if (player.aimY < 0 && player.aimX === 0) {
        ctx.fillRect(1, -34, 4, 14);
      } else if (player.aimY < 0) {
        ctx.fillRect(4, -24, 11, 4);
      } else {
        ctx.fillRect(5, -13, 14, 4);
      }
      ctx.restore();
      return;
    }

    if (player.crouching) {
      ctx.scale(player.facing, 1);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(-15, -8, 16, 8);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-18, -8, 4, 8);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, -10, 11, 9);
      ctx.fillRect(7, -16, 9, 8);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(6, -18, 10, 3);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(6, -15, 11, 2);
      ctx.fillStyle = '#374151';
      ctx.fillRect(11, -10, 14, 4);
      ctx.fillStyle = '#9ca3af';
      ctx.fillRect(22, -10, 3, 2);
      ctx.restore();
      return;
    }

    ctx.scale(player.facing, 1);
    this._drawPlayerBodyPixels(ctx, player, false);
    ctx.restore();
  }

  _drawPlayerBodyPixels(ctx, player, isDead) {
    const runCycle = Math.floor(player.animFrame) % 4;

    ctx.fillStyle = '#1d4ed8';
    if (isDead) {
      ctx.fillRect(-8, -16, 16, 8);
    } else if (runCycle === 0) {
      ctx.fillRect(-6, -18, 5, 14);
      ctx.fillRect(1, -18, 5, 14);
    } else if (runCycle === 1 || runCycle === 3) {
      ctx.fillRect(-4, -18, 8, 14);
    } else {
      ctx.fillRect(-9, -18, 6, 13);
      ctx.fillRect(3, -18, 6, 13);
    }

    ctx.fillStyle = '#78350f';
    if (!isDead) {
      if (runCycle === 2) {
        ctx.fillRect(-10, -5, 7, 5);
        ctx.fillRect(3, -5, 7, 5);
      } else {
        ctx.fillRect(-6, -4, 6, 4);
        ctx.fillRect(1, -4, 6, 4);
      }
    }

    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-6, -30, 12, 13);
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-2, -28, 6, 9);

    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-5, -39, 10, 9);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-6, -41, 11, 4);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-6, -37, 12, 3);
    const ribbonY = (Math.floor(player.animFrame) % 2 === 0) ? -36 : -35;
    ctx.fillRect(-10, ribbonY, 4, 2);

    ctx.fillStyle = '#374151';
    if (player.aimY < 0 && player.aimX === 0) {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, -35, 4, 8);
      ctx.fillStyle = '#374151';
      ctx.fillRect(0, -48, 4, 15);
    } else if (player.aimY < 0) {
      ctx.save();
      ctx.translate(2, -26);
      ctx.rotate(-0.75);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, -2, 7, 4);
      ctx.fillStyle = '#374151';
      ctx.fillRect(5, -2, 14, 4);
      ctx.restore();
    } else if (player.aimY > 0) {
      ctx.save();
      ctx.translate(2, -23);
      ctx.rotate(0.75);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, -2, 7, 4);
      ctx.fillStyle = '#374151';
      ctx.fillRect(5, -2, 14, 4);
      ctx.restore();
    } else {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(2, -26, 7, 4);
      ctx.fillStyle = '#374151';
      ctx.fillRect(6, -26, 15, 4);
      ctx.fillStyle = '#9ca3af';
      ctx.fillRect(19, -26, 3, 2);
    }
  }

  drawBullets(ctx, playerBullets, enemyBullets, cameraX) {
    for (const b of playerBullets) {
      const sx = Math.round(b.x - cameraX);
      const sy = Math.round(b.y);

      if (b.type === 'L') {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(b.angle || 0);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-14, -3, 28, 6);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-12, -1, 24, 2);
        ctx.restore();
      } else if (b.type === 'S' || b.type === 'M') {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(sx, sy, b.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, b.radius * 0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(sx, sy, b.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const blink = Math.floor(Date.now() / 80) % 2 === 0;
    for (const eb of enemyBullets) {
      const sx = Math.round(eb.x - cameraX);
      const sy = Math.round(eb.y);
      ctx.fillStyle = blink ? '#ef4444' : '#facc15';
      ctx.beginPath();
      ctx.arc(sx, sy, eb.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 1, sy - 1, 2, 2);
    }
  }

  drawHUD(ctx, player, highScore, stageConfig) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(0, 0, CANVAS_W, 28);

    const displayLives = Math.max(0, player.lives - 1);
    for (let i = 0; i < displayLives; i++) {
      const lx = 14 + i * 16;
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(lx, 7, 10, 12);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(lx + 2, 9, 6, 4);
    }

    ctx.font = 'bold 10px "Press Start 2P", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`1P ${String(player.score).padStart(7, '0')}`, 92, 18);

    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`STG${stageConfig.id}`, 212, 18);

    ctx.fillStyle = '#facc15';
    ctx.fillText(`HI ${String(highScore).padStart(7, '0')}`, 272, 18);

    const weaponNames = { N: 'NORMAL', S: 'SPREAD [S]', M: 'MACHINE [M]', L: 'LASER [L]' };
    ctx.textAlign = 'right';
    ctx.fillStyle = player.weapon === 'N' ? '#e5e7eb' : '#f87171';
    ctx.fillText(`${weaponNames[player.weapon]}${player.rapid ? '+R' : ''}`, CANVAS_W - 10, 18);
  }

  drawTitleScreen(ctx, highScore, stageConfig) {
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.font = '12px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.fillText(`HI-SCORE  ${String(highScore).padStart(7, '0')}`, CANVAS_W / 2, 42);

    const grad = ctx.createLinearGradient(0, 85, 0, 155);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.45, '#f97316');
    grad.addColorStop(1, '#dc2626');

    ctx.font = 'bold 54px "Press Start 2P", Impact, sans-serif';
    ctx.fillStyle = '#7f1d1d';
    ctx.fillText('CONTRA', CANVAS_W / 2 + 4, 148);
    ctx.fillStyle = grad;
    ctx.fillText('CONTRA', CANVAS_W / 2, 144);

    ctx.font = '11px "Press Start 2P", monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(stageConfig.name, CANVAS_W / 2, 182);

    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(CANVAS_W / 2 - 22, 205, 16, 28);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(CANVAS_W / 2 - 20, 195, 12, 12);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(CANVAS_W / 2 - 21, 197, 14, 3);

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(CANVAS_W / 2 + 6, 205, 16, 28);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(CANVAS_W / 2 + 8, 195, 12, 12);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(CANVAS_W / 2 + 7, 197, 14, 3);

    if (Math.floor(Date.now() / 350) % 2 === 0) {
      ctx.font = '14px "Press Start 2P", monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('► 1 PLAYER START', CANVAS_W / 2, 282);
    }

    ctx.font = '10px monospace';
    ctx.fillStyle = '#9ca3af';
    ctx.fillText('按 ENTER 或 射击键(J) 开始战斗 • 按 ] 键跳关', CANVAS_W / 2, 326);
    ctx.fillText('KONAMI 1988 TRIBUTE • HTML5 CANVAS', CANVAS_W / 2, 356);
  }

  drawOverlay(ctx, title, color, subtitle, score) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.textAlign = 'center';
    ctx.font = 'bold 28px "Press Start 2P", monospace';
    ctx.fillStyle = '#000000';
    ctx.fillText(title, CANVAS_W / 2 + 3, CANVAS_H / 2 - 15);
    ctx.fillStyle = color;
    ctx.fillText(title, CANVAS_W / 2, CANVAS_H / 2 - 18);

    ctx.font = '12px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`FINAL SCORE: ${score}`, CANVAS_W / 2, CANVAS_H / 2 + 22);

    if (Math.floor(Date.now() / 350) % 2 === 0) {
      ctx.font = '11px monospace';
      ctx.fillStyle = '#fde047';
      ctx.fillText(subtitle, CANVAS_W / 2, CANVAS_H / 2 + 62);
    }
  }
}