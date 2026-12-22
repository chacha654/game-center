import { Renderer } from './renderer.js';
import { LEVELS, getLevelConfig } from './levels.js';

const SAVE_KEY = 'dq_sword_save_v1';

const btnContinue = document.getElementById('btn-continue');
const btnContinueStart = document.getElementById('btn-continue-start');
const saveStatus = document.getElementById('save-status');

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeSave(payload) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
}

function refreshStartSaveUI() {
  const save = loadSave();
  if (save && save.nextWave) {
    saveStatus.textContent = `存档已就绪：第 ${save.nextWave} 波${save.hasFlameSword ? ' · 已装备🔥炎之剑' : ''}`;
    btnContinueStart.classList.remove('hidden');
  } else {
    saveStatus.textContent = '';
    btnContinueStart.classList.add('hidden');
  }
}

function getSwordMultiplier() {
  return state.hasFlameSword ? 1.35 : 1;
}

// ============================================================
// 1. DOM & Renderer Setup
// ============================================================
const frame = document.getElementById('game-frame');
const canvas = document.getElementById('game-canvas');
const renderer = new Renderer(frame, canvas);

const startOverlay = document.getElementById('start-overlay');
const endOverlay = document.getElementById('end-overlay');
const endBadge = document.getElementById('end-badge');
const endTitle = document.getElementById('end-title');
const endDesc = document.getElementById('end-desc');
const btnStart = document.getElementById('btn-start');
const btnRetry = document.getElementById('btn-retry');
const btnShield = document.getElementById('btn-shield');
const btnSpecial = document.getElementById('btn-special');
const specialPct = document.getElementById('special-pct');

window.addEventListener('resize', () => renderer.resize());

// ============================================================
// 2. Web Audio API Synthesizer
// ============================================================
let audioCtx = null;

function initAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}

function playSound(type) {
  if (!audioCtx) return;
  const now = audioCtx.currentTime;

  try {
    if (type === 'whoosh') {
      const bufferSize = Math.floor(audioCtx.sampleRate * 0.14);
      const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const src = audioCtx.createBufferSource();
      src.buffer = buffer;
      const filter = audioCtx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(320, now + 0.14);
      filter.Q.value = 1.6;
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.14);
      src.connect(filter).connect(gain).connect(audioCtx.destination);
      src.start(now);
    } else if (type === 'slime') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.06);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.14);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (type === 'crit') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.16);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.17);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.18);

      const osc2 = audioCtx.createOscillator();
      const gain2 = audioCtx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(980, now);
      osc2.frequency.exponentialRampToValueAtTime(420, now + 0.12);
      gain2.gain.setValueAtTime(0.18, now);
      gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.13);
      osc2.connect(gain2).connect(audioCtx.destination);
      osc2.start(now);
      osc2.stop(now + 0.14);
    } else if (type === 'block') {
      [390, 610, 940].forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = idx === 0 ? 'square' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.85, now + 0.18);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.19);
      });
    } else if (type === 'parry') {
      [784, 1175, 1760, 2349].forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.04, now + 0.32);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
      });
    } else if (type === 'fireball') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.12);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.28);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.29);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
    } else if (type === 'special') {
      [196, 293.66, 392, 587.33].forEach((freq) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.35);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.56);
      });
    } else if (type === 'hurt') {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.22);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (type === 'fanfare') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const t = now + i * 0.09;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.16, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.36);
      });
    }
  } catch {
    // Ignore audio errors gracefully
  }
}

// ============================================================
// 3. Game State & Entities
// ============================================================
const state = {
  mode: 'START',
  time: 0,
  wave: 1,
  maxWaves: LEVELS.length, // 12 波
  hasFlameSword: false,
  nextWaveAfterRest: 7,
  waveClearTimer: 0,

  playerHp: 100,
  playerMaxHp: 100,
  playerDisplayHp: 100,
  special: 0,
  maxSpecial: 100,

  shieldRaised: false,
  shieldRaiseTime: 0,
  shieldRaiseAnim: 0,

  hitstopTimer: 0,
  shakeTime: 0,
  shakeIntensity: 0,
  flashAlpha: 0,
  flashColor: '#ffffff',

  specialAnimTimer: 0,
  bannerText: '',
  bannerTimer: 0,

  combo: 0,
  comboTimer: 0,

  enemies: [],
  fireballs: [],
  particles: [],
  floatingTexts: [],
  slashTrail: [],
  swordGhost: null,
};

