import { GAME_CONFIG as CFG } from "./config.js";
import { sound } from "./audio.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const hudWave = document.getElementById("hudWave");
const hudRemain = document.getElementById("hudRemain");
const hudGold = document.getElementById("hudGold");
const hudStreak = document.getElementById("hudStreak");
const heroSwitchBtn = document.getElementById("heroSwitchBtn");
const muteBtn = document.getElementById("muteBtn");
const attackBtn = document.getElementById("attackBtn");
const perkOverlay = document.getElementById("perkOverlay");
const perkCards = document.getElementById("perkCards");
const endOverlay = document.getElementById("endOverlay");
const endTitle = document.getElementById("endTitle");
const endStats = document.getElementById("endStats");
const restartBtn = document.getElementById("restartBtn");

let state = {};
const keys = {};
let pointerDragging = false;
let dragOffset = { x: 0, y: 0 };

function initGame() {
  state = {
    wave: 1,
    paused: false,
    gameOver: false,
    waveTransitioning: false,
    hitstopTimer: 0,
    gold: 0,
    goldMultiplier: 1.0,
    bonusDamageMult: 1.0,
    bonusCooldownMult: 1.0,
    bonusProjSpeedMult: 1.0,
    bonusKillTolerance: 0,
    streak: 0,
    maxStreak: 0,
    lastHitCount: 0,
    missedCount: 0,
    stolenByHarasserCount: 0,
    heroMode: "ranged",
    player: {
      x: CFG.player.startX,
      y: CFG.player.startY,
      radius: CFG.player.radius,
      cdTimer: 0,
      windupTimer: 0,
      pendingTargetId: null
    },
    enemies: [],
    projectiles: [],
    harasserShots: [],
    slashEffects: [],
    floatingTexts: [],
    particles: [],
    selectedTargetId: null,
    allyAttackTimer: 0,
    harasser: {
      active: false,
      x: 560,
      y: 260,
      radius: 22,
      stealTimer: 1.8
    }
  };

  endOverlay.classList.remove("active");
  perkOverlay.classList.remove("active");
  updateHeroButtonUI();
  spawnWave(state.wave);
  updateHud();
}

function getCurrentHeroStats() {
  const base = CFG.heroes[state.heroMode];
  return {
    ...base,
    damage: Math.round(base.baseDamage * state.bonusDamageMult),
    attackCooldown: base.attackCooldown * state.bonusCooldownMult,
    projectileSpeed: base.projectileSpeed * state.bonusProjSpeedMult
  };
}

function getKillTolerance() {
  return CFG.lastHit.killWindowTolerance + state.bonusKillTolerance;
}

function switchHeroMode() {
  if (state.paused || state.gameOver) return;
  state.heroMode = state.heroMode === "ranged" ? "melee" : "ranged";
  const isMelee = state.heroMode === "melee";
  sound.playSwitchHero(isMelee);
  updateHeroButtonUI();

  const stats = getCurrentHeroStats();
  addFloatingText(
    state.player.x,
    state.player.y - 34,
    `切换：${stats.name} (攻击 ${stats.damage})`,
    stats.color,
    15
  );
}

function updateHeroButtonUI() {
  const isMelee = state.heroMode === "melee";
  heroSwitchBtn.textContent = isMelee ? "形态：近战剑客 [Q]" : "形态：远程射手 [Q]";
  heroSwitchBtn.className = `top-btn ${isMelee ? "melee-active" : "ranged-active"}`;
}

function spawnWave(waveNum) {
  state.enemies = [];
  state.projectiles = [];
  state.harasserShots = [];
  state.waveTransitioning = false;

  const hpMult = Math.pow(CFG.waves.hpGrowthPerWave, waveNum - 1);
  const hasCannon = waveNum % 3 === 0;

  for (let i = 0; i < 3; i++) {
    const maxHp = Math.round(115 * hpMult);
    state.enemies.push({
      id: `m_${waveNum}_${i}`,
      type: "melee",
      x: 470 + (i % 2) * 18,
      y: 165 + i * 95,
      radius: 20,
      hp: maxHp,
      maxHp,
      gold: CFG.lastHit.goldMelee,
      color: "#ef4444"
    });
  }

  for (let i = 0; i < 2; i++) {
    const maxHp = Math.round(82 * hpMult);
    state.enemies.push({
      id: `r_${waveNum}_${i}`,
      type: "ranged",
      x: 595,
      y: 205 + i * 115,
      radius: 17,
      hp: maxHp,
      maxHp,
      gold: CFG.lastHit.goldRanged,
      color: "#a855f7"
    });
  }

  if (hasCannon) {
    const maxHp = Math.round(210 * hpMult);
    state.enemies.push({
      id: `c_${waveNum}`,
      type: "cannon",
      x: 535,
      y: 262,
      radius: 25,
      hp: maxHp,
      maxHp,
      gold: CFG.lastHit.goldCannon,
      color: "#f97316"
    });
  }

  state.harasser.active = waveNum >= CFG.harasser.enabledFromWave;
  state.harasser.stealTimer = 1.6;
  autoSelectBestTarget();
}

