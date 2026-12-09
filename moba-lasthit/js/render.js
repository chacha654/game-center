import { GAME_CONFIG as CFG } from "./config.js";

const TOP_H = 96;
const ARENA_SIZE = 640;
const TOTAL_W = 640;
const TOTAL_H = 840;

/**
 * 纯 Canvas 渲染主入口（无任何 DOM 依赖，可直接迁移至微信小游戏）
 * @returns {Array<{id: string, x: number, y: number, w: number, h: number, payload?: any}>} 当前帧可点击 UI 热区
 */
export function renderGame(ctx, state, stats, killThreshold, uiData) {
  const nowSec = performance.now() / 1000;
  const hitboxes = [];

  ctx.clearRect(0, 0, TOTAL_W, TOTAL_H);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, TOTAL_W, TOTAL_H);

  // 1. 绘制顶部 HUD 状态与功能按钮 (y: 0 ~ 96)
  drawTopHud(ctx, state, uiData, hitboxes);

  // 2. 绘制中间 640x640 正方形战场 (y: 96 ~ 736，内部逻辑坐标仍为 0~640)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, TOP_H, ARENA_SIZE, ARENA_SIZE);
  ctx.clip();
  ctx.translate(0, TOP_H);

  drawArena(ctx, ARENA_SIZE, ARENA_SIZE, state.freezeTimer > 0);
  drawMoveTarget(ctx, state.player.moveTarget, nowSec);
  drawAlliedMinions(ctx, state.freezeTimer > 0, nowSec);
  drawPlayerHero(ctx, state, stats, nowSec);
  drawHarassers(ctx, state.harassers, state.freezeTimer > 0, nowSec);
  drawEnemies(ctx, state.enemies, state.selectedTargetId, killThreshold, nowSec);
  drawSlashAndAoeEffects(ctx, state.slashEffects, state.aoeRings);
  drawProjectiles(ctx, state.projectiles, state.harasserShots);
  drawParticlesAndTexts(ctx, state.particles, state.floatingTexts);
  ctx.restore();

  // 3. 绘制底部主动技能栏 (y: 736 ~ 840)
  drawBottomSkillBar(ctx, state, uiData.skills || [], hitboxes);

  // 4. 绘制局内强化三选一弹窗 / 结算弹窗（若激活则覆盖全屏并独占热区）
  if (uiData.perkModal?.active) {
    hitboxes.length = 0;
    drawPerkModal(ctx, uiData.perkModal, hitboxes);
  } else if (uiData.endModal?.active) {
    hitboxes.length = 0;
    drawEndModal(ctx, uiData.endModal, hitboxes);
  }

  return hitboxes;
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

// 顶部状态胶囊与功能按钮
function drawTopHud(ctx, state, uiData, hitboxes) {
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, TOTAL_W, TOP_H);

  // 第一行：波次、剩余、抢刀手、金币、连击
  const pills = [
    { text: `波次 ${state.wave}/${CFG.waves.totalWaves || 20}`, color: "#f1f5f9", border: "rgba(148,163,184,0.3)" },
    { text: `剩余 ${uiData.remainCount ?? 0}`, color: "#f87171", border: "rgba(248,113,113,0.35)" },
    { text: `抢刀手 ${state.harassers.length}`, color: "#fb7185", border: "rgba(251,113,133,0.35)" },
    { text: `金币 ${state.gold}`, color: "#fbbf24", border: "rgba(251,191,36,0.45)" },
    { text: `连击 ${state.streak}`, color: "#38bdf8", border: "rgba(56,189,248,0.35)" }
  ];

  ctx.font = "bold 14px sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";

  const pillGap = 8;
  const pillWidths = pills.map((p) => ctx.measureText(p.text).width + 20);
  const totalPillW = pillWidths.reduce((a, b) => a + b, 0) + pillGap * (pills.length - 1);
  let px = (TOTAL_W - totalPillW) / 2;
  const py = 12;
  const ph = 30;

  pills.forEach((p, i) => {
    const pw = pillWidths[i];
    roundRectPath(ctx, px, py, pw, ph, 15);
    ctx.fillStyle = "rgba(30, 41, 59, 0.95)";
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = p.border;
    ctx.stroke();

    ctx.fillStyle = p.color;
    ctx.fillText(p.text, px + pw / 2, py + ph / 2 + 0.5);
    px += pw + pillGap;
  });

  // 第二行：切形态、音效、跳关+1、跳波+5
  const isMelee = state.heroMode === "melee";
  const buttons = [
    {
      id: "switchHero",
      text: isMelee ? "形态：近战剑客" : "形态：远程射手",
      bg: isMelee ? "rgba(245, 158, 11, 0.24)" : "rgba(56, 189, 248, 0.24)",
      border: isMelee ? "#f59e0b" : "#38bdf8",
      color: isMelee ? "#fcd34d" : "#7dd3fc"
    },
    {
      id: "toggleMute",
      text: uiData.muted ? "音效：关" : "音效：开",
      bg: "rgba(30, 41, 59, 0.95)",
      border: "#475569",
      color: "#f8fafc"
    },
    {
      id: "skipNextWave",
      text: "跳关 +1",
      bg: "rgba(30, 41, 59, 0.95)",
      border: "#475569",
      color: "#f8fafc"
    },
    {
      id: "jumpFiveWaves",
      text: "跳波 +5",
      bg: "rgba(30, 41, 59, 0.95)",
      border: "#475569",
      color: "#f8fafc"
    }
  ];

  ctx.font = "bold 14px sans-serif";
  const btnGap = 10;
  const btnWidths = buttons.map((b) => ctx.measureText(b.text).width + 24);
  const totalBtnW = btnWidths.reduce((a, b) => a + b, 0) + btnGap * (buttons.length - 1);
  let bx = (TOTAL_W - totalBtnW) / 2;
  const by = 52;
  const bh = 32;

  buttons.forEach((b, i) => {
    const bw = btnWidths[i];
    roundRectPath(ctx, bx, by, bw, bh, 16);
    ctx.fillStyle = b.bg;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = b.border;
    ctx.stroke();

    ctx.fillStyle = b.color;
    ctx.fillText(b.text, bx + bw / 2, by + bh / 2 + 0.5);

    hitboxes.push({ id: b.id, x: bx, y: by, w: bw, h: bh });
    bx += bw + btnGap;
  });
}

