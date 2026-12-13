/**
 * 动态星空背景粒子系统
 */
export class StarfieldBackground {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.stars = [];
      this.shootingStars = [];
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }
  
    resize() {
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
      const count = Math.min(220, Math.floor((this.canvas.width * this.canvas.height) / 6500));
      this.stars = Array.from({ length: count }, () => ({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height,
        r: Math.random() * 1.7 + 0.3,
        alpha: Math.random(),
        speed: (Math.random() * 0.015 + 0.004) * (Math.random() < 0.5 ? 1 : -1),
        hue: Math.random() < 0.7 ? 200 : (Math.random() < 0.5 ? 275 : 48)
      }));
    }
  
    spawnShootingStar() {
      if (Math.random() < 0.008 && this.shootingStars.length < 2) {
        this.shootingStars.push({
          x: Math.random() * this.canvas.width * 0.8,
          y: Math.random() * this.canvas.height * 0.35,
          vx: 8 + Math.random() * 6,
          vy: 4 + Math.random() * 3,
          len: 70 + Math.random() * 60,
          alpha: 1
        });
      }
    }
  
    render() {
      const { ctx, canvas } = this;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
  
      // 闪烁恒星
      for (const s of this.stars) {
        s.alpha += s.speed;
        if (s.alpha >= 1) { s.alpha = 1; s.speed *= -1; }
        if (s.alpha <= 0.15) { s.alpha = 0.15; s.speed *= -1; }
  
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${s.hue}, 90%, 85%, ${s.alpha})`;
        ctx.fill();
      }
  
      // 偶发流星
      this.spawnShootingStar();
      for (let i = this.shootingStars.length - 1; i >= 0; i--) {
        const st = this.shootingStars[i];
        st.x += st.vx;
        st.y += st.vy;
        st.alpha -= 0.02;
  
        if (st.alpha <= 0) {
          this.shootingStars.splice(i, 1);
          continue;
        }
  
        const grad = ctx.createLinearGradient(st.x, st.y, st.x - st.len, st.y - st.len * 0.5);
        grad.addColorStop(0, `rgba(186, 230, 253, ${st.alpha})`);
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(st.x - st.len, st.y - st.len * 0.5);
        ctx.stroke();
      }
  
      requestAnimationFrame(() => this.render());
    }
  }
  
  /**
   * 闪电连线特效与粒子爆裂渲染器 (FX Canvas)
   */
  export class LightningFXRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.bolts = [];
      this.particles = [];
      this.animating = false;
    }
  
    // 触发一条沿着路径折点的闪电特效 + 两端粒子爆炸
    triggerLightning(pixelPoints) {
      if (!pixelPoints || pixelPoints.length < 2) return;
  
      this.bolts.push({
        points: pixelPoints,
        createdAt: performance.now(),
        duration: 420 // 持续 420ms
      });
  
      // 在起点和终点生成能量粒子爆裂
      const endpoints = [pixelPoints[0], pixelPoints[pixelPoints.length - 1]];
      endpoints.forEach(pt => {
        for (let i = 0; i < 18; i++) {
          const angle = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.4;
          const speed = 1.5 + Math.random() * 4.2;
          this.particles.push({
            x: pt.x,
            y: pt.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 1.8 + Math.random() * 2.5,
            alpha: 1,
            color: Math.random() < 0.55 ? '#00f3ff' : '#d946ef'
          });
        }
      });
  
      if (!this.animating) {
        this.animating = true;
        requestAnimationFrame((t) => this.loop(t));
      }
    }
  
    // 生成两点之间锯齿分形电弧坐标
    buildJaggedSegment(p1, p2, displace, detail = 4) {
      if (detail <= 0) return [p1, p2];
      const midX = (p1.x + p2.x) / 2 + (Math.random() - 0.5) * displace;
      const midY = (p1.y + p2.y) / 2 + (Math.random() - 0.5) * displace;
      const mid = { x: midX, y: midY };
      const left = this.buildJaggedSegment(p1, mid, displace * 0.55, detail - 1);
      const right = this.buildJaggedSegment(mid, p2, displace * 0.55, detail - 1);
      return [...left.slice(0, -1), ...right];
    }
  
    drawBoltPath(points, alpha) {
      const { ctx } = this;
      // 构建完整折线锯齿路径
      let fullJagged = [];
      for (let i = 0; i < points.length - 1; i++) {
        const seg = this.buildJaggedSegment(points[i], points[i + 1], 18, 4);
        fullJagged = fullJagged.concat(i === 0 ? seg : seg.slice(1));
      }
  
      if (fullJagged.length < 2) return;
  
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
  
      // 第1层：宽幅青紫色外发光电晕
      ctx.beginPath();
      ctx.moveTo(fullJagged[0].x, fullJagged[0].y);
      for (let i = 1; i < fullJagged.length; i++) {
        ctx.lineTo(fullJagged[i].x, fullJagged[i].y);
      }
      ctx.strokeStyle = `rgba(184, 41, 255, ${alpha * 0.65})`;
      ctx.lineWidth = 10;
      ctx.shadowColor = '#00f3ff';
      ctx.shadowBlur = 20;
      ctx.stroke();
  
      // 第2层：霓虹青色中层电弧
      ctx.strokeStyle = `rgba(0, 243, 255, ${alpha * 0.9})`;
      ctx.lineWidth = 4.5;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 12;
      ctx.stroke();
  
      // 第3层：高亮纯白核心闪电
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.lineWidth = 1.8;
      ctx.shadowBlur = 6;
      ctx.stroke();
  
      // 附加一条随机细小游离电弧分支
      if (Math.random() < 0.75 && fullJagged.length > 4) {
        const branchStartIdx = Math.floor(Math.random() * (fullJagged.length - 2));
        const startPt = fullJagged[branchStartIdx];
        const endPt = {
          x: startPt.x + (Math.random() - 0.5) * 46,
          y: startPt.y + (Math.random() - 0.5) * 46
        };
        const branchPts = this.buildJaggedSegment(startPt, endPt, 12, 3);
        ctx.beginPath();
        ctx.moveTo(branchPts[0].x, branchPts[0].y);
        branchPts.forEach(p => ctx.lineTo(p.x, p.y));
        ctx.strokeStyle = `rgba(125, 211, 252, ${alpha * 0.75})`;
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
  
      // 转折点与端点能量节点光球
      [points[0], points[points.length - 1]].forEach(ep => {
        ctx.beginPath();
        ctx.arc(ep.x, ep.y, 6 * alpha + 2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.shadowColor = '#00f3ff';
        ctx.shadowBlur = 16;
        ctx.fill();
      });
  
      ctx.restore();
    }
  
    loop(now) {
      const { ctx, canvas } = this;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
  
      // 渲染闪电
      for (let i = this.bolts.length - 1; i >= 0; i--) {
        const b = this.bolts[i];
        const elapsed = now - b.createdAt;
        if (elapsed >= b.duration) {
          this.bolts.splice(i, 1);
          continue;
        }
        const progress = elapsed / b.duration;
        const alpha = 1 - Math.pow(progress, 1.6);
        this.drawBoltPath(b.points, alpha);
      }
  
      // 渲染消散粒子
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.alpha -= 0.032;
  
        if (p.alpha <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
  
        ctx.save();
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.restore();
      }
  
      if (this.bolts.length > 0 || this.particles.length > 0) {
        requestAnimationFrame((t) => this.loop(t));
      } else {
        this.animating = false;
      }
    }
  }