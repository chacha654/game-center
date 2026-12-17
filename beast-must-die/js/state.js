import { WAVES_CONFIG, UPGRADES_CONFIG } from './config.js';

export const view = {
    tileSize: 44
};

export const gameState = {
    levelIndex: 0, // 新增：当前关卡索引（0 ~ LEVEL_MAPS.length - 1）
    phase: 'BUILD', // 'BUILD' | 'COMBAT' | 'GAMEOVER'
    wave: 1,
    maxWaves: WAVES_CONFIG.length,
    endless: false,
    riftHp: 20,
    maxRiftHp: 20,
    gold: 650,
    kills: 0,
    killStreak: 0,
    comboTimer: 0,
    comboDuration: 1.2,
    maxCombo: 1,
    selectedTool: 'combat', // 'combat' | 'sell' | trapId
    hoverTile: null,
    screenShake: 0,

    grid: [],
    spawners: [],
    riftPos: { c: 20, r: 6 },
    flowField: [],

    traps: [],
    beasts: [],
    projectiles: [],
    volleyWaves: [],
    particles: [],
    floatingTexts: [],

    spawnQueue: [],
    spawnTimer: 0,

    upgrades: structuredClone(UPGRADES_CONFIG)
};

// 狙击手状态：站在地图内裂隙右侧（c=21.5, r=6.5）
export const sniper = {
    x: 21.5,
    y: 6.5,
    aimAngle: Math.PI,
    shootCooldown: 0,
    baseShootInterval: 0.15,
    baseAssistRadius: 0.60,
    volleyCooldown: 0,
    baseVolleyMaxCooldown: 5.5,
    baseVolleyRadius: 2.3,
    lockedBeast: null,
    recoilAnim: 0
};

export const input = {
    keys: {},
    mouseX: 0,
    mouseY: 0,
    mouseInCanvas: false,
    mouseDown: false
};

export function getUpgradeMult(id) {
    const u = gameState.upgrades.find(item => item.id === id);
    if (!u) return 1;
    if (id === 'sniperDmg') return 1 + (u.level - 1) * 0.28;
    if (id === 'sniperRate') return 1 + (u.level - 1) * 0.18;
    if (id === 'volleyPower') return 1 + (u.level - 1) * 0.20;
    if (id === 'trapPower') return 1 + (u.level - 1) * 0.22;
    if (id === 'comboGreed') return 1 + (u.level - 1) * 0.25;
    return 1;
}