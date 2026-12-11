import { CONFIG } from './config.js';

// 背景闪烁星星数据（位置、半径、闪烁相位/频率与配色）
const stars = Array.from({ length: 58 }, () => ({
  x: Math.random() * CONFIG.LOGIC_WIDTH,
  y: Math.random() * CONFIG.LOGIC_HEIGHT,
  r: 1 + Math.random() * 2.4,
  phase: Math.random() * Math.PI * 2,
  speed: 1.5 + Math.random() * 2.5,
  color: ['#ffffff', '#ffeaa7', '#ff9ff3', '#70a1ff'][Math.floor(Math.random() * 4)],
}));

// 背景装饰小行星（含可选行星环）
const planetoids = [
  { x: 92, y: 185, r: 24, color: '#ff9eb5', ring: '#ffeaa7' },
  { x: 515, y: 310, r: 18, color: '#70a1ff', ring: null },
  { x: 120, y: 540, r: 15, color: '#7bed9f', ring: '#ffffff' },
];

/**
 * 构建圆角矩形路径
 */
function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * 绘制四角星高光/粒子
 */
function drawFourPointStar(ctx, cx, cy, size, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.quadraticCurveTo(cx, cy, cx + size, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + size);
  ctx.quadraticCurveTo(cx, cy, cx - size, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - size);
  ctx.fill();
  ctx.restore();
}

/**
 * 绘制爱心图形（用于生命值、尾焰、子弹与粒子）
 */
function drawHeart(ctx, cx, cy, size, color, stroke = true) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(-size * 0.9, -size * 0.45, -size * 0.45, -size * 1.1, 0, -size * 0.45);
  ctx.bezierCurveTo(size * 0.45, -size * 1.1, size * 0.9, -size * 0.45, 0, size * 0.35);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = CONFIG.OUTLINE_COLOR;
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * 绘制带立体投影与按压位移效果的 UI 按钮
 */
