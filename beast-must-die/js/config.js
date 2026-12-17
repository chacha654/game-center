export let COLS = 17;
export let ROWS = 14;

export function setGridDimensions(cols, rows) {
    if (cols > 0) COLS = cols;
    if (rows > 0) ROWS = rows;
}

export let DIFFICULTY_LEVELS = 1;

export function setDifficultyLevel(level) {
    const parsedLevel = Number(level);
    DIFFICULTY_LEVELS = Number.isInteger(parsedLevel) && parsedLevel >= 1 && parsedLevel <= 9
        ? parsedLevel
        : 1;
}

export function getDifficulty() {
    const levelOffset = DIFFICULTY_LEVELS - 1;
    return Object.freeze({
        hpMultiplier: Math.pow(1.25, levelOffset),
        speedMultiplier: Math.pow(1.1, levelOffset),
        countMultiplier: Math.pow(1.25, levelOffset),
        spawnIntervalMultiplier: Math.pow(0.85, levelOffset)
    });
}

export const TILE = {
    FLOOR: 0,
    WALL: 1,
    SPAWNER: 2,
    RIFT: 3
};

// 6 种经典陷阱配置（1 地刺、2 沥青焦油、3 硫磺火坑、4 墙面箭墙、5 弹射弹簧、6 重型路障）
// 6 traps（1 spikes、2 tar、3 brimstone、4 arrowWall、5 flip、6 barricade）
export const TRAP_TYPES = {
    spikes: {
        id: 'spikes',
        key: '1',
        name: '地刺陷阱',
        icon: '🗡️',
        cost: 100,
        placement: 'floor',
        color: '#94a3b8',
        cooldown: 2.2,
        damage: 45,
        desc: '周期性弹出尖刺穿刺上方野兽'
    },
    tar: {
        id: 'tar',
        key: '2',
        name: '沥青焦油',
        icon: '🛢️',
        cost: 130,
        placement: 'floor',
        color: '#1e293b',
        slowFactor: 0.45,
        desc: '大幅减速经过的野兽，便于狙击爆头与连击起手'
    },
    brimstone: {
        id: 'brimstone',
        key: '3',
        name: '硫磺火坑',
        icon: '🔥',
        cost: 200,
        placement: 'floor',
        color: '#ea580c',
        cooldown: 1.0,
        burnDps: 25,
        burnDuration: 3.2,
        desc: '点燃经过的野兽，造成持续高额火焰灼烧'
    },
    arrowWall: {
        id: 'arrowWall',
        key: '4',
        name: '墙面箭墙',
        icon: '🏹',
        cost: 200,
        placement: 'wall',
        color: '#b45309',
        cooldown: 3,
        damage: 30,
        range: 5,
        desc: '安装在走廊旁的墙壁上，齐射穿透箭矢'
    },
    flip: {
        id: 'flip',
        key: '5',
        name: '弹射弹簧',
        icon: '🌀',
        cost: 150,
        placement: 'floor',
        color: '#0284c7',
        cooldown: 3.3,
        damage: 20,
        knockback: 2.9,
        desc: '将轻中型野兽向后弹飞，打乱阵型并重复踩陷阱'
    },
    barricade: {
        id: 'barricade',
        key: '6',
        name: '重型路障',
        icon: '🧱',
        cost: 200,
        placement: 'floor',
        color: '#78350f',
        desc: '阻挡野兽通行，迫使兽群绕道进入你的杀戮走廊'
    }
};