let isPointerDown = false;
let pointerStart = null;
let pointerLast = null;
let pointerStartTime = 0;

function showBanner(text, duration) {
  state.bannerText = text;
  state.bannerTimer = duration;
}

function createEnemyFromConfig(cfg) {
  const isBoss = cfg.type === 'boss';
  const isSkeleton = cfg.type === 'skeleton';
  const isSlimeLike = cfg.type === 'slime' || cfg.type === 'metal_slime';

  return {
    type: cfg.type,
    name: cfg.name ?? (isBoss ? '镜之骑士' : isSkeleton ? '持盾骷髅兵' : '史莱姆'),
    slotX: cfg.slotX,
    slotY: cfg.slotY,
    hp: cfg.hp,
    maxHp: cfg.hp,
    displayHp: cfg.hp,
    radius: isBoss ? 74 : isSkeleton ? 62 : 42,
    phase: 'IDLE',
    timer: (cfg.idle ?? 1.6) + (cfg.delay ?? 0),
    idleDuration: cfg.idle ?? 1.6,
    telegraphDuration: cfg.telegraph ?? 0.8,
    attackDmg: cfg.attackDmg ?? (isBoss ? 26 : isSkeleton ? 18 : 12),
    fireballDmg: cfg.fireballDmg ?? 22,
    reflectDmg: cfg.reflectDmg ?? 65,
    specialDmg: cfg.specialDmg ?? 85,
    attackProgress: 0,
    flash: 0,
    hopPhase: Math.random() * Math.PI * 2,
    shieldSide: cfg.shieldSide ?? null,
    shieldSwitchTimer: 2.8 + Math.random() * 1.2,
    actionCounter: 0,
    hitOffsetX: 0,
    hitOffsetY: 0,
    deathTimer: 0,
    armorScale: cfg.type === 'metal_slime' ? 0.5 : 1,
    isSlimeLike,
  };
}

function spawnWave(waveNum) {
  const level = LEVELS[waveNum - 1];
  if (!level) return;
  state.wave = level.wave;
  state.enemies = level.enemies.map(createEnemyFromConfig);
  showBanner(level.banner, waveNum === LEVELS.length ? 1.9 : 1.6);
}

function addScreenShake(intensity, duration) {
  state.shakeIntensity = Math.max(state.shakeIntensity, intensity);
  state.shakeTime = Math.max(state.shakeTime, duration);
}

function addFlash(color, alpha) {
  state.flashColor = color;
  state.flashAlpha = alpha;
}

function addFloatingText(x, y, text, color = '#fff', size = 24, vy = -70) {
  state.floatingTexts.push({
    x,
    y,
    text,
    color,
    size,
    vy,
    life: 0.85,
    maxLife: 0.85,
    scale: 1.35,
  });
}

function spawnParticles(x, y, count, color, speed = 220, size = 5, gravity = 320) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd = speed * (0.35 + Math.random() * 0.85);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd - 40,
      size: size * (0.6 + Math.random() * 0.8),
      color,
      gravity,
      life: 0.35 + Math.random() * 0.35,
      maxLife: 0.7,
    });
  }
}

function gainSpecial(amount) {
  state.special = Math.min(state.maxSpecial, state.special + amount);
  updateControlsUI();
}

function updateControlsUI() {
  const pct = Math.floor((state.special / state.maxSpecial) * 100);
  specialPct.textContent = pct >= 100 ? '可释放!' : `${pct}%`;
  btnSpecial.classList.toggle('ready', state.special >= state.maxSpecial);
  btnShield.classList.toggle('active', state.shieldRaised);
}

// ============================================================
// 4. Combat Actions
// ============================================================
function setShield(raised) {
  if (state.mode !== 'PLAYING') {
    state.shieldRaised = false;
    updateControlsUI();
    return;
  }
  if (raised && !state.shieldRaised) {
    state.shieldRaised = true;
    state.shieldRaiseTime = state.time;
  } else if (!raised) {
    state.shieldRaised = false;
  }
  updateControlsUI();
}