function autoSelectBestTarget() {
  if (state.enemies.length === 0) {
    state.selectedTargetId = null;
    return;
  }
  const existing = state.enemies.find((e) => e.id === state.selectedTargetId);
  if (existing && existing.hp > 0) return;

  let best = state.enemies[0];
  for (const e of state.enemies) {
    if (e.hp < best.hp) best = e;
  }
  state.selectedTargetId = best.id;
}

function triggerPlayerAttack() {
  if (state.paused || state.gameOver || state.waveTransitioning) return;
  const p = state.player;
  if (p.cdTimer > 0 || p.windupTimer > 0) return;

  autoSelectBestTarget();
  const target = state.enemies.find((e) => e.id === state.selectedTargetId);
  if (!target) return;

  const stats = getCurrentHeroStats();
  const dist = Math.hypot(target.x - p.x, target.y - p.y);

  if (dist > stats.attackRange + target.radius) {
    addFloatingText(p.x, p.y - 30, "距离太远，靠近再砍！", "#fbbf24", 14);
    sound.playMissed();
    return;
  }

  p.windupTimer = stats.windupTime;
  p.pendingTargetId = target.id;
}

function resolveAttackHit(target, damage, isCrit) {
  const effectiveHp = target.hp - getKillTolerance();
  target.hp -= damage;

  if (target.hp <= 0 || effectiveHp <= damage) {
    target.hp = 0;
    state.streak += 1;
    state.maxStreak = Math.max(state.maxStreak, state.streak);
    state.lastHitCount += 1;

    const streakBonus = Math.min(40, state.streak * CFG.lastHit.streakBonusStep);
    const earned = Math.round((target.gold + streakBonus) * state.goldMultiplier);
    state.gold += earned;

    state.hitstopTimer = CFG.lastHit.hitstopDuration;
    sound.playLastHitCoin(state.streak);
    spawnHitParticles(target.x, target.y, "#fbbf24", 12);
    addFloatingText(target.x, target.y - 24, `+${earned}G`, "#fbbf24", 19);
  } else {
    sound.playNormalHit();
    spawnHitParticles(target.x, target.y, "#cbd5e1", 5);
    addFloatingText(
      target.x,
      target.y - 18,
      isCrit ? `-${damage}!` : `-${damage}`,
      isCrit ? "#f87171" : "#e2e8f0",
      14
    );
  }
}

function executeAttack(target) {
  const p = state.player;
  const stats = getCurrentHeroStats();
  const isCrit = Math.random() < stats.critChance;
  const dmg = Math.round(stats.damage * (isCrit ? stats.critMultiplier : 1));

  p.cdTimer = stats.attackCooldown;

  if (stats.projectileSpeed === 0) {
    sound.playMeleeSlash();
    const angle = Math.atan2(target.y - p.y, target.x - p.x);
    state.slashEffects.push({
      x: p.x,
      y: p.y,
      angle,
      radius: stats.attackRange * 0.85,
      life: 0.18,
      maxLife: 0.18,
      isCrit
    });
    resolveAttackHit(target, dmg, isCrit);
  } else {
    sound.playRangedShoot();
    state.projectiles.push({
      x: p.x + 16,
      y: p.y - 6,
      targetId: target.id,
      speed: stats.projectileSpeed,
      damage: dmg,
      isCrit
    });
  }
}

function openPerkSelection() {
  state.paused = true;
  sound.playLevelUp();
  perkCards.innerHTML = "";

  const shuffled = [...CFG.perks].sort(() => Math.random() - 0.5).slice(0, 3);
  shuffled.forEach((perk) => {
    const card = document.createElement("div");
    card.className = "perk-card";
    card.innerHTML = `<h3>${perk.title}</h3><p>${perk.desc}</p>`;
    card.onclick = () => {
      perk.apply(state);
      perkOverlay.classList.remove("active");
      state.paused = false;
      advanceWave();
    };
    perkCards.appendChild(card);
  });

  perkOverlay.classList.add("active");
}

