export class Renderer {
  constructor(frame, canvas) {
    this.frame = frame;
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 400;
    this.height = 711;
    this.dpr = 1;
    this.resize();
  }

  resize() {
    const rect = this.frame.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = rect.width || 400;
    this.height = rect.height || 711;
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  getEnemyScreenPos(enemy, time) {
    const cx = this.width * 0.5 + enemy.slotX * (this.width * 0.3);
    const cy = this.height * enemy.slotY;
    const bob =
      enemy.phase === 'DEAD'
        ? 0
        : Math.sin(time * 4.5 + enemy.hopPhase) * (enemy.type === 'slime' || enemy.type === 'metal_slime' ? 8 : 4);;
    return {
      x: cx + enemy.hitOffsetX,
      y: cy + bob + enemy.hitOffsetY,
    };
  }

  drawCloud(x, y, s) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.arc(20, -6, 24, 0, Math.PI * 2);
    ctx.arc(42, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawBackground(time) {
    const { ctx, width: W, height: H } = this;

    // Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.58);
    skyGrad.addColorStop(0, '#2d8eff');
    skyGrad.addColorStop(0.55, '#6ec5ff');
    skyGrad.addColorStop(1, '#d9f2ff');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    // Fluffy clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    const drift = (time * 8) % (W + 160);
    this.drawCloud(drift - 80, H * 0.14, 1.0);
    this.drawCloud(((drift + W * 0.55) % (W + 160)) - 80, H * 0.22, 0.75);

    // Distant Mountains
    ctx.fillStyle = '#5c9ec9';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.46);
    ctx.lineTo(W * 0.18, H * 0.34);
    ctx.lineTo(W * 0.36, H * 0.44);
    ctx.lineTo(W * 0.56, H * 0.32);
    ctx.lineTo(W * 0.78, H * 0.42);
    ctx.lineTo(W, H * 0.35);
    ctx.lineTo(W, H * 0.52);
    ctx.lineTo(0, H * 0.52);
    ctx.closePath();
    ctx.fill();

    // Tower of Mirrors (distant silhouette)
    const tx = W * 0.5;
    const ty = H * 0.46;
    ctx.fillStyle = '#eef4ff';
    ctx.fillRect(tx - 24, ty - 118, 48, 118);
    ctx.fillStyle = '#b9d1ee';
    ctx.fillRect(tx + 4, ty - 118, 20, 118);
    ctx.fillStyle = '#3b6cb8';
    ctx.beginPath();
    ctx.moveTo(tx, ty - 154);
    ctx.lineTo(tx - 32, ty - 116);
    ctx.lineTo(tx + 32, ty - 116);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#99f0ff';
    ctx.beginPath();
    ctx.arc(tx, ty - 86, 9, 0, Math.PI * 2);
    ctx.fill();

    // Rolling green hills
    ctx.fillStyle = '#4fb859';
    ctx.beginPath();
    ctx.ellipse(W * 0.2, H * 0.52, W * 0.45, H * 0.1, 0, 0, Math.PI * 2);
    ctx.ellipse(W * 0.82, H * 0.53, W * 0.45, H * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Perspective Stone Bridge Floor
    const floorY = H * 0.47;
    const bridgeGrad = ctx.createLinearGradient(0, floorY, 0, H);
    bridgeGrad.addColorStop(0, '#c7b89d');
    bridgeGrad.addColorStop(1, '#8c7a5f');
    ctx.fillStyle = bridgeGrad;
    ctx.beginPath();
    ctx.moveTo(W * 0.28, floorY);
    ctx.lineTo(W * 0.72, floorY);
    ctx.lineTo(W * 1.18, H);
    ctx.lineTo(-W * 0.18, H);
    ctx.closePath();
    ctx.fill();

    // Stone tile perspective lines
    ctx.strokeStyle = 'rgba(72, 58, 38, 0.35)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 6; i++) {
      const t = (i / 6) * (i / 6);
      const y = floorY + (H - floorY) * t;
      const halfW = W * (0.22 + 0.48 * t);
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - halfW, y);
      ctx.lineTo(W * 0.5 + halfW, y);
      ctx.stroke();
    }

    [-0.35, 0, 0.35].forEach((offset) => {
      ctx.beginPath();
      ctx.moveTo(W * 0.5 + offset * W * 0.24, floorY);
      ctx.lineTo(W * 0.5 + offset * W * 0.9, H);
      ctx.stroke();
    });

    // Bridge railings
    ctx.strokeStyle = '#e8dcc4';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(W * 0.28, floorY);
    ctx.lineTo(-W * 0.08, H);
    ctx.moveTo(W * 0.72, floorY);
    ctx.lineTo(W * 1.08, H);
    ctx.stroke();
  }