function triggerSpecial() {
  if (state.mode !== 'PLAYING' || state.special < state.maxSpecial) return;
  initAudio();
  playSound('special');

  const isCrit = Boolean(state.hasFlameSword);
  state.special = 0;
  state.specialAnimTimer = 0.75;
  state.hitstopTimer = 0.08;
  addScreenShake(14, 0.55);
  addFlash('#ffaa33', 0.55);
  showBanner('🔥 炎之斩！', 1.1);

  for (const fb of state.fireballs) {
    fb.alive = false;
    spawnParticles(fb.x, fb.y, 12, '#ffae42', 260, 6, 120);
  }

  for (const e of state.enemies) {
    if (e.phase === 'DEAD') continue;
    const pos = renderer.getEnemyScreenPos(e, state.time);
    const baseDmg = isCrit ? (e.type === 'boss' ? 40 : 34) : e.isSlimeLike ? 24 : 20;
    const dmg = Math.max(4, Math.round(baseDmg * (e.armorScale ?? 1)));
    damageEnemy(e, dmg, true, pos.x, pos.y, '炎之斩!');
    spawnParticles(pos.x, pos.y, 26, '#ff6a00', 320, 7, 150);
    spawnParticles(pos.x, pos.y, 14, '#ffe97d', 240, 5, 80);
  }
  updateControlsUI();
}

function reflectFireball(fb) {
  fb.reflected = true;
  fb.speed = 1.65;
  playSound('parry');
  state.hitstopTimer = 0.07;
  addScreenShake(8, 0.2);
  addFlash('#ffdf73', 0.3);
  addFloatingText(fb.x, fb.y - 24, '反弹!', '#ffea75', 28);
  spawnParticles(fb.x, fb.y, 16, '#ffbb33', 280, 5, 100);
  gainSpecial(18);
}

function damageEnemy(enemy, dmg, isCrit, x, y, labelOverride) {
  enemy.hp = Math.max(0, enemy.hp - dmg);
  enemy.flash = 0.13;
  enemy.hitOffsetX = (Math.random() - 0.5) * 14;
  enemy.hitOffsetY = -8;

  if (enemy.type === 'slime' && !isCrit) {
    playSound('slime');
  } else {
    playSound('crit');
  }

  if (isCrit) {
    state.hitstopTimer = Math.max(state.hitstopTimer, 0.065);
    addScreenShake(8, 0.18);
    spawnParticles(x, y, 16, '#ffe57f', 260, 5, 220);
  } else {
    addScreenShake(4, 0.1);
    spawnParticles(x, y, 10, enemy.type === 'slime' ? '#6bc5ff' : '#ffffff', 180, 4, 240);
  }

  const label = labelOverride ? `${labelOverride} ${dmg}` : `${dmg}`;
  addFloatingText(x, y - enemy.radius * 0.65, label, isCrit ? '#ffe14d' : '#ffffff', isCrit ? 28 : 22);

  if (enemy.hp <= 0) {
    enemy.phase = 'DEAD';
    enemy.deathTimer = 0.5;
    spawnParticles(x, y, 28, enemy.type === 'slime' ? '#4db8ff' : '#ffcf5c', 280, 6, 260);
    gainSpecial(15);
    checkWaveClear();
  }
}

function performThrust(x, y) {
  if (state.mode !== 'PLAYING' || state.shieldRaised) return;
  playSound('whoosh');
  state.swordGhost = { type: 'thrust', x, y, life: 0.16, maxLife: 0.16 };

  for (const fb of state.fireballs) {
    if (!fb.alive || fb.reflected) continue;
    if (Math.hypot(x - fb.x, y - fb.y) < fb.radius + 46) {
      reflectFireball(fb);
      return;
    }
  }

  for (const e of state.enemies) {
    if (e.phase === 'DEAD') continue;
    const pos = renderer.getEnemyScreenPos(e, state.time);
    if (Math.hypot(x - pos.x, y - pos.y) < e.radius + 32) {
      if (e.type === 'skeleton' && e.phase !== 'STUNNED') {
        damageEnemy(e, 10, false, pos.x, pos.y);
        gainSpecial(4);
      } else {
        const isCrit = e.phase === 'STUNNED' || e.type === 'slime';
        const baseDmg = isCrit ? (e.type === 'boss' ? 40 : 34) : e.isSlimeLike ? 24 : 20;
        const dmg = Math.max(4, Math.round(baseDmg * (e.armorScale ?? 1)));
        damageEnemy(e, dmg, isCrit, pos.x, pos.y, e.type === 'slime' ? '弱点!' : undefined);
        gainSpecial(isCrit ? 10 : 6);
      }
      return;
    }
  }
}

