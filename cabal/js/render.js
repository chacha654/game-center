// CabalGame Canvas 矢量渲染管线（非 ES Module，全局类 GameRenderer）
class GameRenderer {
  constructor(ctx) {
    this.ctx = ctx;
  }

  render(game) {
    const ctx = this.ctx;
    ctx.save();

    // 屏幕震动偏移
    if (game.shakeIntensity > 0) {
      const sx = (Math.random() - 0.5) * game.shakeIntensity * 2;
      const sy = (Math.random() - 0.5) * game.shakeIntensity * 2;
      ctx.translate(sx, sy);
    }

    // 1. 绘制关卡背景（远景天空、山脉/基地围墙、纵深沙地/水泥地面）
    this.drawBackground(ctx, game);

    // 2. 绘制手雷落点预警圈
    this.drawGrenades(ctx, game);

    // 3. 按 Y 轴深度排序渲染掩体与敌人（还原纵深遮挡关系）
    const renderList = [];
    game.covers.forEach((c) => {
      if (!c.destroyed) renderList.push({ sortY: c.y + c.h, kind: 'cover', obj: c });
    });
    game.enemies.forEach((e) => {
      renderList.push({ sortY: e.y, kind: 'enemy', obj: e });
    });
    renderList.sort((a, b) => a.sortY - b.sortY);

    renderList.forEach((item) => {
      if (item.kind === 'cover') this.drawCover(ctx, item.obj);
      else this.drawEnemy(ctx, item.obj);
    });

    // 4. 绘制掉落道具
    this.drawPickups(ctx, game);

    // 5. 绘制玩家曳光弹
    game.playerTracers.forEach((t) => {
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
    this.drawPlayer(ctx, game);

    // 7. 绘制迎面飞来的敌方子弹（带透视缩放与阴影）
    this.drawEnemyBullets(ctx, game);

    // 8. 绘制爆炸粒子与飘字
    this.drawParticles(ctx, game);
    this.drawFloatingTexts(ctx, game);

    // 9. 绘制准星（仅战斗中显示）
    if (game.state === 'PLAYING') {
      this.drawCrosshair(ctx, game);
    }

    // 10. 绘制顶部/底部经典街机 HUD（生命、手雷、武器、ENEMY 红色进度条）
    this.drawHUD(ctx, game);

    // 11. 绘制状态覆盖层（开始界面 / 过关欢呼字幕 / 通关 / 失败 / 暂停）
    this.drawOverlayScreens(ctx, game);

    ctx.restore();
  }

  drawBackground(ctx, game) {
    const lvl = CONFIG.LEVELS[game.levelIndex] || CONFIG.LEVELS[0];
    const theme = lvl.theme;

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

    ctx.fillStyle = (theme === 'fortress' || theme === 'night') ? '#1e293b' : '#78350f';
    ctx.fillRect(0, CONFIG.GROUND_Y + 8, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT - CONFIG.GROUND_Y);
  }

  drawCover(ctx, c) {
    ctx.save();
    if (c.collapsing) {
      const progress = 1 - Math.max(0, c.collapseTimer / c.collapseDuration);
      const cx = c.x + c.w / 2;
      const bottomY = c.y + c.h;

      const jitterX = Math.sin(progress * 110 + (c.collapseSeed || 0)) * (1 - progress * 0.6) * 3.5;
      const scaleX = 1 + progress * 0.1;
      const scaleY = Math.max(0.2, 1 - progress * 0.72);
      const blinkAlpha = progress > 0.6 && Math.floor(progress * 28) % 2 === 0 ? 0.35 : 1;

      ctx.globalAlpha = Math.max(0, (1 - progress * 0.9) * blinkAlpha);
      ctx.translate(cx + jitterX, bottomY);
      ctx.scale(scaleX, scaleY);
      ctx.translate(-cx, -bottomY);
    }
    if (c.hitFlash > 0) {
      c.hitFlash -= 0.016;
      ctx.filter = 'brightness(1.8)';
    }

    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(c.x + c.w / 2, c.y + c.h, c.w * 0.52, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (c.type === 'sandbag') {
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
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.strokeRect(c.x, c.y, c.w, c.h);
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(c.x + c.w, c.y + c.h);
      ctx.moveTo(c.x + c.w, c.y);
      ctx.lineTo(c.x, c.y + c.h);
      ctx.stroke();
    } else if (c.type === 'barrel') {
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#7f1d1d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.w, c.h, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(c.x + 2, c.y + c.h * 0.35, c.w - 4, 8);
      ctx.fillStyle = '#7f1d1d';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TNT', c.x + c.w / 2, c.y + c.h * 0.35 + 7);
    } else if (c.type === 'roadblock') {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.w, c.h, 5);
      ctx.fillStyle = '#365314';
      ctx.fill();

      ctx.clip();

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

      ctx.strokeStyle = '#1a2e05';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(c.x, c.y, c.w, c.h, 5);
      ctx.stroke();
    } else if (c.type === 'wall') {
      ctx.fillStyle = '#94a3b8';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.strokeRect(c.x, c.y, c.w, c.h);
      ctx.beginPath();
      ctx.moveTo(c.x, c.y + c.h * 0.5);
      ctx.lineTo(c.x + c.w, c.y + c.h * 0.5);
      ctx.moveTo(c.x + c.w * 0.5, c.y);
      ctx.lineTo(c.x + c.w * 0.5, c.y + c.h * 0.5);
      ctx.stroke();
    } else if (c.type === 'bunker') {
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
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(c.x + c.w * 0.22, c.y + c.h * 0.32, c.w * 0.56, 12);
    }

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

    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(e.x, e.y, e.w * 0.48, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (e.type === 'jeep') {
      ctx.fillStyle = '#3f6212';
      ctx.strokeStyle = '#1a2e05';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(e.x - 45, e.y - 36, 90, 26, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#4d7c0f';
      ctx.fillRect(e.x - 18, e.y - 50, 36, 15);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(e.x - 4, e.y - 45, 8, 16);

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(e.x - 28, e.y - 10, 11, 0, Math.PI * 2);
      ctx.arc(e.x + 28, e.y - 10, 11, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'chopper') {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(e.x, e.y - 24, 46, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(e.x + e.dir * 22, e.y - 24, 16, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      const bladeW = 55 * Math.abs(Math.sin(e.anim * 3));
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(e.x - bladeW, e.y - 46);
      ctx.lineTo(e.x + bladeW, e.y - 46);
      ctx.stroke();
    } else {
      const crouchOffset = e.isCrouching ? 10 : 0;
      const stride = e.isCrouching ? 0 : Math.sin(e.anim) * 4;

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(e.x - 8, e.y - 14 + crouchOffset * 0.5, 6, 14 - crouchOffset * 0.5 + stride * 0.4);
      ctx.fillRect(e.x + 2, e.y - 14 + crouchOffset * 0.5, 6, 14 - crouchOffset * 0.5 - stride * 0.4);

      ctx.fillStyle = e.type === 'grenadier' ? '#7c3aed' : (e.type === 'rusher' ? '#dc2626' : '#15803d');
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(e.x - 10, e.y - 30 + crouchOffset, 20, 18, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(e.x, e.y - 36 + crouchOffset, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(e.x, e.y - 38 + crouchOffset, 7.5, Math.PI, 0);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(e.x - 2, e.y - 24 + crouchOffset, 5, 11);
    }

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

  drawPlayer(ctx, game) {
    const p = game.player;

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
    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 2, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    if (game.state === 'STAGE_CLEAR') {
      const jumpOffset = Math.abs(Math.sin(game.celebrationTimer * 9)) * 18;
      const py = p.y - jumpOffset;

      ctx.fillStyle = '#365314';
      ctx.fillRect(p.x - 10, py - 18, 8, 18);
      ctx.fillRect(p.x + 2, py - 18, 8, 18);

      ctx.fillStyle = '#2563eb';
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(p.x - 12, py - 38, 24, 22, 5);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#fdba74';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x - 11, py - 34);
      ctx.lineTo(p.x - 20, py - 52);
      ctx.moveTo(p.x + 11, py - 34);
      ctx.lineTo(p.x + 20, py - 52);
      ctx.stroke();

      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.arc(p.x, py - 45, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(p.x - 9, py - 47, 18, 4);
      ctx.restore();
      return;
    }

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

      ctx.strokeStyle = '#93c5fd';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 1.2);
      ctx.stroke();

      ctx.restore();
      return;
    }

    const walkBob = Math.abs(Math.sin(p.walkAnim)) * 3;
    const recoilY = p.recoilAnim * 2.5;
    const py = p.y - walkBob + recoilY;

    ctx.fillStyle = '#3f6212';
    ctx.strokeStyle = '#1a2e05';
    ctx.lineWidth = 1.8;
    const legSwing = Math.sin(p.walkAnim) * 3;
    ctx.fillRect(p.x - 10, py - 18 + legSwing, 8, 18 - legSwing);
    ctx.strokeRect(p.x - 10, py - 18 + legSwing, 8, 18 - legSwing);
    ctx.fillRect(p.x + 2, py - 18 - legSwing, 8, 18 + legSwing);
    ctx.strokeRect(p.x + 2, py - 18 - legSwing, 8, 18 + legSwing);

    ctx.fillStyle = '#2563eb';
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(p.x - 12, py - 38, 24, 22, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fdba74';
    ctx.fillRect(p.x - 16, py - 35, 5, 13);
    ctx.fillRect(p.x + 11, py - 35, 5, 13);

    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(p.x, py - 45, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(p.x - 9, py - 47, 18, 4);
    ctx.beginPath();
    ctx.moveTo(p.x + 8, py - 45);
    ctx.lineTo(p.x + 16, py - 41 + Math.sin(p.walkAnim) * 2);
    ctx.lineTo(p.x + 14, py - 38);
    ctx.fill();

    const aimAngle = Math.atan2(p.crosshairY - (py - 30), p.crosshairX - p.x);
    ctx.save();
    ctx.translate(p.x + 6, py - 30);
    ctx.rotate(aimAngle);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, -3, 20, 6);
    if (p.recoilAnim > 0.65) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(23, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.restore();
  }

  drawEnemyBullets(ctx, game) {
    game.enemyBullets.forEach((b) => {
      const r = (b.destructible ? 7 : 5.5) * (b.scale || 1);

      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y + 12 * (b.scale || 1), r * 0.9, r * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = b.destructible ? '#f97316' : '#ef4444';
      ctx.beginPath();
      ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(b.x - r * 0.25, b.y - r * 0.25, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  drawGrenades(ctx, game) {
    game.grenades.forEach((g) => {
      const t = g.timer / g.duration;
      const curX = g.startX + (g.targetX - g.startX) * t;
      const arcHeight = Math.sin(t * Math.PI) * 95;
      const curY = g.startY + (g.targetY - g.startY) * t - arcHeight;

      ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(g.targetX, g.targetY, 14 * (1 - t * 0.5), 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#15803d';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(curX, curY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  drawPickups(ctx, game) {
    game.pickups.forEach((item) => {
      const y = item.y + Math.sin(item.bob) * 3;
      const colors = {
        MACHINE: { bg: '#0284c7', label: 'M' },
        SHOTGUN: { bg: '#ea580c', label: 'S' },
        GRENADE: { bg: '#16a34a', label: 'G' },
        MEDAL: { bg: '#eab308', label: '★' }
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

  drawCrosshair(ctx, game) {
    const cx = game.player.crosshairX;
    const cy = game.player.crosshairY;
    const isFiring = game.input.keys.fire;
    const radius = isFiring ? 15 : 13;

    ctx.save();
    ctx.strokeStyle = isFiring ? '#ef4444' : '#ffffff';
    ctx.lineWidth = 2.2;

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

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

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawParticles(ctx, game) {
    game.particles.forEach((pt) => {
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

  drawFloatingTexts(ctx, game) {
    game.floatingTexts.forEach((ft) => {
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

  drawHUD(ctx, game) {
    const p = game.player;
    const lvl = CONFIG.LEVELS[game.levelIndex] || CONFIG.LEVELS[0];

    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, 34);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`1UP: ${String(game.score).padStart(6, '0')}`, 14, 21);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.fillText(lvl.name, CONFIG.CANVAS_WIDTH / 2, 21);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`HI: ${String(game.highScore).padStart(6, '0')}`, CONFIG.CANVAS_WIDTH - 14, 21);

    const hudY = CONFIG.CANVAS_HEIGHT - 32;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(0, hudY, CONFIG.CANVAS_WIDTH, 32);

    ctx.textAlign = 'left';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`生命: ${'♥'.repeat(Math.max(0, p.lives))}`, 14, hudY + 21);

    ctx.fillStyle = '#facc15';
    ctx.fillText(`手雷: ${p.grenades}`, 120, hudY + 21);

    const wInfo = CONFIG.WEAPONS[p.weapon];
    ctx.fillStyle = wInfo.color;
    const timerStr = p.weapon === 'RIFLE' ? '' : ` (${Math.ceil(p.weaponTimer)}s)`;
    ctx.fillText(`武器: ${wInfo.name}${timerStr}`, 205, hudY + 21);

    const barW = 300;
    const barH = 14;
    const barX = CONFIG.CANVAS_WIDTH - barW - 18;
    const remainRatio = Math.max(0, 1 - game.stageProgress / game.stageTarget);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('ENEMY', barX - 48, hudY + 20);

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.fillRect(barX, hudY + 9, barW, barH);
    ctx.strokeRect(barX, hudY + 9, barW, barH);

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(barX + 2, hudY + 11, (barW - 4) * remainRatio, barH - 4);
  }

  drawOverlayScreens(ctx, game) {
    if (game.state === 'PLAYING') return;

    ctx.save();
    if (game.state === 'STAGE_CLEAR') {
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

    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

    ctx.textAlign = 'center';

    if (game.state === 'TITLE') {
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
    } else if (game.state === 'VICTORY') {
      ctx.fillStyle = '#4ade80';
      ctx.font = '900 40px sans-serif';
      ctx.fillText('MISSION COMPLETE!', CONFIG.CANVAS_WIDTH / 2, 215);

      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 22px monospace';
      ctx.fillText(`FINAL SCORE: ${game.score}`, CONFIG.CANVAS_WIDTH / 2, 270);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('按 [射击 / J / 空格] 再次挑战', CONFIG.CANVAS_WIDTH / 2, 345);
    } else if (game.state === 'GAMEOVER') {
      ctx.fillStyle = '#ef4444';
      ctx.font = '900 42px sans-serif';
      ctx.fillText('GAME OVER', CONFIG.CANVAS_WIDTH / 2, 220);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(`SCORE: ${game.score}`, CONFIG.CANVAS_WIDTH / 2, 270);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('按 [射击 / J / 空格] 投币续关', CONFIG.CANVAS_WIDTH / 2, 345);
    } else if (game.state === 'PAUSED') {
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