  drawSlimeVector() {
    const { ctx } = this;
    const grad = ctx.createRadialGradient(-12, -10, 6, 0, 6, 44);
    grad.addColorStop(0, '#8fe0ff');
    grad.addColorStop(0.55, '#1e88e5');
    grad.addColorStop(1, '#0d47a1');

    ctx.fillStyle = grad;
    ctx.strokeStyle = '#092c63';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.bezierCurveTo(10, -24, 42, -12, 42, 14);
    ctx.bezierCurveTo(42, 34, 24, 38, 0, 38);
    ctx.bezierCurveTo(-24, 38, -42, 34, -42, 14);
    ctx.bezierCurveTo(-42, -12, -10, -24, 0, -42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(-14, -8, 7, 11, -0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-13, 6, 7.5, 0, Math.PI * 2);
    ctx.arc(13, 6, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(-13, 6, 3.8, 0, Math.PI * 2);
    ctx.arc(13, 6, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#d32f2f';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 12, 16, 0.25, Math.PI - 0.25);
    ctx.stroke();
  }

  drawMetalSlimeVector() {
    const { ctx } = this;
    const grad = ctx.createRadialGradient(-12, -10, 6, 0, 6, 44);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, '#b0bec5');
    grad.addColorStop(1, '#455a64');

    ctx.fillStyle = grad;
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.bezierCurveTo(10, -24, 42, -12, 42, 14);
    ctx.bezierCurveTo(42, 34, 24, 38, 0, 38);
    ctx.bezierCurveTo(-24, 38, -42, 34, -42, 14);
    ctx.bezierCurveTo(-42, -12, -10, -24, 0, -42);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd54f';
    ctx.beginPath();
    ctx.moveTo(-10, -34);
    ctx.lineTo(-14, -48);
    ctx.lineTo(0, -40);
    ctx.lineTo(14, -48);
    ctx.lineTo(10, -34);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-13, 6, 7, 0, Math.PI * 2);
    ctx.arc(13, 6, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(-13, 6, 3.5, 0, Math.PI * 2);
    ctx.arc(13, 6, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSkeletonVector(e) {
    const { ctx } = this;
    ctx.fillStyle = '#f2ede1';
    ctx.strokeStyle = '#3b332b';
    ctx.lineWidth = 3;
    ctx.fillRect(-18, -6, 36, 48);
    ctx.strokeRect(-18, -6, 36, 48);

    ctx.strokeStyle = '#8a7f70';
    ctx.lineWidth = 3;
    for (let r = 0; r < 3; r++) {
      ctx.beginPath();
      ctx.moveTo(-14, 6 + r * 11);
      ctx.lineTo(14, 6 + r * 11);
      ctx.stroke();
    }

    ctx.fillStyle = '#f7f3e8';
    ctx.strokeStyle = '#3b332b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -32, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#241e1a';
    ctx.beginPath();
    ctx.arc(-10, -32, 6.5, 0, Math.PI * 2);
    ctx.arc(10, -32, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff4d4d';
    ctx.beginPath();
    ctx.arc(-10, -32, 2.5, 0, Math.PI * 2);
    ctx.arc(10, -32, 2.5, 0, Math.PI * 2);
    ctx.fill();

    const swordX = e.shieldSide === 'LEFT' ? 42 : -42;
    ctx.save();
    ctx.translate(swordX, -4);
    ctx.rotate(e.shieldSide === 'LEFT' ? 0.35 : -0.35);
    ctx.fillStyle = '#cfd8dc';
    ctx.fillRect(-5, -52, 10, 56);
    ctx.fillStyle = '#d4af37';
    ctx.fillRect(-14, 0, 28, 7);
    ctx.restore();

    const sx = e.shieldSide === 'LEFT' ? -44 : 44;
    ctx.save();
    ctx.translate(sx, 2);
    ctx.fillStyle = '#795548';
    ctx.strokeStyle = '#cfd8dc';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(-24, -44, 48, 86, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe082';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('盾', 0, 4);
    ctx.restore();

    ctx.fillStyle = '#ffe97d';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const hint = e.shieldSide === 'LEFT' ? '← 从右/上方斩击' : '从左/上方斩击 →';
    ctx.fillText(hint, 0, 68);
  }

  drawBossVector(e) {
    const { ctx } = this;
    ctx.fillStyle = '#6a1b9a';
    ctx.beginPath();
    ctx.moveTo(-42, -20);
    ctx.lineTo(42, -20);
    ctx.lineTo(62, 62);
    ctx.lineTo(-62, 62);
    ctx.closePath();
    ctx.fill();

    const armorGrad = ctx.createLinearGradient(-34, -40, 34, 40);
    armorGrad.addColorStop(0, '#cfd8dc');
    armorGrad.addColorStop(0.5, '#78909c');
    armorGrad.addColorStop(1, '#37474f');
    ctx.fillStyle = armorGrad;
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-36, -24, 72, 74, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = e.phase === 'FIREBALL_CAST' ? '#ff9100' : '#40c4ff';
    ctx.beginPath();
    ctx.arc(0, 10, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#eceff1';
    ctx.beginPath();
    ctx.arc(0, -46, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#263238';
    ctx.stroke();

    ctx.fillStyle = '#ffd54f';
    ctx.beginPath();
    ctx.moveTo(-26, -62);
    ctx.lineTo(-40, -88);
    ctx.lineTo(-10, -70);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(26, -62);
    ctx.lineTo(40, -88);
    ctx.lineTo(10, -70);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#111';
    ctx.fillRect(-20, -52, 40, 12);
    ctx.fillStyle = e.phase === 'STUNNED' ? '#ffe047' : '#ff1744';
    ctx.fillRect(-14, -49, 10, 6);
    ctx.fillRect(4, -49, 10, 6);
  }

  drawEnemy(e, time) {
    if (e.phase === 'DEAD' && e.deathTimer <= 0) return;
    const { ctx } = this;
    const pos = this.getEnemyScreenPos(e, time);
    const alpha = e.phase === 'DEAD' ? e.deathTimer / 0.5 : 1;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pos.x, pos.y);

    if (e.phase === 'TELEGRAPH') {
      const pulse = 1 + Math.sin(time * 36) * 0.05;
      ctx.scale(pulse, pulse);
    } else if (e.phase === 'DEAD') {
      const s = 1 + (1 - alpha) * 0.3;
      ctx.scale(s, s);
    }

    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, e.radius * 0.85, e.radius * 0.78, e.radius * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    if (e.type === 'slime') {
      this.drawSlimeVector(e);
    } else if (e.type === 'metal_slime') {
      this.drawMetalSlimeVector(e);
    } else if (e.type === 'skeleton') {
      this.drawSkeletonVector(e);
    } else if (e.type === 'boss') {
      this.drawBossVector(e);
    }

    if (e.flash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.85, e.flash * 7)})`;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (e.phase === 'TELEGRAPH') {
      const pct = Math.max(0, e.timer / e.telegraphDuration);
      const ringR = e.radius * (0.9 + pct * 1.15);
      ctx.save();
      ctx.strokeStyle = pct < 0.32 ? '#ffe047' : '#ff3b30';
      ctx.lineWidth = pct < 0.32 ? 6 : 4;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, ringR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ff2a2a';
      ctx.font = '900 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', pos.x, pos.y - e.radius - 16);
      ctx.restore();
    } else if (e.phase === 'STUNNED') {
      ctx.save();
      ctx.fillStyle = '#ffe047';
      ctx.font = '800 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ 晕眩暴击 ★', pos.x, pos.y - e.radius - 18);
      ctx.restore();
    }

    if (e.phase !== 'DEAD') {
      const bw = e.type === 'boss' ? 140 : e.type === 'skeleton' ? 104 : 68;
      const bh = e.type === 'boss' ? 10 : 7;
      const bx = pos.x - bw * 0.5;
      const by = pos.y - e.radius - 14;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx, by, bw * (e.displayHp / e.maxHp), bh);
      ctx.fillStyle =
      e.type === 'boss' ? '#ff4d6d' : e.type === 'metal_slime' ? '#64ffda' : '#ff9f1c';
      ctx.fillRect(bx, by, bw * (e.hp / e.maxHp), bh);
    }
  }

  drawFireball(fb) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(fb.x, fb.y);
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, fb.radius);
    if (fb.reflected) {
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.5, '#7deeff');
      grad.addColorStop(1, 'rgba(0, 140, 255, 0)');
    } else {
      grad.addColorStop(0, '#fff7ad');
      grad.addColorStop(0.45, '#ff8f00');
      grad.addColorStop(1, 'rgba(255, 40, 0, 0)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, fb.radius * 1.25, 0, Math.PI * 2);
    ctx.fill();

    if (!fb.reflected && fb.z > 0.25) {
      ctx.fillStyle = '#fff';
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('划屏反弹!', 0, -fb.radius - 6);
    }
    ctx.restore();
  }

  drawFirstPersonShield(anim) {
    if (anim <= 0.02) return;
    const { ctx, width: W, height: H } = this;
    const y = H * (1.06 - anim * 0.34);
    const x = W * 0.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(0.85 + anim * 0.2, 0.85 + anim * 0.2);

    ctx.fillStyle = '#1e5ec9';
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, -68);
    ctx.lineTo(54, -46);
    ctx.lineTo(48, 22);
    ctx.quadraticCurveTo(0, 74, 0, 74);
    ctx.quadraticCurveTo(0, 74, -48, 22);
    ctx.lineTo(-54, -46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(0, -6, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawSlashTrail(trail, hasFlameSword = false) {
    if (trail.length < 2) return;
    const { ctx } = this;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < trail.length; i++) {
      const p0 = trail[i - 1];
      const p1 = trail[i];
      const life = Math.max(0, 1 - p1.age / 0.22);
      ctx.strokeStyle = hasFlameSword
        ? `rgba(255, 130, 35, ${life * 0.92})`
        : `rgba(180, 240, 255, ${life * 0.9})`;
      ctx.lineWidth = (i / trail.length) * 14 * life;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();

      ctx.strokeStyle = hasFlameSword
        ? `rgba(255, 240, 150, ${life})`
        : `rgba(255, 255, 255, ${life})`;
      ctx.lineWidth = (i / trail.length) * 6 * life;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawHUD(state) {
    const { ctx, width: W, height: H } = this;
    ctx.save();
    ctx.fillStyle = 'rgba(15, 24, 42, 0.65)';
    ctx.beginPath();
    ctx.roundRect(12, 12, W - 24, 52, 12);
    ctx.fill();

    ctx.fillStyle = '#ffe97d';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`HP ${Math.ceil(state.playerHp)}/${state.playerMaxHp}`, 24, 30);

    const hpW = W * 0.44;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(24, 37, hpW, 13);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(24, 37, hpW * (state.playerDisplayHp / state.playerMaxHp), 13);
    ctx.fillStyle = state.playerHp > 30 ? '#3ee06e' : '#ff4d4d';
    ctx.fillRect(24, 37, hpW * (state.playerHp / state.playerMaxHp), 13);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText(`WAVE ${state.wave}/${state.maxWaves}`, W - 24, 34);

    const statusParts = [];
    if (state.hasFlameSword) statusParts.push('🔥 炎之剑');
    if (state.combo > 1) statusParts.push(`${state.combo} 连击!`);
    if (statusParts.length > 0) {
      ctx.fillStyle = '#ffe14d';
      ctx.font = '800 12px system-ui, sans-serif';
      ctx.fillText(statusParts.join(' · '), W - 24, 53);
    }
    ctx.restore();

    if (state.bannerTimer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.bannerTimer * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(0, H * 0.24 - 24, W, 48);
      ctx.fillStyle = '#ffe97d';
      ctx.font = '900 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.bannerText, W * 0.5, H * 0.24 + 8);
      ctx.restore();
    }
  }

  render(state) {
    const { ctx, width: W, height: H } = this;
    ctx.save();

    if (state.shakeTime > 0) {
      const sx = (Math.random() - 0.5) * state.shakeIntensity * 2;
      const sy = (Math.random() - 0.5) * state.shakeIntensity * 2;
      ctx.translate(sx, sy);
    }

    this.drawBackground(state.time);

    for (const e of state.enemies) {
      this.drawEnemy(e, state.time);
    }

    for (const fb of state.fireballs) {
      this.drawFireball(fb);
    }

    this.drawFirstPersonShield(state.shieldRaiseAnim);

    if (state.swordGhost && state.swordGhost.type === 'thrust') {
      const p = 1 - state.swordGhost.life / state.swordGhost.maxLife;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 255, 255, ${1 - p})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(state.swordGhost.x, state.swordGhost.y, 14 + p * 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    this.drawSlashTrail(state.slashTrail, state.hasFlameSword);

    if (state.specialAnimTimer > 0) {
      const p = 1 - state.specialAnimTimer / 0.75;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 160, 20, ${1 - p})`;
      ctx.lineWidth = 60 * (1 - p);
      ctx.beginPath();
      ctx.moveTo(0, H * 0.78);
      ctx.lineTo(W, H * 0.22);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 250, 180, ${1 - p})`;
      ctx.lineWidth = 22 * (1 - p);
      ctx.beginPath();
      ctx.moveTo(0, H * 0.78);
      ctx.lineTo(W, H * 0.22);
      ctx.stroke();
      ctx.restore();
    }

    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const ft of state.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.translate(ft.x, ft.y);
      ctx.scale(ft.scale, ft.scale);
      ctx.font = `900 ${ft.size}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }

    if (state.flashAlpha > 0) {
      ctx.fillStyle = state.flashColor;
      ctx.globalAlpha = state.flashAlpha;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    if (state.mode === 'PLAYING' || state.mode === 'WAVE_CLEAR') {
      this.drawHUD(state);
    }
  }
}