function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function performSlash(x1, y1, x2, y2) {
  if (state.mode !== 'PLAYING' || state.shieldRaised) return;
  playSound('whoosh');

  const dx = x2 - x1;
  const dy = y2 - y1;
  const isVertical = Math.abs(dy) > Math.abs(dx) * 1.45;
  const swipeDir = isVertical ? 'VERTICAL' : dx > 0 ? 'RIGHT' : 'LEFT';

  for (const fb of state.fireballs) {
    if (!fb.alive || fb.reflected) continue;
    if (pointToSegmentDist(fb.x, fb.y, x1, y1, x2, y2) < fb.radius + 42) {
      reflectFireball(fb);
    }
  }

  let hitAny = false;
  for (const e of state.enemies) {
    if (e.phase === 'DEAD') continue;
    const pos = renderer.getEnemyScreenPos(e, state.time);
    if (pointToSegmentDist(pos.x, pos.y, x1, y1, x2, y2) < e.radius + 36) {
      hitAny = true;

      if (e.type === 'skeleton' && e.phase !== 'STUNNED' && e.shieldSide) {
        const hitShield =
          !isVertical &&
          ((e.shieldSide === 'LEFT' && swipeDir === 'RIGHT') ||
            (e.shieldSide === 'RIGHT' && swipeDir === 'LEFT'));

        if (hitShield) {
          playSound('block');
          e.hitOffsetX = swipeDir === 'RIGHT' ? 8 : -8;
          addScreenShake(6, 0.14);
          state.hitstopTimer = 0.05;
          spawnParticles(pos.x + (e.shieldSide === 'LEFT' ? -36 : 36), pos.y, 12, '#ffe066', 240, 4, 260);
          addFloatingText(pos.x, pos.y - e.radius - 8, '弹刀!', '#ffd24d', 24);
          continue;
        }
      }

      const isCrit = e.phase === 'STUNNED' || (e.type === 'skeleton' && isVertical);
      const baseDmg = isCrit ? (e.type === 'boss' ? 40 : 34) : e.isSlimeLike ? 24 : 20;
        const dmg = Math.max(4, Math.round(baseDmg * (e.armorScale ?? 1)));
      damageEnemy(e, dmg, isCrit, pos.x, pos.y, isCrit ? 'CRIT!' : undefined);
      gainSpecial(isCrit ? 12 : 8);
    }
  }

  if (hitAny) {
    state.combo++;
    state.comboTimer = 2.0;
  }
}

function resolveEnemyAttack(enemy, dmg) {
  const { width: W, height: H } = renderer;
  if (state.shieldRaised) {
    const timeSinceRaise = state.time - state.shieldRaiseTime;
    if (timeSinceRaise <= 0.34) {
      playSound('parry');
      state.hitstopTimer = 0.09;
      addScreenShake(11, 0.25);
      addFlash('#8ee8ff', 0.45);
      enemy.phase = 'STUNNED';
      enemy.timer = 2.4;
      enemy.flash = 0.18;
      addFloatingText(W * 0.5, H * 0.42, '完美弹反!', '#7deeff', 32, -55);
      spawnParticles(W * 0.5, H * 0.58, 22, '#99f0ff', 300, 6, 120);
      gainSpecial(25);
    } else {
      playSound('block');
      addScreenShake(5, 0.12);
      const chip = Math.ceil(dmg * 0.2);
      state.playerHp = Math.max(0, state.playerHp - chip);
      addFloatingText(W * 0.5, H * 0.55, `格挡 -${chip}`, '#b8e0ff', 22);
      spawnParticles(W * 0.5, H * 0.62, 10, '#d9f2ff', 180, 4, 220);
    }
  } else {
    playSound('hurt');
    state.playerHp = Math.max(0, state.playerHp - dmg);
    addScreenShake(12, 0.28);
    addFlash('#ff2a2a', 0.4);
    addFloatingText(W * 0.5, H * 0.58, `-${dmg}`, '#ff6666', 30);
  }

  if (state.playerHp <= 0) {
    state.mode = 'GAMEOVER';
    endBadge.textContent = '挑战失败';
    endTitle.textContent = '你倒下了...';
    endDesc.textContent = '看准红光收缩圈举盾弹反，就能轻松化险为夷！';
    endOverlay.classList.remove('hidden');
  }
}