function drawButton(ctx, rect, { text, bg = '#ff85a2', fg = '#2c223e', fontSize = 16, active = false, pressed = false }) {
  const offsetY = pressed ? 3 : (active ? -2 : 0);
  const shadowOffset = pressed ? 2 : 5;

  ctx.save();
  // 底部阴影层
  roundRectPath(ctx, rect.x, rect.y + offsetY + shadowOffset - 3, rect.w, rect.h, rect.r || 16);
  ctx.fillStyle = '#151029';
  ctx.fill();

  // 按钮主体与描边
  roundRectPath(ctx, rect.x, rect.y + offsetY, rect.w, rect.h, rect.r || 16);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = CONFIG.OUTLINE_COLOR;
  ctx.stroke();

  // 按钮居中文字
  ctx.font = `900 ${fontSize}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, rect.x + rect.w / 2, rect.y + offsetY + rect.h / 2 + 1);
  ctx.restore();
}

/**
 * 纯 Canvas 渲染器：负责背景星空、实体造型、特效、HUD 与弹窗界面绘制
 */
export const Renderer = {
  /**
   * 绘制渐变夜空、星云光晕、闪烁星星、漂浮小行星及底部操作区分割线
   */
  drawBackground(ctx, time) {
    const W = CONFIG.LOGIC_WIDTH;
    const H = CONFIG.LOGIC_HEIGHT;
    const PF_H = CONFIG.PLAYFIELD_HEIGHT;

    // 垂直深空渐变底色
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#16122e');
    bgGrad.addColorStop(0.55, '#211b45');
    bgGrad.addColorStop(1, '#2b1e4a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // 柔和星云光晕
    const nebulae = [
      { x: W * 0.22, y: H * 0.28, r: 190, c: 'rgba(255, 133, 162, 0.11)' },
      { x: W * 0.80, y: H * 0.45, r: 210, c: 'rgba(112, 161, 255, 0.10)' },
      { x: W * 0.45, y: H * 0.78, r: 220, c: 'rgba(123, 237, 159, 0.08)' },
    ];
    nebulae.forEach((n) => {
      const g = ctx.createRadialGradient(n.x, n.y, 10, n.x, n.y, n.r);
      g.addColorStop(0, n.c);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    });

    // 闪烁星群
    stars.forEach((s) => {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(time * s.speed + s.phase));
      ctx.globalAlpha = alpha;
      if (s.r > 2.5) {
        drawFourPointStar(ctx, s.x, s.y, s.r * 2.2, s.color);
      } else {
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;

    // 上下轻缓浮动的小行星
    planetoids.forEach((p, i) => {
      const py = p.y + Math.sin(time * 0.8 + i) * 8;
      ctx.save();
      ctx.translate(p.x, py);
      ctx.globalAlpha = 0.32;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();
      if (p.ring) {
        ctx.strokeStyle = p.ring;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r * 1.65, p.r * 0.45, -0.35, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    });

    // 底部虚拟按键操作区底板与战斗底线虚线
    ctx.fillStyle = 'rgba(15, 11, 34, 0.72)';
    ctx.fillRect(0, PF_H - 24, W, H - (PF_H - 24));

    ctx.strokeStyle = 'rgba(255, 158, 181, 0.45)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(24, PF_H - 24);
    ctx.lineTo(W - 24, PF_H - 24);
    ctx.stroke();
    ctx.setLineDash([]);
  },

  /**
   * 绘制玩家飞船（受击无敌期间按频率闪烁提示）
   */
  drawPlayer(ctx, player, time) {
    if (player.invulnTimer > 0 && Math.floor(player.invulnTimer * 16) % 2 === 0) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      this._renderPlayerShip(ctx, player, time);
      ctx.restore();
      return;
    }
    this._renderPlayerShip(ctx, player, time);
  },

  /**
   * 绘制猫咪座驾细节：爱心尾焰、座舱穹顶、猫咪驾驶员、船身与护盾圈
   */
  _renderPlayerShip(ctx, player, time) {
    const tilt = (player.vx / CONFIG.PLAYER.SPEED) * 0.14;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(tilt);

    // 跳动爱心尾焰
    const flameScale = 0.85 + Math.sin(time * 24) * 0.22;
    ctx.save();
    ctx.translate(0, 18);
    ctx.scale(flameScale, flameScale);
    drawHeart(ctx, 0, 12, 13, '#ff6b81', false);
    drawHeart(ctx, 0, 8, 8, '#ffeaa7', false);
    ctx.restore();

    // 透明座舱罩
    ctx.beginPath();
    ctx.arc(0, -4, 19, Math.PI, 0, false);
    ctx.fillStyle = 'rgba(180, 236, 255, 0.45)';
    ctx.fill();
    ctx.lineWidth = CONFIG.OUTLINE_WIDTH;
    ctx.strokeStyle = CONFIG.OUTLINE_COLOR;
    ctx.stroke();

    // 猫咪头部、耳朵、五官与腮红
    ctx.fillStyle = '#fffdf9';
    ctx.beginPath();
    ctx.arc(0, -3, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = CONFIG.OUTLINE_COLOR;
    ctx.stroke();

    [[-8, -12, -11, -20, -2, -14], [8, -12, 11, -20, 2, -14]].forEach((pts) => {
      ctx.beginPath();
      ctx.moveTo(pts[0], pts[1]);
      ctx.lineTo(pts[2], pts[3]);
      ctx.lineTo(pts[4], pts[5]);
      ctx.closePath();
      ctx.fillStyle = '#ff9eb5';
      ctx.fill();
      ctx.stroke();
    });

    ctx.fillStyle = CONFIG.OUTLINE_COLOR;
    ctx.beginPath();
    ctx.arc(-4.2, -3, 1.8, 0, Math.PI * 2);
    ctx.arc(4.2, -3, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ff85a2';
    ctx.beginPath();
    ctx.ellipse(-6.8, -0.8, 2.4, 1.4, 0, 0, Math.PI * 2);
    ctx.ellipse(6.8, -0.8, 2.4, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 座舱高光弧线
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -4, 14.5, Math.PI * 1.18, Math.PI * 1.48);
    ctx.stroke();

    // 飞船主体与流光彩灯
    roundRectPath(ctx, -27, -2, 54, 16, 9);
    ctx.fillStyle = '#fff5f7';
    ctx.fill();
    ctx.lineWidth = CONFIG.OUTLINE_WIDTH;
    ctx.strokeStyle = CONFIG.OUTLINE_COLOR;
    ctx.stroke();

    roundRectPath(ctx, -21, 8, 42, 9, 5);
    ctx.fillStyle = '#ff85a2';
    ctx.fill();
    ctx.stroke();

    const lampColors = ['#ffeaa7', '#7bed9f', '#70a1ff', '#ffeaa7'];
    [-16, -5.5, 5.5, 16].forEach((lx, idx) => {
      ctx.beginPath();
      ctx.arc(lx, 5.5, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = lampColors[(idx + Math.floor(time * 5)) % lampColors.length];
      ctx.fill();
    });

    // 一次性护盾外环
    if (player.hasShield) {
      ctx.beginPath();
      ctx.arc(0, 0, 34 + Math.sin(time * 8) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(123, 237, 159, 0.85)';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  },

  /**
   * 按怪物类型（水母 / 螃蟹 / 团子）及动画帧绘制外星敌人
   */
  drawInvader(ctx, inv) {
    const style = CONFIG.INVADERS.TYPES[inv.typeIndex ?? inv.row];
    const frame = inv.animFrame;
    const s = inv.scale || 1;
    ctx.save();
    ctx.translate(inv.x, inv.y);
    ctx.scale(s, s);
    ctx.rotate(frame === 0 ? -0.06 : 0.06);

    ctx.lineWidth = CONFIG.OUTLINE_WIDTH;
    ctx.strokeStyle = CONFIG.OUTLINE_COLOR;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (style.name === 'jelly') {
      // 水母触须摆动
      const wave = frame === 0 ? -3 : 3;
      [-10, -3.5, 3.5, 10].forEach((tx, idx) => {
        const dir = idx % 2 === 0 ? wave : -wave;
        ctx.beginPath();
        ctx.moveTo(tx, 6);
        ctx.quadraticCurveTo(tx + dir, 12, tx - dir * 0.5, 16);
        ctx.strokeStyle = style.tentacle;
        ctx.lineWidth = 4.5;
        ctx.stroke();
        ctx.strokeStyle = CONFIG.OUTLINE_COLOR;
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      // 水母伞盖
      ctx.beginPath();
      ctx.arc(0, 1, 16, Math.PI, 0, false);
      ctx.quadraticCurveTo(18, 9, 0, 9);
      ctx.quadraticCurveTo(-18, 9, -16, 1);
      ctx.closePath();
      ctx.fillStyle = style.body;
      ctx.fill();
      ctx.lineWidth = CONFIG.OUTLINE_WIDTH;
      ctx.strokeStyle = CONFIG.OUTLINE_COLOR;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(-6, -7, 3, 0, Math.PI * 2);
      ctx.arc(5, -9, 2, 0, Math.PI * 2);
      ctx.fill();

      this._drawCuteFace(ctx, 0, 1, frame === 1);
    } else if (style.name === 'crab') {
      // 螃蟹钳子与步足交替动画
      const clawLift = frame === 0 ? -4 : 3;
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.translate(side * 16, clawLift);
        ctx.beginPath();
        ctx.arc(0, -4, 6, 0, Math.PI * 2);
        ctx.fillStyle = style.claw;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      [-10, -4, 4, 10].forEach((lx, i) => {
        const legY = (i + frame) % 2 === 0 ? 14 : 11;
        ctx.beginPath();
        ctx.moveTo(lx, 8);
        ctx.lineTo(lx + (lx < 0 ? -2 : 2), legY);
        ctx.stroke();
      });

      roundRectPath(ctx, -15, -10, 30, 21, 10);
      ctx.fillStyle = style.body;
      ctx.fill();
      ctx.stroke();

      this._drawCuteFace(ctx, 0, 0, false);
    } else {
      // 团子弹性缩放与头顶呆毛
      ctx.scale(frame === 0 ? 1.04 : 0.96, frame === 0 ? 0.96 : 1.04);
      ctx.beginPath();
      ctx.arc(0, -2, 15, Math.PI, 0, false);
      ctx.lineTo(15, 11);
      ctx.quadraticCurveTo(10, 16, 5, 11);
      ctx.quadraticCurveTo(0, 16, -5, 11);
      ctx.quadraticCurveTo(-10, 16, -15, 11);
      ctx.closePath();
      ctx.fillStyle = style.body;
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -17);
      ctx.quadraticCurveTo(5, -23, 8, -19);
      ctx.stroke();

      this._drawCuteFace(ctx, 0, 1, frame === 1);
    }

    ctx.restore();
  },

  /**
   * 绘制怪物萌系表情（眨眼/圆眼、腮红与小嘴）
   */
  _drawCuteFace(ctx, ox, oy, isWink) {
    ctx.fillStyle = CONFIG.OUTLINE_COLOR;
    if (isWink) {
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(ox - 5.5, oy - 1, 2.6, Math.PI, 0, false);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(ox + 5.5, oy - 1, 2.6, Math.PI, 0, false);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(ox - 5.5, oy - 1.5, 2.4, 0, Math.PI * 2);
      ctx.arc(ox + 5.5, oy - 1.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ox - 6.2, oy - 2.3, 0.9, 0, Math.PI * 2);
      ctx.arc(ox + 4.8, oy - 2.3, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(255, 107, 129, 0.65)';
    ctx.beginPath();
    ctx.ellipse(ox - 8.5, oy + 2, 2.6, 1.5, 0, 0, Math.PI * 2);
    ctx.ellipse(ox + 8.5, oy + 2, 2.6, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = CONFIG.OUTLINE_COLOR;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(ox - 1.6, oy + 2.2, 1.6, 0, Math.PI, false);
    ctx.arc(ox + 1.6, oy + 2.2, 1.6, 0, Math.PI, false);
    ctx.stroke();
  },

  /**
   * 绘制顶部甜甜圈造型 UFO
   */
  drawUfo(ctx, ufo, time) {
    if (!ufo || !ufo.active) return;
    ctx.save();
    ctx.translate(ufo.x, ufo.y + Math.sin(time * 9) * 3);
    ctx.lineWidth = CONFIG.OUTLINE_WIDTH;
    ctx.strokeStyle = CONFIG.OUTLINE_COLOR;

    ctx.beginPath();
    ctx.arc(0, -5, 13, Math.PI, 0, false);
    ctx.fillStyle = 'rgba(255, 243, 176, 0.75)';
    ctx.fill();
    ctx.stroke();

    roundRectPath(ctx, -28, -5, 56, 18, 9);
    ctx.fillStyle = '#f6b93b';
    ctx.fill();
    ctx.stroke();

    roundRectPath(ctx, -26, -5, 52, 10, 6);
    ctx.fillStyle = '#ff6b81';
    ctx.fill();
    ctx.stroke();

    const sprinkles = ['#ffffff', '#7bed9f', '#70a1ff', '#ffeaa7', '#ffffff'];
    [-16, -8, 0, 8, 16].forEach((sx, i) => {
      ctx.fillStyle = sprinkles[i];
      ctx.fillRect(sx - 2, -2, 4, 2.2);
    });

    ctx.restore();
  },

  /**
   * 绘制掩体网格，并对耐久度为 1 的砖块叠加裂纹
   */
  drawBunkers(ctx, bunkers) {
    const bs = CONFIG.BUNKER.BLOCK_SIZE;
    bunkers.forEach((bunker) => {
      for (let r = 0; r < bunker.rows; r++) {
        for (let c = 0; c < bunker.cols; c++) {
          const hp = bunker.grid[r][c];
          if (hp <= 0) continue;
          const bx = bunker.x + c * bs;
          const by = bunker.y + r * bs;

          ctx.fillStyle = r === 0 ? '#ff9eb5' : '#ffeaa7';
          ctx.fillRect(bx, by, bs, bs);

          if (hp === 1) {
            ctx.save();
            ctx.strokeStyle = CONFIG.OUTLINE_COLOR;
            ctx.lineWidth = 1.6;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            if ((r + c) % 2 === 0) {
              ctx.moveTo(bx + bs * 0.2, by + bs * 0.15);
              ctx.lineTo(bx + bs * 0.55, by + bs * 0.48);
              ctx.lineTo(bx + bs * 0.35, by + bs * 0.65);
              ctx.lineTo(bx + bs * 0.8, by + bs * 0.88);
            } else {
              ctx.moveTo(bx + bs * 0.8, by + bs * 0.18);
              ctx.lineTo(bx + bs * 0.45, by + bs * 0.5);
              ctx.lineTo(bx + bs * 0.65, by + bs * 0.68);
              ctx.lineTo(bx + bs * 0.22, by + bs * 0.85);
            }
            ctx.stroke();
            ctx.restore();
          }

          ctx.fillStyle = 'rgba(44, 34, 62, 0.18)';
          if (r === 0 || bunker.grid[r - 1][c] <= 0) ctx.fillRect(bx, by, bs, 1.5);
          if (r === bunker.rows - 1 || bunker.grid[r + 1][c] <= 0) ctx.fillRect(bx, by + bs - 1.5, bs, 1.5);
        }
      }
    });
  },

  /**
   * 绘制玩家爱心子弹与敌方旋转弹丸
   */
  drawBullets(ctx, playerBullets, enemyBullets, time) {
    playerBullets.forEach((b) => {
      ctx.save();
      ctx.translate(b.x, b.y);
      drawHeart(ctx, 0, 2, 7.5, '#ff6b81', true);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-1.8, -1.5, 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    enemyBullets.forEach((b) => {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(time * 10);
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#c56cf0';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = CONFIG.OUTLINE_COLOR;
      ctx.stroke();

      ctx.fillStyle = '#ffeaa7';
      ctx.beginPath();
      ctx.arc(-1.5, -1.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  },

  /**
   * 绘制掉落道具胶囊与图标
   */
  drawPowerups(ctx, powerups, time) {
    powerups.forEach((p) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      const pulse = 1 + Math.sin(time * 10) * 0.08;
      ctx.scale(pulse, pulse);

      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = CONFIG.OUTLINE_COLOR;
      ctx.stroke();

      ctx.font = '15px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.icon, 0, 1);
      ctx.restore();
    });
  },

  /**
   * 绘制爆炸粒子与上飘浮动提示文字
   */
  drawParticlesAndPopups(ctx, particles, popups) {
    particles.forEach((pt) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      if (pt.shape === 'star') {
        drawFourPointStar(ctx, 0, 0, pt.size, pt.color);
      } else if (pt.shape === 'heart') {
        drawHeart(ctx, 0, 0, pt.size, pt.color, false);
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(0, 0, pt.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    popups.forEach((pop) => {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (pop.life / pop.maxLife) * 1.4);
      ctx.font = '900 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = CONFIG.OUTLINE_COLOR;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    });
  },

  /**
   * 绘制顶部状态栏（生命心、得分、剩余敌人、关卡与最高分）、顶部功能键、道具计时条及虚拟触控键
   */
  drawHUD(ctx, state, uiRects, muted, padVisible, pressedKey, inputState = null) {
    const W = CONFIG.LOGIC_WIDTH;

    // 顶部信息底框
    roundRectPath(ctx, 14, 12, W - 154, 42, 16);
    ctx.fillStyle = 'rgba(22, 18, 46, 0.72)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.stroke();

    // 生命值爱心
    for (let i = 0; i < state.maxLives; i++) {
      const hx = 32 + i * 22;
      const hy = 35;
      const alive = i < state.lives;
      drawHeart(ctx, hx, hy, 9.5, alive ? '#ff6b81' : 'rgba(255,255,255,0.18)', alive);
    }

    // 当前得分、剩余敌人数、当前关卡与历史最高分
    ctx.font = '900 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#ffeaa7';
    ctx.fillText(`SCORE ${String(state.score).padStart(5, '0')}`, 124, 38);

    ctx.fillStyle = '#7bed9f';
    ctx.fillText(`👾 ${state.remainingEnemies}`, 256, 38);

    ctx.fillStyle = '#ff9ff3';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillText(`L${state.level || 1} · HI ${String(state.highScore).padStart(5, '0')}`, 326, 37);

    // 顶部右上角功能按钮（虚拟键开关 / 静音 / 暂停）
    drawButton(ctx, uiRects.topPad, {
      text: '🎮',
      bg: padVisible ? '#ffeaa7' : 'rgba(255,255,255,0.92)',
      fontSize: 16,
      active: padVisible,
      pressed: pressedKey === 'topPad',
    });
    drawButton(ctx, uiRects.topMute, {
      text: muted ? '🔇' : '🔊',
      bg: muted ? '#ffeaa7' : 'rgba(255,255,255,0.92)',
      fontSize: 16,
      active: muted,
      pressed: pressedKey === 'topMute',
    });
    drawButton(ctx, uiRects.topPause, {
      text: state.status === 'PAUSED' ? '▶' : '⏸',
      bg: state.status === 'PAUSED' ? '#7bed9f' : 'rgba(255,255,255,0.92)',
      fontSize: 15,
      pressed: pressedKey === 'topPause',
    });

    // 限时道具剩余时间进度条
    if (state.activePowerup && state.powerupTimer > 0) {
      const totalDuration = state.activePowerup.duration || 9.0;
      const ratio = state.powerupTimer / totalDuration;
      roundRectPath(ctx, 16, 60, 165, 22, 11);
      ctx.fillStyle = 'rgba(22, 18, 46, 0.8)';
      ctx.fill();

      roundRectPath(ctx, 18, 62, Math.max(12, 161 * ratio), 18, 9);
      ctx.fillStyle = state.activePowerup.color;
      ctx.fill();

      ctx.font = '900 11px system-ui, sans-serif';
      ctx.fillStyle = CONFIG.OUTLINE_COLOR;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${state.activePowerup.icon} ${state.activePowerup.label}`, 98, 71);
    }

    // 底部虚拟触控按键（含开火键 AUTO 自动射击高亮状态）
    if (padVisible && state.status === 'PLAYING') {
      [
        { key: 'padLeft', rect: uiRects.padLeft, label: '◀', isToggleOn: false },
        { key: 'padRight', rect: uiRects.padRight, label: '▶', isToggleOn: false },
        { key: 'padFire', rect: uiRects.padFire, label: '✨', isToggleOn: Boolean(inputState?.autoFire) },
      ].forEach((b) => {
        const isDown = pressedKey === b.key;
        const activeStyle = isDown || b.isToggleOn;
        ctx.save();
        roundRectPath(ctx, b.rect.x, b.rect.y, b.rect.w, b.rect.h, 20);
        ctx.fillStyle = b.isToggleOn
          ? 'rgba(123, 237, 159, 0.55)'
          : (isDown ? 'rgba(255, 133, 162, 0.78)' : 'rgba(255, 255, 255, 0.25)');
        ctx.fill();
        ctx.lineWidth = activeStyle ? 3.5 : 3;
        ctx.strokeStyle = b.isToggleOn ? '#7bed9f' : 'rgba(44, 34, 62, 0.9)';
        ctx.stroke();

        ctx.font = '900 22px system-ui, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.label, b.rect.x + b.rect.w / 2, b.rect.y + b.rect.h / 2 + (b.isToggleOn ? -5 : 1));

        if (b.isToggleOn) {
          ctx.font = '900 10px system-ui, sans-serif';
          ctx.fillStyle = '#ffeaa7';
          ctx.fillText('AUTO', b.rect.x + b.rect.w / 2, b.rect.y + b.rect.h - 14);
        }
        ctx.restore();
      });
    }
  },

  /**
   * 绘制非战斗状态遮罩弹窗：主菜单（MENU）、暂停面板（PAUSED）、结算面板（GAMEOVER）
   */
  drawOverlay(ctx, state, uiRects, pressedKey, time) {
    if (state.status === 'PLAYING') return;

    const W = CONFIG.LOGIC_WIDTH;
    const H = CONFIG.PLAYFIELD_HEIGHT;

    ctx.save();
    ctx.fillStyle = 'rgba(20, 16, 40, 0.74)';
    ctx.fillRect(0, 0, W, H);

    // 弹窗卡片尺寸与微悬浮动画
    const cardW = 430;
    const cardH = state.status === 'MENU'
      ? 460
      : ((state.status === 'GAMEOVER' || state.status === 'LEVEL_CLEAR') ? 430 : 350);
    const cardX = (W - cardW) / 2;
    const cardY = (H - cardH) / 2 + 10 + Math.sin(time * 2.5) * 4;

    roundRectPath(ctx, cardX, cardY + 10, cardW, cardH, 28);
    ctx.fillStyle = '#141029';
    ctx.fill();

    const cardGrad = ctx.createLinearGradient(0, cardY, 0, cardY + cardH);
    cardGrad.addColorStop(0, '#2d2654');
    cardGrad.addColorStop(1, '#211b40');
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 28);
    ctx.fillStyle = cardGrad;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ff9eb5';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (state.status === 'MENU') {
      // 顶部标签与标题
      const badgeW = 180;
      roundRectPath(ctx, W / 2 - badgeW / 2, cardY + 24, badgeW, 24, 12);
      ctx.fillStyle = '#ff85a2';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = CONFIG.OUTLINE_COLOR;
      ctx.stroke();
      ctx.font = '900 11px system-ui, sans-serif';
      ctx.fillStyle = CONFIG.OUTLINE_COLOR;
      ctx.fillText('PURE CANVAS', W / 2, cardY + 36);

      ctx.font = '900 32px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeStyle = CONFIG.OUTLINE_COLOR;
      ctx.strokeText('喵咪太空防线', W / 2, cardY + 80);
      ctx.fillStyle = '#fff8e7';
      ctx.fillText('喵咪太空防线', W / 2, cardY + 80);

      ctx.font = '600 13px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
      ctx.fillStyle = '#c8c2e8';
      ctx.fillText('第1关轻松模式 · 第2关挑战高难，守护马卡龙星云', W / 2, cardY + 114);

      // 分值与 UFO 掉落图例说明
      const legX = cardX + 24;
      const legY = cardY + 136;
      const legW = cardW - 48;
      roundRectPath(ctx, legX, legY, legW, 74, 18);
      ctx.fillStyle = 'rgba(19, 15, 38, 0.62)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.stroke();

      const legends = [
        { icon: '🐙', label: '水母 40分', color: '#d980fa' },
        { icon: '🦀', label: '螃蟹 20分', color: '#7bed9f' },
        { icon: '👻', label: '团子 10分', color: '#ffeaa7' },
        { icon: '🍩', label: 'UFO 掉落', color: '#ff85a2' },
      ];
      legends.forEach((item, idx) => {
        const ix = legX + (legW / 4) * (idx + 0.5);
        ctx.beginPath();
        ctx.arc(ix, legY + 26, 13, 0, Math.PI * 2);
        ctx.fillStyle = item.color;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = CONFIG.OUTLINE_COLOR;
        ctx.stroke();

        ctx.font = '14px sans-serif';
        ctx.fillText(item.icon, ix, legY + 27);

        ctx.font = '700 11px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
        ctx.fillStyle = '#e6e2ff';
        ctx.fillText(item.label, ix, legY + 54);
      });

      // 开始游戏主按钮与键鼠/触控操作提示
      uiRects.startBtn.x = cardX + 24;
      uiRects.startBtn.y = cardY + 244;
      uiRects.startBtn.w = cardW - 48;
      uiRects.startBtn.h = 54;

      drawButton(ctx, uiRects.startBtn, {
        text: '🚀 出发守护星系',
        bg: '#ff9eb5',
        fg: '#2c223e',
        fontSize: 18,
        pressed: pressedKey === 'startBtn',
      });

      ctx.font = '600 12px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
      ctx.fillStyle = '#b2abd6';
      ctx.fillText('桌面端：← → / A D 移动 · 空格 / 点击 发射 · P 暂停', W / 2, cardY + 332);
      ctx.fillText('移动端：手指左右滑动自动跟随射击 · 右上角可开虚拟键', W / 2, cardY + 354);
    } else if (state.status === 'PAUSED') {
      // 暂停弹窗
      ctx.font = '900 28px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
      ctx.fillStyle = '#fff8e7';
      ctx.fillText('小憩一下 ☕', W / 2, cardY + 56);

      ctx.font = '600 14px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
      ctx.fillStyle = '#c8c2e8';
      ctx.fillText(`当前第 ${state.level || 1} 关 · 猫咪宇航员正在补充能量...`, W / 2, cardY + 92);

      uiRects.resumeBtn.x = cardX + 32;
      uiRects.resumeBtn.y = cardY + 132;
      uiRects.resumeBtn.w = cardW - 64;
      uiRects.resumeBtn.h = 50;

      uiRects.restartPauseBtn.x = cardX + 32;
      uiRects.restartPauseBtn.y = cardY + 198;
      uiRects.restartPauseBtn.w = cardW - 64;
      uiRects.restartPauseBtn.h = 46;

      drawButton(ctx, uiRects.resumeBtn, {
        text: '▶ 继续战斗',
        bg: '#7bed9f',
        fg: '#2c223e',
        fontSize: 17,
        pressed: pressedKey === 'resumeBtn',
      });

      drawButton(ctx, uiRects.restartPauseBtn, {
        text: '🔄 重新开始',
        bg: '#3a3269',
        fg: '#ffffff',
        fontSize: 15,
        pressed: pressedKey === 'restartPauseBtn',
      });
    } else if (state.status === 'LEVEL_CLEAR' || state.status === 'GAMEOVER') {
      const isLevelClear = state.status === 'LEVEL_CLEAR';

      ctx.font = '900 28px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
      ctx.fillStyle = (isLevelClear || state.isClear) ? '#7bed9f' : '#fff8e7';
      ctx.fillText(
        isLevelClear ? `第 ${state.level} 关通关 🎉` : (state.isClear ? '胜利 🎉' : '防线失守啦 💫'),
        W / 2,
        cardY + 42
      );

      const totalSec = Math.max(0, Math.floor(state.playTime || 0));
      const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
      const secs = String(totalSec % 60).padStart(2, '0');

      const shotsFired = state.shotsFired || 0;
      const shotsHit = state.shotsHit || 0;
      const accuracyText = shotsFired > 0 ? `${Math.round((shotsHit / shotsFired) * 100)}%` : '0%';
      const ufoHitsText = `${state.ufoHits || 0}/${state.ufoSpawns || 0}`;

      const stats = [
        { label: '当前得分', val: String(state.score), color: '#ffeaa7' },
        { label: '击落 UFO', val: ufoHitsText, color: '#ff9ff3' },
        { label: '命中率', val: accuracyText, color: '#a29bfe' },
        { label: '累计用时', val: `${mins}:${secs}`, color: '#70a1ff' },
        { label: '历史最高分', val: String(state.highScore), color: '#7bed9f' },
      ];

      stats.forEach((st, idx) => {
        const sy = cardY + 70 + idx * 38;
        roundRectPath(ctx, cardX + 28, sy, cardW - 56, 32, 11);
        ctx.fillStyle = 'rgba(19, 15, 38, 0.65)';
        ctx.fill();

        ctx.font = '800 13px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#e6e2ff';
        ctx.fillText(st.label, cardX + 44, sy + 16);

        ctx.textAlign = 'right';
        ctx.fillStyle = st.color;
        ctx.fillText(st.val, cardX + cardW - 44, sy + 16);
      });

      ctx.textAlign = 'center';
      const actionRect = isLevelClear ? uiRects.nextLevelBtn : uiRects.restartBtn;
      const actionKey = isLevelClear ? 'nextLevelBtn' : 'restartBtn';
      actionRect.x = cardX + 28;
      actionRect.y = cardY + 266;
      actionRect.w = cardW - 56;
      actionRect.h = 48;

      drawButton(ctx, actionRect, {
        text: isLevelClear ? `🚀 进入第 ${state.level + 1} 关` : '✨ 再来一局',
        bg: isLevelClear ? '#7bed9f' : '#ff9eb5',
        fg: '#2c223e',
        fontSize: 17,
        pressed: pressedKey === actionKey,
      });
    }

    ctx.restore();
  },
};