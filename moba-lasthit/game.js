import { GAME_CONFIG as CFG } from "./config.js";
import { sound } from "./audio.js";
import { InputController } from "./input.js";
import { renderGame } from "./render.js";

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const hudWave = document.getElementById("hudWave");
const hudRemain = document.getElementById("hudRemain");
const hudHarassers = document.getElementById("hudHarassers");
const hudGold = document.getElementById("hudGold");
const hudStreak = document.getElementById("hudStreak");
const heroSwitchBtn = document.getElementById("heroSwitchBtn");
const jumpPopover = document.getElementById("jumpPopover");
const jumpWaveInput = document.getElementById("jumpWaveInput");
const skillBar = document.getElementById("skillBar");
const perkOverlay = document.getElementById("perkOverlay");
const perkOverlayTitle = document.getElementById("perkOverlayTitle");
const perkOverlaySub = document.getElementById("perkOverlaySub");
const perkCards = document.getElementById("perkCards");
const endOverlay = document.getElementById("endOverlay");
const endTitle = document.getElementById("endTitle");
const endStats = document.getElementById("endStats");

let state = {};

// 适配 640x640 正方形战场的玩家移动边界
const MOVE_BOUNDS = {
  minX: 52,
  maxX: 460,
  minY: 56,
  maxY: 584
};

function clampPlayerPos(x, y) {
  return {
    x: Math.max(MOVE_BOUNDS.minX, Math.min(MOVE_BOUNDS.maxX, x)),
    y: Math.max(MOVE_BOUNDS.minY, Math.min(MOVE_BOUNDS.maxY, y))
  };
}

function closeJumpPopover() {
  jumpPopover?.classList.remove("active");
}

function toggleJumpPopover() {
  if (!jumpPopover) return;
  const nextActive = !jumpPopover.classList.contains("active");
  jumpPopover.classList.toggle("active", nextActive);
  if (nextActive && jumpWaveInput) {
    jumpWaveInput.value = String(Math.min(CFG.waves.totalWaves, (state.wave || 1) + 1));
    jumpWaveInput.focus();
    jumpWaveInput.select();
  }
}

function skipToNextWave() {
  if (state.gameOver) return;
  closeJumpPopover();
  perkOverlay.classList.remove("active");
  state.paused = false;
  state.waveTransitioning = false;

  if (state.wave >= CFG.waves.totalWaves) {
    finishGame();
    return;
  }
  jumpToWave(state.wave + 1);
}

function jumpToWave(rawWave) {
  closeJumpPopover();
  perkOverlay.classList.remove("active");
  state.paused = false;
  state.gameOver = false;
  state.waveTransitioning = false;
  endOverlay.classList.remove("active");

  const parsed = Number.isFinite(rawWave) ? rawWave : 1;
  const targetWave = Math.max(1, Math.min(CFG.waves.totalWaves, Math.floor(parsed)));

  state.wave = targetWave;
  state.player.windupTimer = 0;
  state.player.pendingTargetId = null;
  state.slashEffects = [];
  state.aoeRings = [];
  state.particles = [];

  spawnWave(state.wave);
  addFloatingText(
    CFG.canvas.width / 2,
    80,
    `⚡ 已跳转至第 ${state.wave} 波（抢刀手 ${state.harassers.length} 名）`,
    "#fbbf24",
    18
  );
  updateHud();
}

const input = new InputController(canvas, {
  onClickEnemyAt: (x, y) => {
    if (state.paused || state.gameOver) return false;
    for (const enemy of state.enemies) {
      if (Math.hypot(x - enemy.x, y - enemy.y) <= enemy.radius + 14) {
        state.selectedTargetId = enemy.id;
        state.player.moveTarget = null;
        triggerPlayerAttack(enemy.id);
        return true;
      }
    }
    return false;
  },
  onHoldMove: (x, y) => {
    if (state.paused || state.gameOver) return;
    const clamped = clampPlayerPos(x, y);
    state.player.isHoldingMove = true;
    state.player.moveTarget = clamped;
  },
  onReleaseMove: () => {
    state.player.isHoldingMove = false;
  },
  onMoveTo: (x, y) => {
    if (state.paused || state.gameOver) return;
    state.player.moveTarget = clampPlayerPos(x, y);
  },
  onAttack: () => triggerPlayerAttack(),
  onSwitchHero: () => switchHeroMode(),
  onUseSkill: (slotIndex) => useActiveSkill(slotIndex),
  onSkipNextWave: () => skipToNextWave(),
  onToggleJumpPopover: () => toggleJumpPopover(),
  onJumpToWave: (targetWave) => jumpToWave(targetWave),
  onCloseJumpPopover: () => closeJumpPopover(),
  onRestart: () => initGame()
});