function checkWaveClear() {
  const alive = state.enemies.some((e) => e.phase !== 'DEAD');
  if (alive) return;

  playSound('fanfare');

  // 第 6 波击败镜之骑士：获得炎之剑、存档、休息
  if (state.wave === 6) {
    state.hasFlameSword = true;
    state.playerHp = state.playerMaxHp;
    state.playerDisplayHp = state.playerMaxHp;
    state.special = state.maxSpecial;
    state.nextWaveAfterRest = LEVELS.length + 1; // 7
    state.mode = 'REST';

    writeSave({
      nextWave: state.nextWaveAfterRest,
      hasFlameSword: true,
      playerHp: state.playerHp,
      special: state.special,
      savedAt: Date.now(),
    });
    updateControlsUI();

    endBadge.textContent = '已存档 · 休息中';
    endTitle.textContent = '获得炎之剑！';
    endDesc.textContent = 'HP 已回满且必杀技蓄满。刀锋附带 35% 火焰伤害，点击继续战斗迎战后 6 波！';
    btnContinue.classList.remove('hidden');
    endOverlay.classList.remove('hidden');
    return;
  }

  // 第 12 波全部通关
  if (state.wave >= state.maxWaves) {
    state.mode = 'VICTORY';
    clearSave();
    refreshStartSaveUI();
    endBadge.textContent = '全 12 波通关';
    endTitle.textContent = '传说勇者！';
    endDesc.textContent = `你手持炎之剑击破了炼狱镜之骑士！剩余 HP：${state.playerHp}`;
    btnContinue.classList.add('hidden');
    endOverlay.classList.remove('hidden');
    return;
  }

  // 常规波次过渡
  state.mode = 'WAVE_CLEAR';
  state.waveClearTimer = 1.6;
  showBanner(`第 ${state.wave} 波 击破！`, 1.5);
}

function continueFromSave(waveToStart, flameSword, hp, specialVal) {
  initAudio();
  state.mode = 'PLAYING';
  state.hasFlameSword = Boolean(flameSword);
  state.playerHp = Math.max(60, hp ?? state.playerMaxHp);
  state.playerDisplayHp = state.playerHp;
  state.special = specialVal ?? 50;
  state.shieldRaised = false;
  state.combo = 0;
  state.particles = [];
  state.floatingTexts = [];
  state.slashTrail = [];
  startOverlay.classList.add('hidden');
  endOverlay.classList.add('hidden');
  btnContinue.classList.add('hidden');
  spawnWave(waveToStart);
  updateControlsUI();
}

btnContinue.addEventListener('click', () => {
  const save = loadSave();
  continueFromSave(
    save?.nextWave ?? state.nextWaveAfterRest,
    save?.hasFlameSword ?? state.hasFlameSword,
    save?.playerHp ?? state.playerMaxHp,
    save?.special ?? state.special
  );
});

btnContinueStart.addEventListener('click', () => {
  const save = loadSave();
  if (!save?.nextWave) return;
  continueFromSave(save.nextWave, save.hasFlameSword, save.playerHp, save.special);
});

// ============================================================
// 5. Input Listeners
// ============================================================
function getCanvasPoint(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return { x: clientX - rect.left, y: clientY - rect.top };
}

canvas.addEventListener('pointerdown', (e) => {
  initAudio();
  if (e.button === 2) {
    setShield(true);
    return;
  }
  if (state.mode !== 'PLAYING') return;
  isPointerDown = true;
  const pt = getCanvasPoint(e.clientX, e.clientY);
  pointerStart = pt;
  pointerLast = pt;
  pointerStartTime = performance.now();
  state.slashTrail.push({ x: pt.x, y: pt.y, age: 0 });
});

window.addEventListener('pointermove', (e) => {
  if (!isPointerDown || state.mode !== 'PLAYING') return;
  const pt = getCanvasPoint(e.clientX, e.clientY);
  if (Math.hypot(pt.x - pointerLast.x, pt.y - pointerLast.y) > 4) {
    state.slashTrail.push({ x: pt.x, y: pt.y, age: 0 });
    pointerLast = pt;
  }
});

