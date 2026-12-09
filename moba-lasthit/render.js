import { GAME_CONFIG as CFG } from "./config.js";

/**
 * 渲染主入口：纯绘制函数，不修改任何游戏逻辑状态
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} state 当前游戏状态
 * @param {object} stats 当前英雄形态属性
 * @param {number} killThreshold 当前普攻斩杀线血量
 */
export function renderGame(ctx, state, stats, killThreshold) {
  const { width, height } = CFG.canvas;
  const nowSec = performance.now() / 1000;
  ctx.clearRect(0, 0, width, height);

  drawArena(ctx, width, height, state.freezeTimer > 0);
  drawMoveTarget(ctx, state.player.moveTarget, nowSec);
  drawAlliedMinions(ctx, state.freezeTimer > 0, nowSec);
  drawPlayerHero(ctx, state, stats, nowSec);
  drawHarassers(ctx, state.harassers, state.freezeTimer > 0, nowSec);
  drawEnemies(ctx, state.enemies, state.selectedTargetId, killThreshold, nowSec);
  drawSlashAndAoeEffects(ctx, state.slashEffects, state.aoeRings);
  drawProjectiles(ctx, state.projectiles, state.harasserShots);
  drawParticlesAndTexts(ctx, state.particles, state.floatingTexts);
}

// 1. 战场背景与时间凝滞滤镜
function drawArena(ctx, width, height, isFrozen) {
  ctx.fillStyle = "#141c2b";
  ctx.fillRect(0, 0, width, height);

  // 草地战场底色
  const groundGrad = ctx.createLinearGradient(0, 75, 0, height - 60);
  groundGrad.addColorStop(0, "#23354d");
  groundGrad.addColorStop(1, "#1c2b40");
  ctx.fillStyle = groundGrad;
  ctx.fillRect(40, 75, width - 80, height - 135);

  // 轻微地砖格线增强空间感
  ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
  ctx.lineWidth = 1;
  for (let x = 80; x < width - 40; x += 45) {
    ctx.beginPath();
    ctx.moveTo(x, 75);
    ctx.lineTo(x, height - 60);
    ctx.stroke();
  }
  for (let y = 115; y < height - 60; y += 45) {
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(width - 40, y);
    ctx.stroke();
  }

  // 中线分界
  ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(430, 75);
  ctx.lineTo(430, height - 60);
  ctx.stroke();
  ctx.setLineDash([]);

  if (isFrozen) {
    ctx.fillStyle = "rgba(56, 189, 248, 0.1)";
    ctx.fillRect(40, 75, width - 80, height - 135);
  }
}