function advanceWave() {
  if (state.wave >= CFG.waves.totalWaves) {
    finishGame();
    return;
  }
  state.wave += 1;
  spawnWave(state.wave);
  addFloatingText(CFG.canvas.width / 2, 110, `第 ${state.wave} 波兵线抵达！`, "#38bdf8", 20);
  updateHud();
}

function finishGame() {
  state.gameOver = true;
  const totalAttempted = state.lastHitCount + state.missedCount;
  const rate = totalAttempted > 0 ? Math.round((state.lastHitCount / totalAttempted) * 100) : 100;
  endTitle.textContent = "全波次清空！补刀挑战完成";
  endStats.textContent = `总金币：${state.gold}  |  补刀率：${rate}%（成功 ${state.lastHitCount} / 漏刀 ${state.missedCount}）  |  最高连击：${state.maxStreak}`;
  endOverlay.classList.add("active");
}

function addFloatingText(x, y, text, color = "#fff", size = 16) {
  state.floatingTexts.push({ x, y, text, color, size, life: 0.9, maxLife: 0.9 });
}

function spawnHitParticles(x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const speed = 70 + Math.random() * 110;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 3 + Math.random() * 2.5,
      color,
      life: 0.35
    });
  }
}

function updateHud() {
  hudWave.textContent = `波次 ${state.wave} / ${CFG.waves.totalWaves}`;
  hudRemain.textContent = `本波剩余 ${state.enemies.length}`;
  hudGold.textContent = `金币 ${state.gold}`;
  hudStreak.textContent = `连击 ${state.streak}`;
}