window.addEventListener('pointerup', (e) => {
  if (e.button === 2) {
    setShield(false);
    return;
  }
  if (!isPointerDown) return;
  isPointerDown = false;
  if (state.mode !== 'PLAYING' || !pointerStart) return;

  const pt = getCanvasPoint(e.clientX, e.clientY);
  const dist = Math.hypot(pt.x - pointerStart.x, pt.y - pointerStart.y);
  const elapsed = performance.now() - pointerStartTime;

  if (dist < 26 && elapsed < 260) {
    performThrust(pt.x, pt.y);
  } else if (dist >= 26) {
    performSlash(pointerStart.x, pointerStart.y, pt.x, pt.y);
  }
  pointerStart = null;
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

btnShield.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  initAudio();
  setShield(true);
});
window.addEventListener('pointerup', () => {
  if (state.shieldRaised) setShield(false);
});
btnShield.addEventListener('pointercancel', () => setShield(false));
btnSpecial.addEventListener('click', () => triggerSpecial());

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    initAudio();
    setShield(true);
  } else if (e.code === 'KeyE') {
    triggerSpecial();
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') setShield(false);
});

function startGame() {
  clearSave();
  refreshStartSaveUI();
  state.hasFlameSword = false;
  btnContinue.classList.add('hidden');
  initAudio();
  state.mode = 'PLAYING';
  state.playerHp = 100;
  state.playerDisplayHp = 100;
  state.special = 25;
  state.shieldRaised = false;
  state.combo = 0;
  state.particles = [];
  state.floatingTexts = [];
  state.slashTrail = [];
  startOverlay.classList.add('hidden');
  endOverlay.classList.add('hidden');
  spawnWave(1);
  updateControlsUI();
}

refreshStartSaveUI();

btnStart.addEventListener('click', startGame);
btnRetry.addEventListener('click', startGame);

// ============================================================
// 6. Game Loop
// ============================================================
let lastTime = performance.now();