function initGame() {
  closeJumpPopover();
  state = {
    wave: 1,
    paused: false,
    gameOver: false,
    waveTransitioning: false,
    hitstopTimer: 0,
    freezeTimer: 0,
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
    equippedSkills: [],
    player: {
      x: CFG.player.startX,
      y: CFG.player.startY,
      radius: CFG.player.radius,
      cdTimer: 0,
      windupTimer: 0,
      pendingTargetId: null,
      moveTarget: null,
      isHoldingMove: false,
    },
    enemies: [],
    harassers: [],
    projectiles: [],
    harasserShots: [],
    slashEffects: [],
    aoeRings: [],
    floatingTexts: [],
    particles: [],
    selectedTargetId: null,
    allyAttackTimer: 0
  };

  endOverlay.classList.remove("active");
  perkOverlay.classList.remove("active");
  updateHeroButtonUI();
  renderSkillBar();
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

function isPlayerMoving() {
  const p = state.player;
  const moveVec = input.getMoveVector();
  const hasKeyboardMove = moveVec.x !== 0 || moveVec.y !== 0;
  const hasPointerMove = Boolean(p.isHoldingMove || p.moveTarget);
  return hasKeyboardMove || hasPointerMove;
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

function renderSkillBar() {
  skillBar.innerHTML = "";
  for (let i = 0; i < 3; i++) {
    const skill = state.equippedSkills[i];
    const slot = document.createElement("div");

    if (!skill) {
      slot.className = "skill-slot empty";
      slot.innerHTML = `
        <span class="skill-key">${i + 1}</span>
        <span class="skill-icon">🔒</span>
        <span class="skill-name">第${(i + 1) * 6}波解锁</span>
      `;
    } else {
      const isReady = skill.cdTimer <= 0;
      slot.className = `skill-slot ${isReady ? "ready" : ""}`;
      slot.innerHTML = `
        <span class="skill-key">${i + 1}</span>
        <span class="skill-lv">Lv.${skill.level}</span>
        <span class="skill-icon">${skill.icon}</span>
        <span class="skill-name">${skill.name}</span>
        ${!isReady ? `<div class="skill-cd-mask">${skill.cdTimer.toFixed(1)}</div>` : ""}
      `;
      slot.onclick = () => {
        sound.ensureContext();
        useActiveSkill(i);
      };
    }

    skillBar.appendChild(slot);
  }
}

function useActiveSkill(slotIndex) {
  if (state.paused || state.gameOver || state.waveTransitioning) return;
  const skill = state.equippedSkills[slotIndex];
  if (!skill) return;

  if (skill.cdTimer > 0) {
    addFloatingText(state.player.x, state.player.y - 30, "技能冷却中", "#94a3b8", 13);
    return;
  }

  const stats = getCurrentHeroStats();
  const isUpgraded = skill.level >= 2;

  if (skill.id === "execute_blade") {
    autoSelectBestTarget();
    const target = state.enemies.find((e) => e.id === state.selectedTargetId);
    if (!target) return;

    sound.playActiveSkill();
    const mult = isUpgraded ? 2.3 : 1.8;
    const dmg = Math.round(stats.damage * mult);
    skill.cdTimer = skill.maxCooldown;

    state.slashEffects.push({
      x: target.x,
      y: target.y,
      angle: 0,
      radius: 34,
      life: 0.25,
      maxLife: 0.25,
      isCrit: true
    });

    const killed = resolveAttackHit(target, dmg, true, 15);
    if (killed) {
      skill.cdTimer = skill.maxCooldown * 0.5;
      addFloatingText(state.player.x, state.player.y - 38, "处决成功！冷却减半", "#38bdf8", 14);
    }
  } else if (skill.id === "whirlwind_slash") {
    if (state.enemies.length === 0) return;

    sound.playActiveSkill();
    const mult = isUpgraded ? 1.5 : 1.15;
    const dmg = Math.round(stats.damage * mult);
    skill.cdTimer = skill.maxCooldown;

    state.aoeRings.push({
      x: 420,
      y: 320,
      radius: 20,
      maxRadius: 260,
      life: 0.35,
      maxLife: 0.35
    });

    [...state.enemies].forEach((enemy) => {
      if (enemy.hp > 0) {
        resolveAttackHit(enemy, dmg, false);
      }
    });
  } else if (skill.id === "time_freeze") {
    sound.playActiveSkill();
    const duration = isUpgraded ? 5.0 : 3.5;
    state.freezeTimer = duration;
    skill.cdTimer = skill.maxCooldown;
    addFloatingText(CFG.canvas.width / 2, 95, `⏳ 时间凝滞！抢刀手冻结 ${duration} 秒`, "#38bdf8", 17);
  } else if (skill.id === "midas_touch") {
    if (state.enemies.length === 0) return;
    sound.playActiveSkill();
    skill.cdTimer = skill.maxCooldown;

    const sorted = [...state.enemies].sort((a, b) => a.hp - b.hp);
    const target = sorted[0];
    const goldMult = isUpgraded ? 2.5 : 2.0;

    if (target.type === "siege") {
      resolveAttackHit(target, 260, true);
    } else {
      const killDmg = target.hp + 999;
      resolveAttackHit(target, killDmg, true, 0, goldMult);
      addFloatingText(target.x, target.y - 44, "💰 点金双倍赏金！", "#fde047", 15);
    }
  }

  renderSkillBar();
}

// 按 640x640 正方形战场排列敌方兵线阵列
function buildWaveMonsters(waveNum, hpMult) {
  const list = [];

  // 1. 近战兵（前排 x ≈ 355）
  const meleeCount = waveNum >= 12 ? 5 : waveNum >= 5 ? 4 : 3;
  for (let i = 0; i < meleeCount; i++) {
    const maxHp = Math.round(115 * hpMult);
    const spreadY = meleeCount <= 3 ? 170 + i * 150 : 110 + i * 105;
    list.push({
      id: `m_${waveNum}_${i}`,
      type: "melee",
      x: 350 + (i % 2) * 18,
      y: spreadY,
      radius: 19,
      hp: maxHp,
      maxHp,
      gold: CFG.lastHit.goldMelee,
      color: "#ef4444"
    });
  }

  // 2. 远程兵（后排 x ≈ 475）
  const rangedCount = waveNum >= 14 ? 4 : waveNum >= 7 ? 3 : 2;
  for (let i = 0; i < rangedCount; i++) {
    const maxHp = Math.round(84 * hpMult);
    const spreadY = rangedCount <= 2 ? 235 + i * 170 : 145 + i * 116;
    list.push({
      id: `r_${waveNum}_${i}`,
      type: "ranged",
      x: 470 + (i % 2) * 16,
      y: spreadY,
      radius: 16,
      hp: maxHp,
      maxHp,
      gold: CFG.lastHit.goldRanged,
      color: "#a855f7"
    });
  }

  // 3. 炮车（中排 x = 415）
  if (waveNum >= 3 && (waveNum % 3 === 0 || waveNum >= 9)) {
    const cannonCount = waveNum >= 15 ? 2 : 1;
    for (let i = 0; i < cannonCount; i++) {
      const maxHp = Math.round(215 * hpMult);
      list.push({
        id: `c_${waveNum}_${i}`,
        type: "cannon",
        x: 415,
        y: cannonCount === 1 ? 320 : 235 + i * 170,
        radius: 24,
        hp: maxHp,
        maxHp,
        gold: CFG.lastHit.goldCannon,
        color: "#f97316"
      });
    }
  }

  // 4. 攻城巨怪（后阵中央 x = 535）
  if (waveNum >= 8 && waveNum % 4 === 0) {
    const maxHp = Math.round(320 * hpMult);
    list.push({
      id: `s_${waveNum}`,
      type: "siege",
      x: 535,
      y: 320,
      radius: 28,
      hp: maxHp,
      maxHp,
      gold: CFG.lastHit.goldSiege,
      color: "#ec4899"
    });
  }

  return list;
}

// 适配 640x640 右侧抢刀手初始站位
function spawnHarassersForWave(waveNum) {
  const count = CFG.harasser.countByWave(waveNum);
  const presetPositions = [
    { x: 455, y: 155 },
    { x: 515, y: 320 },
    { x: 455, y: 485 },
    { x: 550, y: 235 }
  ];
  const harasserThemes = [
    { color: "#d946ef", strokeColor: "#f5d0fe", labelColor: "#f0abfc" },
    { color: "#06b6d4", strokeColor: "#a5f3fc", labelColor: "#67e8f9" },
    { color: "#eab308", strokeColor: "#fef08a", labelColor: "#fde047" },
    { color: "#f43f5e", strokeColor: "#fecdd3", labelColor: "#fda4af" }
  ];

  const list = [];
  for (let i = 0; i < count; i++) {
    const pos = presetPositions[i % presetPositions.length];
    const theme = harasserThemes[i % harasserThemes.length];
    list.push({
      id: `h_${waveNum}_${i}`,
      label: `抢刀手#${i + 1}`,
      x: pos.x,
      y: pos.y,
      radius: 20,
      color: theme.color,
      strokeColor: theme.strokeColor,
      labelColor: theme.labelColor,
      stealTimer: 1.2 + i * 0.65,
      stealCooldown: Math.max(1.6, CFG.harasser.stealCooldown - (count - 1) * 0.15)
    });
  }
  return list;
}

function spawnWave(waveNum) {
  state.projectiles = [];
  state.harasserShots = [];
  state.waveTransitioning = false;

  const hpMult = Math.pow(CFG.waves.hpGrowthPerWave, waveNum - 1);
  state.enemies = buildWaveMonsters(waveNum, hpMult);
  state.harassers = spawnHarassersForWave(waveNum);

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

function findAnyTargetInRange(attackRange) {
  const p = state.player;
  const inRange = state.enemies.filter((e) => {
    if (e.hp <= 0) return false;
    const dist = Math.hypot(e.x - p.x, e.y - p.y);
    return dist <= attackRange + e.radius;
  });

  if (inRange.length === 0) return null;

  const selected = inRange.find((e) => e.id === state.selectedTargetId);
  if (selected) return selected;

  return inRange[0];
}

function findBestTargetInRange(attackRange) {
  const p = state.player;
  const inRange = state.enemies.filter((e) => {
    if (e.hp <= 0) return false;
    const dist = Math.hypot(e.x - p.x, e.y - p.y);
    return dist <= attackRange + e.radius;
  });

  if (inRange.length === 0) return null;

  // 若当前选中的目标也在射程内，优先打当前选中的
  const selected = inRange.find((e) => e.id === state.selectedTargetId);
  if (selected) return selected;

  // 否则优先打血量最低的怪物（更贴近补刀逻辑）
  return [...inRange].sort((a, b) => a.hp - b.hp)[0];
}

function triggerPlayerAttack(forcedTargetId = null) {
  if (state.paused || state.gameOver || state.waveTransitioning) return;
  if (isPlayerMoving()) return;

  const p = state.player;
  if (p.cdTimer > 0 || p.windupTimer > 0) return;

  if (forcedTargetId) {
    state.selectedTargetId = forcedTargetId;
  } else {
    autoSelectBestTarget();
  }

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

function resolveAttackHit(target, damage, isCrit, extraFlatGold = 0, extraGoldMult = 1.0) {
  const effectiveHp = target.hp - getKillTolerance();
  target.hp -= damage;

  if (target.hp <= 0 || effectiveHp <= damage) {
    target.hp = 0;
    state.streak += 1;
    state.maxStreak = Math.max(state.maxStreak, state.streak);
    state.lastHitCount += 1;

    const streakBonus = Math.min(40, state.streak * CFG.lastHit.streakBonusStep);
    const earned = Math.round(
      (target.gold + streakBonus + extraFlatGold) * state.goldMultiplier * extraGoldMult
    );
    state.gold += earned;

    state.hitstopTimer = CFG.lastHit.hitstopDuration;
    sound.playLastHitCoin(state.streak);
    spawnHitParticles(target.x, target.y, "#fbbf24", 12);
    addFloatingText(target.x, target.y - 24, `+${earned}G`, "#fbbf24", 19);
    return true;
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
    return false;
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

function openPassivePerkSelection() {
  state.paused = true;
  sound.playLevelUp();
  perkOverlayTitle.textContent = "本波已清空！选择一项被动强化";
  perkOverlaySub.textContent = "提升全形态基础属性与补刀容错";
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

function openActiveSkillSelection() {
  state.paused = true;
  sound.playLevelUp();
  perkOverlayTitle.textContent = "领悟主动技能！选择一项装备至右下角技能栏";
  perkOverlaySub.textContent = "点击右下角技能图标或按数字键 1 / 2 / 3 释放";
  perkCards.innerHTML = "";

  const pool =
    state.equippedSkills.length >= 3
      ? CFG.activeSkills.filter((s) => state.equippedSkills.some((eq) => eq.id === s.id))
      : [...CFG.activeSkills];

  const shuffled = pool.sort(() => Math.random() - 0.5).slice(0, 3);
  shuffled.forEach((skillCfg) => {
    const existing = state.equippedSkills.find((s) => s.id === skillCfg.id);
    const card = document.createElement("div");
    card.className = "perk-card skill-card";

    if (existing) {
      card.innerHTML = `
        <h3>${skillCfg.icon} ${skillCfg.name} (升至 Lv.${existing.level + 1})</h3>
        <p>${skillCfg.upgradeDesc}</p>
      `;
    } else {
      card.innerHTML = `
        <h3>${skillCfg.icon} ${skillCfg.name} (冷却 ${skillCfg.baseCooldown}s)</h3>
        <p>${skillCfg.desc}</p>
      `;
    }

    card.onclick = () => {
      if (existing) {
        existing.level += 1;
        existing.maxCooldown = Math.max(2.5, existing.maxCooldown - 1.5);
        existing.cdTimer = 0;
      } else {
        state.equippedSkills.push({
          id: skillCfg.id,
          name: skillCfg.name,
          icon: skillCfg.icon,
          level: 1,
          maxCooldown: skillCfg.baseCooldown,
          cdTimer: 0
        });
      }

      renderSkillBar();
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
  const hCount = state.harassers.length;
  addFloatingText(
    CFG.canvas.width / 2,
    80,
    `第 ${state.wave} 波兵线抵达！（抢刀手 ${hCount} 名）`,
    "#38bdf8",
    18
  );
  updateHud();
}

function finishGame() {
  state.gameOver = true;
  const totalAttempted = state.lastHitCount + state.missedCount;
  const rate = totalAttempted > 0 ? Math.round((state.lastHitCount / totalAttempted) * 100) : 100;
  endTitle.textContent = "20 波全数清空！补刀大师";
  endStats.textContent = `总金币：${state.gold}  |  补刀率：${rate}%（成功 ${state.lastHitCount} / 被抢或漏刀 ${state.missedCount}）  |  最高连击：${state.maxStreak}`;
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
  hudRemain.textContent = `剩余 ${state.enemies.length}`;
  hudHarassers.textContent = `抢刀手 ${state.harassers.length}`;
  hudGold.textContent = `金币 ${state.gold}`;
  hudStreak.textContent = `连击 ${state.streak}`;
}

function update(dt) {
  if (state.paused || state.gameOver) return;

  if (state.hitstopTimer > 0) {
    state.hitstopTimer -= dt;
    return;
  }

  let skillCdChanged = false;
  state.equippedSkills.forEach((s) => {
    if (s.cdTimer > 0) {
      s.cdTimer = Math.max(0, s.cdTimer - dt);
      skillCdChanged = true;
    }
  });
  if (skillCdChanged) renderSkillBar();

  if (state.freezeTimer > 0) {
    state.freezeTimer = Math.max(0, state.freezeTimer - dt);
  }

  const p = state.player;
  const stats = getCurrentHeroStats();
  if (p.cdTimer > 0) p.cdTimer = Math.max(0, p.cdTimer - dt);

  const move = input.getMoveVector();
  if (move.x !== 0 || move.y !== 0) {
    p.moveTarget = null;
    p.isHoldingMove = false;
    p.windupTimer = 0;
    p.pendingTargetId = null;
    p.x += move.x * stats.moveSpeed * dt;
    p.y += move.y * stats.moveSpeed * dt;
  } else if (p.moveTarget) {
    p.windupTimer = 0;
    p.pendingTargetId = null;

    const dx = p.moveTarget.x - p.x;
    const dy = p.moveTarget.y - p.y;
    const dist = Math.hypot(dx, dy);
    const step = stats.moveSpeed * dt;

    if (dist <= step || dist < 2) {
      p.x = p.moveTarget.x;
      p.y = p.moveTarget.y;
      p.moveTarget = null;
      p.isHoldingMove = false;
    } else {
      p.x += (dx / dist) * step;
      p.y += (dy / dist) * step;
    }
  }

  const clamped = clampPlayerPos(p.x, p.y);
  p.x = clamped.x;
  p.y = clamped.y;

  // 停稳后自动攻击（移动中不攻击）
  if (!isPlayerMoving() && p.cdTimer <= 0 && p.windupTimer <= 0) {
    const target = findAnyTargetInRange(stats.attackRange);
    if (target) {
      triggerPlayerAttack(target.id);
    }
  }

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

  // 按住移动时，若射程内有目标且普攻就绪，自动攻击（不中断走位）
  if (p.isHoldingMove && p.cdTimer <= 0 && p.windupTimer <= 0) {
    const autoTarget = findBestTargetInRange(stats.attackRange);
    if (autoTarget) {
      state.selectedTargetId = autoTarget.id;
      triggerPlayerAttack(autoTarget.id);
    }
  }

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

  if (state.freezeTimer <= 0) {
    state.allyAttackTimer += dt;
    if (state.allyAttackTimer >= CFG.waves.allyFireInterval && state.enemies.length > 0) {
      state.allyAttackTimer = 0;
      const sorted = [...state.enemies].sort((a, b) => a.hp - b.hp);
      const focusTarget = sorted[0];
      if (focusTarget) {
        const allyDmg = Math.round(CFG.waves.allyBaseDamage * (1 + (state.wave - 1) * 0.06));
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

    if (state.harassers.length > 0 && state.enemies.length > 0) {
      const sortedByHp = [...state.enemies].sort((a, b) => a.hp - b.hp);

      state.harassers.forEach((h, idx) => {
        const targetMonster = sortedByHp[idx % sortedByHp.length] || sortedByHp[0];
        if (!targetMonster) return;

        const desiredX = Math.max(CFG.harasser.minX, Math.min(CFG.harasser.maxX, targetMonster.x + 36));
        const desiredY = Math.max(CFG.harasser.minY, Math.min(CFG.harasser.maxY, targetMonster.y));
        const dx = desiredX - h.x;
        const dy = desiredY - h.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 4) {
          h.x += (dx / dist) * CFG.harasser.moveSpeed * dt;
          h.y += (dy / dist) * CFG.harasser.moveSpeed * dt;
        }

        h.stealTimer -= dt;
        if (h.stealTimer <= 0) {
          h.stealTimer = h.stealCooldown;
          state.harasserShots.push({
            x: h.x - 12,
            y: h.y,
            targetId: targetMonster.id,
            speed: CFG.harasser.shotSpeed,
            damage: CFG.harasser.stealDamage
          });
        }
      });
    }
  }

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
        addFloatingText(target.x, target.y - 22, "被抢刀了!", "#fb7185", 15);
      } else {
        addFloatingText(target.x, target.y - 16, `抢血 -${shot.damage}`, "#fda4af", 13);
      }
      state.harasserShots.splice(i, 1);
    } else {
      shot.x += (dx / dist) * shot.speed * dt;
      shot.y += (dy / dist) * shot.speed * dt;
    }
  }

  const beforeCount = state.enemies.length;
  state.enemies = state.enemies.filter((e) => e.hp > 0);
  if (state.enemies.length !== beforeCount) {
    autoSelectBestTarget();
  }

  for (let i = state.slashEffects.length - 1; i >= 0; i--) {
    state.slashEffects[i].life -= dt;
    if (state.slashEffects[i].life <= 0) state.slashEffects.splice(i, 1);
  }
  for (let i = state.aoeRings.length - 1; i >= 0; i--) {
    const ring = state.aoeRings[i];
    ring.life -= dt;
    ring.radius = ring.maxRadius * (1 - ring.life / ring.maxLife);
    if (ring.life <= 0) state.aoeRings.splice(i, 1);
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

  if (
    state.enemies.length === 0 &&
    state.projectiles.length === 0 &&
    state.harasserShots.length === 0 &&
    !state.waveTransitioning
  ) {
    state.waveTransitioning = true;
    const skillWaves = CFG.waves?.skillWaves ?? [6, 12, 18];
    const perkWaves = CFG.waves?.perkWaves ?? [3, 9, 15];

    if (skillWaves.includes(state.wave)) {
      openActiveSkillSelection();
    } else if (perkWaves.includes(state.wave)) {
      openPassivePerkSelection();
    } else {
      advanceWave();
    }
  }

  updateHud();
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  update(dt);

  const stats = getCurrentHeroStats();
  const killThreshold = stats.damage + getKillTolerance();
  renderGame(ctx, state, stats, killThreshold);

  requestAnimationFrame(loop);
}

initGame();
requestAnimationFrame(loop);