// 底部三个主动技能槽 (y: 736 ~ 840)
function drawBottomSkillBar(ctx, state, skills, hitboxes) {
  const barY = TOP_H + ARENA_SIZE;
  const barH = TOTAL_H - barY;
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, barY, TOTAL_W, barH);

  ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, barY);
  ctx.lineTo(TOTAL_W, barY);
  ctx.stroke();

  const slotSize = 74;
  const slotGap = 24;
  const totalSlotsW = slotSize * 3 + slotGap * 2;
  const startX = (TOTAL_W - totalSlotsW) / 2;
  const slotY = barY + (barH - slotSize) / 2;

  for (let i = 0; i < 3; i++) {
    const sx = startX + i * (slotSize + slotGap);
    const sk = skills[i];

    roundRectPath(ctx, sx, slotY, slotSize, slotSize, 14);
    if (!sk) {
      ctx.fillStyle = "rgba(30, 41, 59, 0.55)";
      ctx.fill();
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = "#64748b";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`槽位 ${i + 1}`, sx + slotSize / 2, slotY + slotSize / 2);
      continue;
    }

    const ready = sk.cdTimer <= 0;
    ctx.fillStyle = "rgba(30, 41, 59, 0.96)";
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = ready ? "#38bdf8" : "#475569";
    ctx.stroke();

    // 快捷键 & 等级
    ctx.font = "bold 12px sans-serif";
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText(`${i + 1}`, sx + 7, slotY + 5);

    ctx.textAlign = "right";
    ctx.fillStyle = "#fbbf24";
    ctx.fillText(`Lv.${sk.level || 1}`, sx + slotSize - 7, slotY + 5);

    // 图标与技能名
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "24px sans-serif";
    ctx.fillText(sk.icon || "⚡", sx + slotSize / 2, slotY + slotSize * 0.46);

    ctx.font = "bold 12px sans-serif";
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(sk.name, sx + slotSize / 2, slotY + slotSize - 13);

    // 冷却遮罩
    if (!ready) {
      roundRectPath(ctx, sx, slotY, slotSize, slotSize, 14);
      ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
      ctx.fill();

      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText(`${sk.cdTimer.toFixed(1)}s`, sx + slotSize / 2, slotY + slotSize / 2);
    } else {
      hitboxes.push({ id: "useSkill", index: i, x: sx, y: slotY, w: slotSize, h: slotSize });
    }
  }
}