function update(dt) {
  if (state.paused || state.gameOver) return;

  if (state.hitstopTimer > 0) {
    state.hitstopTimer -= dt;
    return;
  }

  const p = state.player;
  const stats = getCurrentHeroStats();
  if (p.cdTimer > 0) p.cdTimer = Math.max(0, p.cdTimer - dt);

  // 玩家走位
  let moveX = 0;
  let moveY = 0;
  if (keys["KeyW"] || keys["ArrowUp"]) moveY -= 1;
  if (keys["KeyS"] || keys["ArrowDown"]) moveY += 1;
  if (keys["KeyA"] || keys["ArrowLeft"]) moveX -= 1;
  if (keys["KeyD"] || keys["ArrowRight"]) moveX += 1;
  if (moveX !== 0 || moveY !== 0) {
    const len = Math.hypot(moveX, moveY);
    p.x += (moveX / len) * stats.moveSpeed * dt;
    p.y += (moveY / len) * stats.moveSpeed * dt;
  }
  p.x = Math.max(60, Math.min(620, p.x));
  p.y = Math.max(90, Math.min(435, p.y));

  // 前摇结算
  if (p.windupTimer > 0) {
    p.windupTimer -= dt;
    if (p.windupTimer <= 0) {
      const target = state.enemies.find((e) => e.id === p.pendingTargetId);
      if (target && target.hp > 0) {
        executeAttack(target);
      }
      p.pendingTargetId = null;
    }
  }

  // 玩家弹道飞行
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const proj = state.projectiles[i];
    const target = state.enemies.find((e) => e.id === proj.targetId);

    if (!target || target.hp <= 0) {
      state.projectiles.splice(i, 1);
      continue;
    }

    const dx = target.x - proj.x;
    const dy = target.y - proj.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= proj.speed * dt + target.radius * 0.6) {
      resolveAttackHit(target, proj.damage, proj.isCrit);
      state.projectiles.splice(i, 1);
    } else {
      proj.x += (dx / dist) * proj.speed * dt;
      proj.y += (dy / dist) * proj.speed * dt;
    }
  }

  // 己方小兵周期性压血线
  state.allyAttackTimer += dt;
  if (state.allyAttackTimer >= CFG.waves.allyFireInterval && state.enemies.length > 0) {
    state.allyAttackTimer = 0;
    const sorted = [...state.enemies].sort((a, b) => a.hp - b.hp);
    const focusTarget = sorted[0];
    if (focusTarget) {
      const allyDmg = Math.round(CFG.waves.allyBaseDamage * (1 + (state.wave - 1) * 0.08));
      focusTarget.hp -= allyDmg;
      spawnHitParticles(focusTarget.x - 10, focusTarget.y, "#60a5fa", 4);

      if (focusTarget.hp <= 0) {
        focusTarget.hp = 0;
        state.streak = 0;
        state.missedCount += 1;
        sound.playMissed();
        addFloatingText(focusTarget.x, focusTarget.y - 22, "被兵抢了!", "#94a3b8", 15);
      }
    }
  }

  // 纯干扰型对手 AI：游走靠近残血兵、放干扰球打乱血线或抢尾刀（绝不攻击玩家）
  if (state.harasser.active && state.enemies.length > 0) {
    const h = state.harasser;
    const lowestEnemy = [...state.enemies].sort((a, b) => a.hp - b.hp)[0];

    if (lowestEnemy) {
      const desiredX = Math.max(CFG.harasser.minX, Math.min(CFG.harasser.maxX, lowestEnemy.x + 36));
      const desiredY = Math.max(CFG.harasser.minY, Math.min(CFG.harasser.maxY, lowestEnemy.y));
      const dx = desiredX - h.x;
      const dy = desiredY - h.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        h.x += (dx / dist) * CFG.harasser.moveSpeed * dt;
        h.y += (dy / dist) * CFG.harasser.moveSpeed * dt;
      }

      h.stealTimer -= dt;
      if (h.stealTimer <= 0) {
        h.stealTimer = CFG.harasser.stealCooldown;
        state.harasserShots.push({
          x: h.x - 12,
          y: h.y,
          targetId: lowestEnemy.id,
          speed: 440,
          damage: CFG.harasser.stealDamage
        });
      }
    }
  }

  // 干扰对手弹道结算（仅干扰小兵血量，不伤玩家）
  for (let i = state.harasserShots.length - 1; i >= 0; i--) {
    const shot = state.harasserShots[i];
    const target = state.enemies.find((e) => e.id === shot.targetId);
    if (!target || target.hp <= 0) {
      state.harasserShots.splice(i, 1);
      continue;
    }

    const dx = target.x - shot.x;
    const dy = target.y - shot.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= shot.speed * dt + target.radius * 0.6) {
      target.hp -= shot.damage;
      spawnHitParticles(target.x, target.y, "#f43f5e", 5);
      if (target.hp <= 0) {
        target.hp = 0;
        state.streak = 0;
        state.missedCount += 1;
        state.stolenByHarasserCount += 1;
        sound.playMissed();
        addFloatingText(target.x, target.y - 22, "被干扰抢了!", "#fb7185", 15);
      } else {
        addFloatingText(target.x, target.y - 16, `干扰 -${shot.damage}`, "#fda4af", 13);
      }
      state.harasserShots.splice(i, 1);
    } else {
      shot.x += (dx / dist) * shot.speed * dt;
      shot.y += (dy / dist) * shot.speed * dt;
    }
  }

  // 清理已阵亡小兵并刷新目标
  const beforeCount = state.enemies.length;
  state.enemies = state.enemies.filter((e) => e.hp > 0);
  if (state.enemies.length !== beforeCount) {
    autoSelectBestTarget();
  }

  // 刀光、飘字与粒子更新
  for (let i = state.slashEffects.length - 1; i >= 0; i--) {
    state.slashEffects[i].life -= dt;
    if (state.slashEffects[i].life <= 0) state.slashEffects.splice(i, 1);
  }
  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    ft.y -= 28 * dt;
    ft.life -= dt;
    if (ft.life <= 0) state.floatingTexts.splice(i, 1);
  }
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }

  // 只有当前波小兵全部清空（且场上无在途弹道）才进入下一波
  if (
    state.enemies.length === 0 &&
    state.projectiles.length === 0 &&
    state.harasserShots.length === 0 &&
    !state.waveTransitioning
  ) {
    state.waveTransitioning = true;
    if (state.wave % CFG.waves.perkEveryWaves === 0 && state.wave < CFG.waves.totalWaves) {
      openPerkSelection();
    } else {
      advanceWave();
    }
  }

  updateHud();
}