function update(dt) {
  const { width: W, height: H } = renderer;
  state.time += dt;

  state.playerDisplayHp += (state.playerHp - state.playerDisplayHp) * Math.min(1, dt * 8);
  state.shieldRaiseAnim += ((state.shieldRaised ? 1 : 0) - state.shieldRaiseAnim) * Math.min(1, dt * 16);

  if (state.flashAlpha > 0) state.flashAlpha = Math.max(0, state.flashAlpha - dt * 2.2);
  if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
  if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  if (state.specialAnimTimer > 0) state.specialAnimTimer = Math.max(0, state.specialAnimTimer - dt);
  if (state.comboTimer > 0) {
    state.comboTimer = Math.max(0, state.comboTimer - dt);
    if (state.comboTimer === 0) state.combo = 0;
  }

  for (let i = state.slashTrail.length - 1; i >= 0; i--) {
    state.slashTrail[i].age += dt;
    if (state.slashTrail[i].age > 0.22) state.slashTrail.splice(i, 1);
  }

  if (state.swordGhost) {
    state.swordGhost.life -= dt;
    if (state.swordGhost.life <= 0) state.swordGhost = null;
  }

  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return;
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }

  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    ft.life -= dt;
    ft.y += ft.vy * dt;
    ft.vy *= 0.94;
    ft.scale += (1 - ft.scale) * Math.min(1, dt * 14);
    if (ft.life <= 0) state.floatingTexts.splice(i, 1);
  }

  if (state.mode === 'WAVE_CLEAR') {
    state.waveClearTimer -= dt;
    if (state.waveClearTimer <= 0) {
      state.mode = 'PLAYING';
      spawnWave(state.wave + 1);
    }
    return;
  }

  if (state.mode !== 'PLAYING') return;

  for (const e of state.enemies) {
    e.displayHp += (e.hp - e.displayHp) * Math.min(1, dt * 8);
    e.hitOffsetX *= Math.pow(0.05, dt);
    e.hitOffsetY *= Math.pow(0.05, dt);
    if (e.flash > 0) e.flash = Math.max(0, e.flash - dt);

    if (e.phase === 'DEAD') {
      e.deathTimer = Math.max(0, e.deathTimer - dt);
      continue;
    }

    if (e.type === 'skeleton' && e.phase === 'IDLE') {
      e.shieldSwitchTimer -= dt;
      if (e.shieldSwitchTimer <= 0) {
        e.shieldSide = e.shieldSide === 'LEFT' ? 'RIGHT' : 'LEFT';
        e.shieldSwitchTimer = 2.8 + Math.random() * 1.4;
        const pos = renderer.getEnemyScreenPos(e, state.time);
        addFloatingText(pos.x, pos.y - 78, '换盾!', '#cfe6ff', 18);
      }
    }

    if (e.phase === 'IDLE') {
      e.timer -= dt;
      if (e.timer <= 0) {
        if (e.type === 'boss') {
          e.actionCounter++;
          if (e.actionCounter % 2 === 0) {
            e.phase = 'FIREBALL_CAST';
            e.timer = 0.7;
            playSound('fireball');
          } else {
            e.phase = 'TELEGRAPH';
            e.timer = e.telegraphDuration;
          }
        } else {
          e.phase = 'TELEGRAPH';
          e.timer = e.telegraphDuration;
        }
      }
    } else if (e.phase === 'TELEGRAPH') {
      e.timer -= dt;
      if (e.timer <= 0) {
        const dmg = e.type === 'slime' ? 12 : e.type === 'skeleton' ? 18 : 26;
        resolveEnemyAttack(e, dmg);
        if (e.phase !== 'STUNNED') {
          e.phase = 'IDLE';
          e.timer = e.type === 'slime' ? 2.1 : e.type === 'skeleton' ? 1.85 : 1.5;
        }
      }
    } else if (e.phase === 'FIREBALL_CAST') {
      e.timer -= dt;
      if (e.timer <= 0) {
        const pos = renderer.getEnemyScreenPos(e, state.time);
        state.fireballs.push({
          x: pos.x,
          y: pos.y - 24,
          startX: pos.x,
          startY: pos.y - 24,
          z: 0,
          speed: 0.72,
          radius: 24,
          reflected: false,
          alive: true,
          owner: e,
        });
        e.phase = 'IDLE';
        e.timer = 1.9;
      }
    } else if (e.phase === 'STUNNED') {
      e.timer -= dt;
      if (e.timer <= 0) {
        e.phase = 'IDLE';
        e.timer = 1.4;
      }
    }
  }

  for (let i = state.fireballs.length - 1; i >= 0; i--) {
    const fb = state.fireballs[i];
    if (!fb.alive) {
      state.fireballs.splice(i, 1);
      continue;
    }

    if (!fb.reflected) {
      fb.z += fb.speed * dt;
      fb.x = fb.startX + (W * 0.5 - fb.startX) * fb.z;
      fb.y = fb.startY + (H * 0.78 - fb.startY) * fb.z;
      fb.radius = 18 + fb.z * 28;
      if (fb.z >= 1) {
        if (state.shieldRaised && state.time - state.shieldRaiseTime <= 0.34) {
          fb.z = 0.9;
          reflectFireball(fb);
        } else if (state.shieldRaised) {
          fb.alive = false;
          playSound('block');
          state.playerHp = Math.max(0, state.playerHp - 6);
          addFloatingText(W * 0.5, H * 0.62, '格挡 -6', '#b8e0ff', 22);
        } else {
          fb.alive = false;
          playSound('hurt');
          state.playerHp = Math.max(0, state.playerHp - 22);
          addScreenShake(10, 0.25);
          addFlash('#ff4411', 0.4);
          addFloatingText(W * 0.5, H * 0.6, '-22', '#ff6644', 28);
          if (state.playerHp <= 0) {
            state.mode = 'GAMEOVER';
            endBadge.textContent = '挑战失败';
            endTitle.textContent = '你倒下了...';
            endDesc.textContent = '提示：火球飞来时滑动挥剑即可反弹给 Boss！';
            endOverlay.classList.remove('hidden');
          }
        }
      }
    } else {
      fb.z -= fb.speed * dt;
      fb.x = fb.startX + (W * 0.5 - fb.startX) * Math.max(0, fb.z);
      fb.y = fb.startY + (H * 0.78 - fb.startY) * Math.max(0, fb.z);
      fb.radius = 18 + Math.max(0, fb.z) * 28;
      if (fb.z <= 0) {
        fb.alive = false;
        if (fb.owner && fb.owner.phase !== 'DEAD') {
          const pos = renderer.getEnemyScreenPos(fb.owner, state.time);
          damageEnemy(fb.owner, 65, true, pos.x, pos.y, '反弹暴击!');
          fb.owner.phase = 'STUNNED';
          fb.owner.timer = 1.8;
        }
      }
    }
  }
}

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  update(dt);
  renderer.render(state);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);