// 局内强化三选一弹窗（纯 Canvas 绘制）
function drawPerkModal(ctx, modal, hitboxes) {
  ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
  ctx.fillRect(0, 0, TOTAL_W, TOTAL_H);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText(modal.title || "本波已清空！选择一项强化", TOTAL_W / 2, 135);

  if (modal.sub) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "15px sans-serif";
    ctx.fillText(modal.sub, TOTAL_W / 2, 170);
  }

  const cards = modal.cards || [];
  const cardW = 480;
  const cardH = 126;
  const cardGap = 18;
  const startX = (TOTAL_W - cardW) / 2;
  let cy = 215;

  cards.forEach((card, idx) => {
    const isSkill = card.isSkill;
    roundRectPath(ctx, startX, cy, cardW, cardH, 16);
    ctx.fillStyle = isSkill ? "#0f2942" : "#1e293b";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = isSkill ? "#38bdf8" : "#fbbf24";
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = isSkill ? "#38bdf8" : "#fbbf24";
    ctx.font = "bold 19px sans-serif";
    ctx.fillText(card.title, startX + 20, cy + 18);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "15px sans-serif";
    wrapCanvasText(ctx, card.desc || "", startX + 20, cy + 52, cardW - 40, 22);

    hitboxes.push({ id: "pickCard", index: idx, x: startX, y: cy, w: cardW, h: cardH });
    cy += cardH + cardGap;
  });
}

// 结算弹窗（纯 Canvas 绘制）
function drawEndModal(ctx, modal, hitboxes) {
  ctx.fillStyle = "rgba(15, 23, 42, 0.94)";
  ctx.fillRect(0, 0, TOTAL_W, TOTAL_H);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 28px sans-serif";
  ctx.fillText(modal.title || "全部波次完成！", TOTAL_W / 2, 260);

  const lines = modal.lines || [];
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "18px sans-serif";
  lines.forEach((line, i) => {
    ctx.fillText(line, TOTAL_W / 2, 325 + i * 32);
  });

  const btnW = 220;
  const btnH = 54;
  const bx = (TOTAL_W - btnW) / 2;
  const by = 480;
  roundRectPath(ctx, bx, by, btnW, btnH, 14);
  ctx.fillStyle = "#38bdf8";
  ctx.fill();

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("再来一局", bx + btnW / 2, by + btnH / 2);

  hitboxes.push({ id: "restart", x: bx, y: by, w: btnW, h: btnH });
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  let line = "";
  let currY = y;
  for (const ch of text) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line !== "") {
      ctx.fillText(line, x, currY);
      line = ch;
      currY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, currY);
}

// ================= 以下为原有的 640x640 战场绘制（保持完全一致） =================

function drawArena(ctx, width, height, isFrozen) {
  ctx.fillStyle = "#141c2b";
  ctx.fillRect(0, 0, width, height);

  const pad = 26;
  const arenaW = width - pad * 2;
  const arenaH = height - pad * 2;

  const groundGrad = ctx.createLinearGradient(0, pad, 0, height - pad);
  groundGrad.addColorStop(0, "#23354d");
  groundGrad.addColorStop(1, "#1c2b40");
  ctx.fillStyle = groundGrad;
  ctx.fillRect(pad, pad, arenaW, arenaH);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
  ctx.lineWidth = 1;
  for (let x = pad + 48; x < width - pad; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, pad);
    ctx.lineTo(x, height - pad);
    ctx.stroke();
  }
  for (let y = pad + 48; y < height - pad; y += 48) {
    ctx.beginPath();
    ctx.moveTo(pad, y);
    ctx.lineTo(width - pad, y);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(148, 163, 184, 0.18)";
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(310, pad);
  ctx.lineTo(310, height - pad);
  ctx.stroke();
  ctx.setLineDash([]);

  if (isFrozen) {
    ctx.fillStyle = "rgba(56, 189, 248, 0.1)";
    ctx.fillRect(pad, pad, arenaW, arenaH);
  }
}