function render() {
  const { width, height } = CFG.canvas;
  const stats = getCurrentHeroStats();
  ctx.clearRect(0, 0, width, height);

  // 1. 战场背景
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#263449";
  ctx.fillRect(40, 75, width - 80, height - 135);

  ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(430, 75);
  ctx.lineTo(430, height - 60);
  ctx.stroke();
  ctx.setLineDash([]);

  // 2. 己方远程辅助小兵
  [185, 345].forEach((ay) => {
    ctx.beginPath();
    ctx.arc(365, ay, 14, 0, Math.PI * 2);
    ctx.fillStyle = "#3b82f6";
    ctx.fill();
    ctx.strokeStyle = "#93c5fd";
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // 3. 玩家英雄
  const p = state.player;
  if (state.heroMode === "melee") {
    ctx.beginPath();
    ctx.arc(p.x, p.y, stats.attackRange, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(245, 158, 11, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (p.cdTimer > 0) {
    const ratio = p.cdTimer / stats.attackCooldown;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - ratio));
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.fillStyle = stats.color;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = stats.strokeColor;
  ctx.stroke();

  // 4. 纯干扰型对手（不攻击玩家）
  if (state.harasser.active) {
    const h = state.harasser;
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#e11d48";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#fda4af";
    ctx.stroke();

    ctx.fillStyle = "#fda4af";
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("干扰对手", h.x, h.y - 30);
  }

  // 5. 敌方小兵与动态斩杀线
  const killThreshold = stats.damage + getKillTolerance();
  state.enemies.forEach((e) => {
    const isSelected = e.id === state.selectedTargetId;
    const isKillable = e.hp <= killThreshold;

    if (isSelected) {
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius + 6, 0, Math.PI * 2);
      ctx.strokeStyle = isKillable ? "#fbbf24" : "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
    ctx.fillStyle = e.color;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isKillable ? "#fde047" : "#1e293b";
    ctx.stroke();

    const barW = e.type === "cannon" ? 64 : 50;
    const barH = 8;
    const barX = e.x - barW / 2;
    const barY = e.y - e.radius - 16;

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

  // 6. 近战刀光
  state.slashEffects.forEach((sl) => {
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

  // 7. 玩家弹道与干扰对手弹道
  state.projectiles.forEach((proj) => {
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.isCrit ? 7 : 5, 0, Math.PI * 2);
    ctx.fillStyle = proj.isCrit ? "#facc15" : "#38bdf8";
    ctx.fill();
  });

  state.harasserShots.forEach((shot) => {
    ctx.beginPath();
    ctx.arc(shot.x, shot.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = "#fb7185";
    ctx.fill();
  });

  // 8. 粒子与飘字
  state.particles.forEach((pt) => {
    ctx.globalAlpha = Math.max(0, pt.life / 0.35);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
    ctx.fillStyle = pt.color;
    ctx.fill();
    ctx.globalAlpha = 1;
  });

  state.floatingTexts.forEach((ft) => {
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.font = `bold ${ft.size}px sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.globalAlpha = 1;
  });
}

function getCanvasCoords(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * CFG.canvas.width,
    y: ((clientY - rect.top) / rect.height) * CFG.canvas.height
  };
}

canvas.addEventListener("pointerdown", (e) => {
  sound.ensureContext();
  const pos = getCanvasCoords(e.clientX, e.clientY);

  for (const enemy of state.enemies) {
    if (Math.hypot(pos.x - enemy.x, pos.y - enemy.y) <= enemy.radius + 14) {
      state.selectedTargetId = enemy.id;
      return;
    }
  }

  pointerDragging = true;
  dragOffset.x = state.player.x - pos.x;
  dragOffset.y = state.player.y - pos.y;
});

canvas.addEventListener("pointermove", (e) => {
  if (!pointerDragging) return;
  const pos = getCanvasCoords(e.clientX, e.clientY);
  state.player.x = pos.x + dragOffset.x;
  state.player.y = pos.y + dragOffset.y;
});

window.addEventListener("pointerup", () => {
  pointerDragging = false;
});

window.addEventListener("keydown", (e) => {
  keys[e.code] = true;
  if (e.code === "Space") {
    e.preventDefault();
    triggerPlayerAttack();
  } else if (e.code === "KeyQ") {
    switchHeroMode();
  }
});

window.addEventListener("keyup", (e) => {
  keys[e.code] = false;
});

heroSwitchBtn.addEventListener("click", switchHeroMode);
muteBtn.addEventListener("click", () => {
  const muted = sound.toggleMute();
  muteBtn.textContent = muted ? "音效：关" : "音效：开";
});
attackBtn.addEventListener("click", triggerPlayerAttack);
restartBtn.addEventListener("click", initGame);

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  update(dt);
  render();
  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);