// Carbot 风格野兽基础配置
const BEAST_BASE_TYPES = {
    wolf: {
        id: 'wolf',
        name: '迅捷座狼',
        icon: '🐺',
        hp: 72,
        speed: 2.5,
        radius: 0.30,
        gold: 16,
        riftDamage: 1,
        weight: 1,
        bodyColor: '#64748b',
        earColor: '#475569',
        accent: '#f87171'
    },
    boar: {
        id: 'boar',
        name: '狂暴野猪',
        icon: '🐗',
        hp: 160,
        speed: 1.62,
        radius: 0.36,
        gold: 24,
        riftDamage: 1,
        weight: 1.3,
        bodyColor: '#92400e',
        earColor: '#78350f',
        accent: '#fbbf24'
    },
    shaman: {
        id: 'shaman',
        name: '影爪萨满',
        icon: '🦊',
        hp: 115,
        speed: 2.0,
        radius: 0.32,
        gold: 28,
        riftDamage: 1,
        weight: 1,
        healer: true,
        bodyColor: '#7e22ce',
        earColor: '#581c87',
        accent: '#d8b4fe'
    },
    bear: {
        id: 'bear',
        name: '灰熊',
        icon: '🐻',
        hp: 450,
        speed: 1.02,
        radius: 0.44,
        gold: 55,
        riftDamage: 2,
        weight: 3.5,
        bodyColor: '#451a03',
        earColor: '#290f02',
        accent: '#ef4444'
    },
    hugebear: {
        id: 'bear',
        name: '巨熊',
        icon: '🐻',
        hp: 1800,
        speed: 0.9,
        radius: 0.56,
        gold: 220,
        riftDamage: 5,
        weight: 9,
        bodyColor: '#451a03',
        earColor: '#290f02',
        accent: '#ef4444'
    }
};

export const BEAST_TYPES = BEAST_BASE_TYPES;

// 8 波兽潮配置
const WAVES_BASE_CONFIG = [
    { bonus: 120, groups: [{ type: 'wolf', count: 8, interval: 1.1 }] },
    { bonus: 150, groups: [{ type: 'wolf', count: 8, interval: 0.9 }, { type: 'boar', count: 4, interval: 1.4 }] },
    { bonus: 180, groups: [{ type: 'boar', count: 7, interval: 1.1 }, { type: 'wolf', count: 8, interval: 0.7 }] },
    { bonus: 210, groups: [{ type: 'wolf', count: 10, interval: 0.65 }, { type: 'shaman', count: 3, interval: 1.8 }, { type: 'bear', count: 1, interval: 2.5 }] },
    { bonus: 240, groups: [{ type: 'boar', count: 9, interval: 0.9 }, { type: 'bear', count: 2, interval: 2.8 }, { type: 'wolf', count: 10, interval: 0.6 }] },
    { bonus: 280, groups: [{ type: 'shaman', count: 5, interval: 1.3 }, { type: 'boar', count: 10, interval: 0.8 }, { type: 'bear', count: 3, interval: 2.2 }] },
    { bonus: 320, groups: [{ type: 'wolf', count: 18, interval: 0.45 }, { type: 'bear', count: 4, interval: 2.0 }, { type: 'shaman', count: 5, interval: 1.2 }] },
    { bonus: 400, groups: [{ type: 'bear', count: 5, interval: 1.8 }, { type: 'boar', count: 14, interval: 0.65 }, { type: 'shaman', count: 6, interval: 1.0 }] },   
    { bonus: 400, groups: [{ type: 'hugebear', count: 1, interval: 1.8 }, { type: 'bear', count: 5, interval: 1.8 }, { type: 'boar', count: 14, interval: 0.65 }, { type: 'shaman', count: 6, interval: 1.0 }] }
];

export const WAVES_CONFIG = WAVES_BASE_CONFIG;

// 军械强化升级项
export const UPGRADES_CONFIG = [
    { id: 'sniperDmg', name: '重型猎魔弩矢', desc: '提升狙击与破甲箭雨伤害 +28%', baseCost: 340, costMult: 1.6, level: 1, maxLevel: 2 },
    { id: 'sniperRate', name: '连发绞盘机构', desc: '提升狙击射击频率与锁敌范围 +28%', baseCost: 320, costMult: 1.6, level: 1, maxLevel: 2 },
    { id: 'volleyPower', name: '高台箭雨齐射', desc: '缩短箭雨冷却时间并扩大轰炸半径 +28%', baseCost: 380, costMult: 1.65, level: 1, maxLevel: 2 },
    { id: 'trapPower', name: '矮人精密齿轮', desc: '所有伤害型陷阱威力提升 +22%', baseCost: 420, costMult: 1.7, level: 1, maxLevel: 2 }
];