function drawShadow(ctx, x, y, rx, ry, alpha = 0.35) {
  ctx.save();
  ctx.fillStyle = `rgba(2, 6, 23, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCuteEyes(ctx, x, y, lookDir = 1, eyeSpacing = 6, eyeR = 2.6, pupilColor = "#0f172a") {
  ctx.fillStyle = pupilColor;
  const shiftX = lookDir * 1.3;
  ctx.beginPath();
  ctx.arc(x - eyeSpacing + shiftX, y, eyeR, 0, Math.PI * 2);
  ctx.arc(x + eyeSpacing + shiftX, y, eyeR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(x - eyeSpacing + shiftX - 0.8, y - 0.9, eyeR * 0.42, 0, Math.PI * 2);
  ctx.arc(x + eyeSpacing + shiftX - 0.8, y - 0.9, eyeR * 0.42, 0, Math.PI * 2);
  ctx.fill();
}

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

function drawAlliedMinions(ctx, isFrozen, nowSec) {
  [225, 415].forEach((ay, idx) => {
    const bob = Math.sin(nowSec * 5 + idx * 1.7) * 2.5;
    const y = ay + bob;
    const bodyColor = isFrozen ? "#7dd3fc" : "#3b82f6";

    drawShadow(ctx, 255, ay + 13, 13, 5);

    ctx.beginPath();
    ctx.arc(255, y, 13, 0, Math.PI * 2);
    ctx.fillStyle = bodyColor;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#bfdbfe";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(255, y - 4, 10, Math.PI, 0);
    ctx.fillStyle = "#2563eb";
    ctx.fill();

    drawCuteEyes(ctx, 256, y - 1, 1, 4.2, 2);
  });
}

function drawPlayerHero(ctx, state, stats, nowSec) {
  const p = state.player;
  const isMelee = state.heroMode === "melee";
  const bob = Math.sin(nowSec * 6) * 2.2;
  const hx = p.x;
  const hy = p.y + bob;

  if (isMelee) {
    ctx.beginPath();
    ctx.arc(hx, hy, stats.attackRange, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.3)";
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (p.cdTimer > 0) {
    const ratio = p.cdTimer / stats.attackCooldown;
    ctx.beginPath();
    ctx.arc(hx, hy, p.radius + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - ratio));
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  drawShadow(ctx, hx, p.y + p.radius - 1, p.radius * 0.95, 7);

  ctx.beginPath();
  ctx.moveTo(hx - 10, hy + 2);
  ctx.lineTo(hx - 26, hy + 12);
  ctx.lineTo(hx - 14, hy + 18);
  ctx.closePath();
  ctx.fillStyle = isMelee ? "#b45309" : "#047857";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(hx, hy, p.radius, 0, Math.PI * 2);
  ctx.fillStyle = stats.color;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = stats.strokeColor;
  ctx.stroke();

  if (isMelee) {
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

function drawHarassers(ctx, harassers, isFrozen, nowSec) {
  harassers.forEach((h, idx) => {
    const bob = Math.sin(nowSec * 7 + idx * 2) * 2.5;
    const hx = h.x;
    const hy = h.y + bob;
    const bodyFill = isFrozen ? "#38bdf8" : (h.color || "#e11d48");
    const strokeFill = isFrozen ? "#bae6fd" : (h.strokeColor || "#fda4af");
    const textFill = isFrozen ? "#7dd3fc" : (h.labelColor || "#fda4af");

    drawShadow(ctx, hx, h.y + h.radius - 1, h.radius * 0.9, 6);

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

    ctx.beginPath();
    ctx.arc(hx, hy, h.radius, 0, Math.PI * 2);
    ctx.fillStyle = bodyFill;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = strokeFill;
    ctx.stroke();

    drawCuteEyes(ctx, hx - 2, hy, -1, 5.5, 2.4);

    ctx.fillStyle = textFill;
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(isFrozen ? "已冻结" : h.label, hx, hy - h.radius - 12);
  });
}

function drawEnemies(ctx, enemies, selectedTargetId, killThreshold, nowSec) {
  enemies.forEach((e, idx) => {
    const isSelected = e.id === selectedTargetId;
    const isKillable = e.hp <= killThreshold;

    const shakeX = isKillable ? Math.sin(nowSec * 36 + idx) * 1.4 : 0;
    const bobY = Math.sin(nowSec * 5.5 + idx * 1.2) * 1.8;
    const ex = e.x + shakeX;
    const ey = e.y + bobY;

    if (isSelected) {
      ctx.beginPath();
      ctx.arc(ex, ey, e.radius + 7, 0, Math.PI * 2);
      ctx.strokeStyle = isKillable ? "#fbbf24" : "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    drawShadow(ctx, ex, e.y + e.radius - 1, e.radius * 0.92, 6);

    if (e.type === "cannon") {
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
      ctx.beginPath();
      ctx.arc(ex, ey, e.radius, 0, Math.PI * 2);
      ctx.fillStyle = e.color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = isKillable ? "#fde047" : "#fecaca";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ex - e.radius + 2, ey + 2, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#64748b";
      ctx.fill();
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      drawCuteEyes(ctx, ex - 1, ey - 1, -1, 5.5, 2.3);
    }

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

function drawProjectiles(ctx, projectiles, harasserShots) {
  projectiles.forEach((proj) => {
    const r = proj.isCrit ? 7.5 : 5.5;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, r, 0, Math.PI * 2);
    ctx.fillStyle = proj.isCrit ? "#facc15" : "#38bdf8";
    ctx.fill();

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