// 绘制椭圆脚底阴影
function drawShadow(ctx, x, y, rx, ry, alpha = 0.35) {
  ctx.save();
  ctx.fillStyle = `rgba(2, 6, 23, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 绘制 Q 版通用圆润眼睛
function drawCuteEyes(ctx, x, y, lookDir = 1, eyeSpacing = 6, eyeR = 2.6, pupilColor = "#0f172a") {
  ctx.fillStyle = pupilColor;
  const shiftX = lookDir * 1.3;
  ctx.beginPath();
  ctx.arc(x - eyeSpacing + shiftX, y, eyeR, 0, Math.PI * 2);
  ctx.arc(x + eyeSpacing + shiftX, y, eyeR, 0, Math.PI * 2);
  ctx.fill();

  // 眼白高光
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(x - eyeSpacing + shiftX - 0.8, y - 0.9, eyeR * 0.42, 0, Math.PI * 2);
  ctx.arc(x + eyeSpacing + shiftX - 0.8, y - 0.9, eyeR * 0.42, 0, Math.PI * 2);
  ctx.fill();
}

// 2. 点击地面移动目标指示圈
function drawMoveTarget(ctx, moveTarget, nowSec) {
  if (!moveTarget) return;
  const pulse = 1 + Math.sin(nowSec * 10) * 0.18;

  ctx.save();
  ctx.beginPath();
  ctx.arc(moveTarget.x, moveTarget.y, 11 * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(moveTarget.x, moveTarget.y, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = "#7dd3fc";
  ctx.fill();
  ctx.restore();
}

// 3. 己方 Q 版辅助小兵
function drawAlliedMinions(ctx, isFrozen, nowSec) {
  [185, 345].forEach((ay, idx) => {
    const bob = Math.sin(nowSec * 5 + idx * 1.7) * 2.5;
    const y = ay + bob;
    const bodyColor = isFrozen ? "#7dd3fc" : "#3b82f6";

    drawShadow(ctx, 365, ay + 13, 13, 5);

    // 身体
    ctx.beginPath();
    ctx.arc(365, y, 13, 0, Math.PI * 2);
    ctx.fillStyle = bodyColor;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#bfdbfe";
    ctx.stroke();

    // 蓝色小头盔
    ctx.beginPath();
    ctx.arc(365, y - 4, 10, Math.PI, 0);
    ctx.fillStyle = "#2563eb";
    ctx.fill();

    drawCuteEyes(ctx, 366, y - 1, 1, 4.2, 2);
  });
}

// 4. 玩家英雄（Q 版远程射手 / 近战剑客）
function drawPlayerHero(ctx, state, stats, nowSec) {
  const p = state.player;
  const isMelee = state.heroMode === "melee";
  const bob = Math.sin(nowSec * 6) * 2.2;
  const hx = p.x;
  const hy = p.y + bob;

  // 近战攻击范围圈
  if (isMelee) {
    ctx.beginPath();
    ctx.arc(hx, hy, stats.attackRange, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.3)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 攻击冷却进度环
  if (p.cdTimer > 0) {
    const ratio = p.cdTimer / stats.attackCooldown;
    ctx.beginPath();
    ctx.arc(hx, hy, p.radius + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - ratio));
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  drawShadow(ctx, hx, p.y + p.radius - 1, p.radius * 0.95, 7);

  // 披风/尾翼
  ctx.beginPath();
  ctx.moveTo(hx - 10, hy + 2);
  ctx.lineTo(hx - 26, hy + 12);
  ctx.lineTo(hx - 14, hy + 18);
  ctx.closePath();
  ctx.fillStyle = isMelee ? "#b45309" : "#047857";
  ctx.fill();

  // Q 版圆润大头身躯
  ctx.beginPath();
  ctx.arc(hx, hy, p.radius, 0, Math.PI * 2);
  ctx.fillStyle = stats.color;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = stats.strokeColor;
  ctx.stroke();

  if (isMelee) {
    // 近战剑客：头顶小护额 + 右侧大剑
    ctx.fillStyle = "#fef3c7";
    ctx.beginPath();
    ctx.roundRect(hx - 11, hy - p.radius - 3, 22, 6, 3);
    ctx.fill();

    ctx.save();
    ctx.translate(hx + 18, hy - 2);
    ctx.rotate(-0.45);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(-3, -24, 6, 22);
    ctx.fillStyle = "#fbbf24";
    ctx.fillRect(-7, -3, 14, 4);
    ctx.restore();
  } else {
    // 远程射手：精灵小尖帽/羽冠 + 右侧长弓
    ctx.beginPath();
    ctx.moveTo(hx - 8, hy - p.radius + 2);
    ctx.lineTo(hx + 2, hy - p.radius - 12);
    ctx.lineTo(hx + 10, hy - p.radius + 2);
    ctx.closePath();
    ctx.fillStyle = "#34d399";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(hx + 16, hy, 15, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  drawCuteEyes(ctx, hx + 2, hy - 1, 1, 6.2, 2.7);
}

// 5. 多名 Q 版纯抢刀型干扰英雄（每人独立配色）
function drawHarassers(ctx, harassers, isFrozen, nowSec) {
    harassers.forEach((h, idx) => {
      const bob = Math.sin(nowSec * 7 + idx * 2) * 2.5;
      const hx = h.x;
      const hy = h.y + bob;
      const bodyFill = isFrozen ? "#38bdf8" : (h.color || "#e11d48");
      const strokeFill = isFrozen ? "#bae6fd" : (h.strokeColor || "#fda4af");
      const textFill = isFrozen ? "#7dd3fc" : (h.labelColor || "#fda4af");
  
      drawShadow(ctx, hx, h.y + h.radius - 1, h.radius * 0.9, 6);
  
      // 抢刀手恶魔小角
      ctx.fillStyle = bodyFill;
      ctx.beginPath();
      ctx.moveTo(hx - 12, hy - h.radius + 5);
      ctx.lineTo(hx - 17, hy - h.radius - 7);
      ctx.lineTo(hx - 4, hy - h.radius + 2);
      ctx.closePath();
      ctx.fill();
  
      ctx.beginPath();
      ctx.moveTo(hx + 12, hy - h.radius + 5);
      ctx.lineTo(hx + 17, hy - h.radius - 7);
      ctx.lineTo(hx + 4, hy - h.radius + 2);
      ctx.closePath();
      ctx.fill();
  
      // 本体
      ctx.beginPath();
      ctx.arc(hx, hy, h.radius, 0, Math.PI * 2);
      ctx.fillStyle = bodyFill;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = strokeFill;
      ctx.stroke();
  
      // 朝左看（面向兵线抢刀）
      drawCuteEyes(ctx, hx - 2, hy, -1, 5.5, 2.4);
  
      // 头顶标签
      ctx.fillStyle = textFill;
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(isFrozen ? "已冻结" : h.label, hx, hy - h.radius - 12);
    });
  }

// 6. 敌方 Q 版怪物阵列与动态斩杀线
function drawEnemies(ctx, enemies, selectedTargetId, killThreshold, nowSec) {
  enemies.forEach((e, idx) => {
    const isSelected = e.id === selectedTargetId;
    const isKillable = e.hp <= killThreshold;

    // 进入斩杀线时轻微活泼抖动，强化“可收割”视觉提示
    const shakeX = isKillable ? Math.sin(nowSec * 36 + idx) * 1.4 : 0;
    const bobY = Math.sin(nowSec * 5.5 + idx * 1.2) * 1.8;
    const ex = e.x + shakeX;
    const ey = e.y + bobY;

    // 选中目标脚底光圈
    if (isSelected) {
      ctx.beginPath();
      ctx.arc(ex, ey, e.radius + 7, 0, Math.PI * 2);
      ctx.strokeStyle = isKillable ? "#fbbf24" : "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    drawShadow(ctx, ex, e.y + e.radius - 1, e.radius * 0.92, 6);

    // 按怪物类型绘制不同 Q 版造型
    if (e.type === "cannon") {
      // 炮车：炮管 + 圆滚炮身 + 底部双轮
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(ex - 32, ey - 5, 16, 8);

      ctx.beginPath();
      ctx.arc(ex, ey, e.radius, 0, Math.PI * 2);
      ctx.fillStyle = e.color;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = isKillable ? "#fde047" : "#fed7aa";
      ctx.stroke();

      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.arc(ex - 11, ey + e.radius - 1, 6, 0, Math.PI * 2);
      ctx.arc(ex + 11, ey + e.radius - 1, 6, 0, Math.PI * 2);
      ctx.fill();

      drawCuteEyes(ctx, ex - 2, ey - 2, -1, 6.5, 2.5);
    } else if (e.type === "siege") {
      // 攻城巨怪：厚重装甲 + 重锤 + 霸气头角
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(ex - 38, ey - 3, 12, 10);
      ctx.fillRect(ex - 35, ey - 10, 8, 24);

      ctx.beginPath();
      ctx.arc(ex, ey, e.radius, 0, Math.PI * 2);
      ctx.fillStyle = e.color;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = isKillable ? "#fde047" : "#fbcfe8";
      ctx.stroke();

      drawCuteEyes(ctx, ex - 3, ey - 2, -1, 7.5, 3);
    } else if (e.type === "ranged") {
      // 远程小怪：尖顶巫师/射手帽 + 发光法球
      ctx.beginPath();
      ctx.moveTo(ex - 11, ey - e.radius + 3);
      ctx.lineTo(ex, ey - e.radius - 11);
      ctx.lineTo(ex + 11, ey - e.radius + 3);
      ctx.closePath();
      ctx.fillStyle = "#c084fc";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ex, ey, e.radius, 0, Math.PI * 2);
      ctx.fillStyle = e.color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = isKillable ? "#fde047" : "#e9d5ff";
      ctx.stroke();

      drawCuteEyes(ctx, ex - 2, ey, -1, 5, 2.2);
    } else {
      // 近战小怪：红润圆脸 + 左侧小盾牌
      ctx.beginPath();
      ctx.arc(ex, ey, e.radius, 0, Math.PI * 2);
      ctx.fillStyle = e.color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = isKillable ? "#fde047" : "#fecaca";
      ctx.stroke();

      // 左侧小圆盾
      ctx.beginPath();
      ctx.arc(ex - e.radius + 2, ey + 2, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#64748b";
      ctx.fill();
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      drawCuteEyes(ctx, ex - 1, ey - 1, -1, 5.5, 2.3);
    }

    // 头顶血条与动态斩杀线
    const barW = e.type === "siege" ? 72 : e.type === "cannon" ? 64 : 50;
    const barH = 8;
    const barX = ex - barW / 2;
    const barY = ey - e.radius - 18;

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);

    const hpRatio = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = isKillable ? "#facc15" : "#ef4444";
    ctx.fillRect(barX, barY, barW * hpRatio, barH);

    if (CFG.lastHit.showKillMarker) {
      const markerRatio = Math.min(1, killThreshold / e.maxHp);
      const markerX = barX + barW * markerRatio;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(markerX - 1, barY - 2, 2.5, barH + 4);
    }
  });
}

// 7. 近战刀光与全屏剑气波纹
function drawSlashAndAoeEffects(ctx, slashEffects, aoeRings) {
  slashEffects.forEach((sl) => {
    const alpha = Math.max(0, sl.life / sl.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(sl.x, sl.y, sl.radius, sl.angle - 0.65, sl.angle + 0.65);
    ctx.strokeStyle = sl.isCrit ? "#fde047" : "#f59e0b";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();
  });

  aoeRings.forEach((ring) => {
    const alpha = Math.max(0, ring.life / ring.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();
  });
}

// 8. 玩家弹道与抢刀手弹道
function drawProjectiles(ctx, projectiles, harasserShots) {
  projectiles.forEach((proj) => {
    const r = proj.isCrit ? 7.5 : 5.5;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, r, 0, Math.PI * 2);
    ctx.fillStyle = proj.isCrit ? "#facc15" : "#38bdf8";
    ctx.fill();

    // 弹道高光芯
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, r * 0.45, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
  });

  harasserShots.forEach((shot) => {
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fb7185";
    ctx.fill();
  });
}

// 9. 受击星星/圆形粒子与伤害/金币飘字
function drawParticlesAndTexts(ctx, particles, floatingTexts) {
  particles.forEach((pt) => {
    ctx.globalAlpha = Math.max(0, pt.life / 0.35);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
    ctx.fillStyle = pt.color;
    ctx.fill();
    ctx.globalAlpha = 1;
  });

  floatingTexts.forEach((ft) => {
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.font = `bold ${ft.size}px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.globalAlpha = 1;
  });
}