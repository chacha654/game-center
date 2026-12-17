// config.js - 全局常量、多关配置（丛林 / 雪地水平推进）与碰撞几何工具

export const CANVAS_W = 512;
export const CANVAS_H = 384;
export const LEVEL_LENGTH = 4600; // 第一关总长度
export const WATER_Y = 332;       // 第一关水面高度
export const GRAVITY = 0.38;
export const MAX_FALL_SPEED = 8.5;
export const BOSS_X = 4380;
export const BOSS_Y = 280;

// 主角各类武器同屏子弹数量上限
export const PLAYER_BULLET_LIMITS = {
  N: 4,
  M: 8,
  S: 10,
  L: 1,
  F: 4,
  H: 3, // 追踪导弹
  C: 2, // 爆裂榴弹
  W: 6  // 双螺旋波纹弹（每次齐射 2 发，共 3 组）
};

// 第一关：经典丛林高地、水域、双爆破木桥、基地墙
export function createLevelData() {
  const platforms = [
    { x: 0,    y: 230, w: 660, h: 154, type: 'ground' },
    { x: 130,  y: 165, w: 170, h: 16,  type: 'grass' },
    { x: 340,  y: 120, w: 140, h: 16,  type: 'grass' },
    { x: 470,  y: 180, w: 140, h: 16,  type: 'grass' },
    { x: 660,  y: 270, w: 220, h: 114, type: 'ground' },
    { x: 710,  y: 200, w: 120, h: 16,  type: 'grass' },

    { x: 1160, y: 270, w: 320, h: 114, type: 'ground' },
    { x: 1220, y: 195, w: 200, h: 16,  type: 'grass' },
    { x: 1480, y: 225, w: 400, h: 159, type: 'ground' },
    { x: 1550, y: 150, w: 180, h: 16,  type: 'grass' },

    { x: 2160, y: 225, w: 260, h: 159, type: 'ground' },
    { x: 2420, y: 285, w: 320, h: 99,  type: 'ground' },
    { x: 2470, y: 210, w: 130, h: 16,  type: 'grass' },
    { x: 2640, y: 155, w: 160, h: 16,  type: 'grass' },
    { x: 2820, y: 245, w: 140, h: 16,  type: 'grass' },
    { x: 3020, y: 265, w: 280, h: 119, type: 'ground' },
    { x: 3080, y: 185, w: 180, h: 16,  type: 'grass' },

    { x: 3380, y: 240, w: 150, h: 16,  type: 'grass' },
    { x: 3580, y: 280, w: 1020, h: 104, type: 'ground' },
    { x: 3680, y: 210, w: 160, h: 16,  type: 'grass' },
    { x: 3920, y: 170, w: 180, h: 16,  type: 'grass' },
    { x: 4160, y: 215, w: 130, h: 16,  type: 'grass' }
  ];

  const bridges = [
    { id: 1, startX: 880,  y: 270, segments: 7, segW: 40, triggered: false, timer: 0, explodedCount: 0 },
    { id: 2, startX: 1880, y: 225, segments: 7, segW: 40, triggered: false, timer: 0, explodedCount: 0 }
  ];

  const capsuleTriggers = [
    { triggerX: 160,  y: 95,  weapon: 'M', spawned: false },
    { triggerX: 780,  y: 110, weapon: 'S', spawned: false },
    { triggerX: 1280, y: 100, weapon: 'F', spawned: false },
    { triggerX: 1520, y: 95,  weapon: 'R', spawned: false },
    { triggerX: 2350, y: 105, weapon: 'L', spawned: false },
    { triggerX: 3320, y: 110, weapon: 'F', spawned: false }
  ];

  const wallSensors = [
    { x: 540,  y: 205, weapon: 'H', hp: 3, maxHp: 3, dead: false, openTimer: 0 },
    { x: 1720, y: 198, weapon: 'C', hp: 4, maxHp: 4, dead: false, openTimer: 0 },
    { x: 3180, y: 238, weapon: 'W', hp: 4, maxHp: 4, dead: false, openTimer: 0 }
  ];

  const fixedEnemies = [
    { type: 'sniper', x: 410,  y: 120, hp: 2 },
    { type: 'sniper', x: 770,  y: 200, hp: 2 },
    { type: 'sniper', x: 1340, y: 195, hp: 2 },
    { type: 'sniper', x: 1650, y: 150, hp: 2 },
    { type: 'sniper', x: 2540, y: 210, hp: 2 },
    { type: 'sniper', x: 2730, y: 155, hp: 2 },
    { type: 'sniper', x: 3170, y: 185, hp: 2 },
    { type: 'sniper', x: 3770, y: 210, hp: 2 },
    { type: 'sniper', x: 4010, y: 170, hp: 2 },

    { type: 'turret', x: 610,  y: 230, hp: 6 },
    { type: 'turret', x: 1410, y: 270, hp: 6 },
    { type: 'turret', x: 2290, y: 225, hp: 7 },
    { type: 'turret', x: 2660, y: 285, hp: 7 },
    { type: 'turret', x: 3630, y: 280, hp: 8 },
    { type: 'turret', x: 4120, y: 280, hp: 8 }
  ];

  const trees = [];
  for (let tx = 40; tx < LEVEL_LENGTH - 350; tx += 110) {
    trees.push({
      x: tx + (tx % 37),
      h: 130 + (tx % 65),
      trunkW: 18 + (tx % 10)
    });
  }

  return { platforms, bridges, capsuleTriggers, wallSensors, fixedEnemies, trees };
}

// 第二关：参照 FC《魂斗罗》第五关雪地关卡（水平推进、雪丘起伏、冰桥/雪台、狙击与炮台、终段雪原基地 Boss）
export function createSnowLevelData() {
  const platforms = [
    { x: 0,    y: 250, w: 620, h: 134, type: 'ground' },
    { x: 140,  y: 185, w: 160, h: 14,  type: 'grass' },
    { x: 350,  y: 135, w: 150, h: 14,  type: 'grass' },
    { x: 620,  y: 290, w: 200, h: 94,  type: 'ground' },

    { x: 920,  y: 240, w: 240, h: 144, type: 'ground' },
    { x: 980,  y: 170, w: 140, h: 14,  type: 'grass' },
    { x: 1250, y: 210, w: 150, h: 14,  type: 'grass' },
    { x: 1440, y: 265, w: 240, h: 119, type: 'ground' },

    { x: 1780, y: 230, w: 280, h: 154, type: 'ground' },
    { x: 1840, y: 155, w: 165, h: 14,  type: 'grass' },
    { x: 2140, y: 275, w: 300, h: 109, type: 'ground' },
    { x: 2200, y: 200, w: 150, h: 14,  type: 'grass' },
    { x: 2390, y: 140, w: 155, h: 14,  type: 'grass' },
    { x: 2540, y: 240, w: 310, h: 144, type: 'ground' },

    { x: 2950, y: 215, w: 260, h: 169, type: 'ground' },
    { x: 3020, y: 145, w: 150, h: 14,  type: 'grass' },
    { x: 3290, y: 260, w: 270, h: 124, type: 'ground' },
    { x: 3360, y: 190, w: 160, h: 14,  type: 'grass' },
    { x: 3620, y: 280, w: 980, h: 104, type: 'ground' },
    { x: 3720, y: 210, w: 155, h: 14,  type: 'grass' },
    { x: 3960, y: 165, w: 170, h: 14,  type: 'grass' },
    { x: 4170, y: 215, w: 125, h: 14,  type: 'grass' }
  ];

  const bridges = [
    { id: 1, startX: 1680, y: 265, segments: 3, segW: 34, triggered: false, timer: 0, explodedCount: 0 },
    { id: 2, startX: 2850, y: 240, segments: 3, segW: 34, triggered: false, timer: 0, explodedCount: 0 }
  ];

  const capsuleTriggers = [
    { triggerX: 180,  y: 95,  weapon: 'S', spawned: false },
    { triggerX: 960,  y: 115, weapon: 'M', spawned: false },
    { triggerX: 1480, y: 105, weapon: 'F', spawned: false },
    { triggerX: 1820, y: 100, weapon: 'R', spawned: false },
    { triggerX: 2420, y: 90,  weapon: 'L', spawned: false },
    { triggerX: 3340, y: 120, weapon: 'F', spawned: false }
  ];

  const wallSensors = [
    { x: 560,  y: 225, weapon: 'M', hp: 3, maxHp: 3, dead: false, openTimer: 0 },
    { x: 2010, y: 205, weapon: 'F', hp: 4, maxHp: 4, dead: false, openTimer: 0 },
    { x: 3170, y: 190, weapon: 'R', hp: 4, maxHp: 4, dead: false, openTimer: 0 }
  ];

  const fixedEnemies = [
    { type: 'sniper', x: 420,  y: 135, hp: 2 },
    { type: 'turret', x: 530,  y: 250, hp: 6 },
    { type: 'sniper', x: 1050, y: 170, hp: 2 },
    { type: 'turret', x: 1110, y: 240, hp: 7 },
    { type: 'sniper', x: 1320, y: 210, hp: 2 },
    { type: 'turret', x: 1580, y: 265, hp: 7 },
    { type: 'sniper', x: 1920, y: 155, hp: 2 },
    { type: 'turret', x: 2000, y: 230, hp: 8 },
    { type: 'sniper', x: 2465, y: 140, hp: 2 },
    { type: 'turret', x: 2740, y: 240, hp: 8 },
    { type: 'sniper', x: 3095, y: 145, hp: 2 },
    { type: 'turret', x: 3480, y: 260, hp: 8 },
    { type: 'sniper', x: 3800, y: 210, hp: 2 },
    { type: 'turret', x: 4090, y: 280, hp: 9 }
  ];

  const trees = [];
  for (let tx = 50; tx < LEVEL_LENGTH - 360; tx += 125) {
    trees.push({
      x: tx + (tx % 31),
      h: 110 + (tx % 55),
      trunkW: 16 + (tx % 8)
    });
  }

  return { platforms, bridges, capsuleTriggers, wallSensors, fixedEnemies, trees };
}

// 第三关：参照 FC《魂斗罗》原版第六关 Energy Zone
export function createEnergyZoneData() {
  const platforms = [
    { x: 0,    y: 260, w: 640, h: 124, type: 'ground' },
    { x: 140,  y: 190, w: 160, h: 14,  type: 'grass' },
    { x: 350,  y: 135, w: 170, h: 14,  type: 'grass' },
    { x: 640,  y: 290, w: 220, h: 94,  type: 'ground' },

    { x: 940,  y: 250, w: 320, h: 134, type: 'ground' },
    { x: 990,  y: 175, w: 150, h: 14,  type: 'grass' },
    { x: 1180, y: 125, w: 150, h: 14,  type: 'grass' },
    { x: 1350, y: 275, w: 260, h: 109, type: 'ground' },
    { x: 1400, y: 200, w: 160, h: 14,  type: 'grass' },
    { x: 1690, y: 235, w: 230, h: 149, type: 'ground' },

    { x: 2010, y: 265, w: 280, h: 119, type: 'ground' },
    { x: 2070, y: 185, w: 160, h: 14,  type: 'grass' },
    { x: 2370, y: 220, w: 170, h: 14,  type: 'grass' },
    { x: 2610, y: 270, w: 320, h: 114, type: 'ground' },
    { x: 2660, y: 190, w: 150, h: 14,  type: 'grass' },
    { x: 2840, y: 135, w: 160, h: 14,  type: 'grass' },

    { x: 3120, y: 245, w: 260, h: 139, type: 'ground' },
    { x: 3180, y: 170, w: 150, h: 14,  type: 'grass' },
    { x: 3470, y: 280, w: 1130, h: 104, type: 'ground' },
    { x: 3560, y: 205, w: 160, h: 14,  type: 'grass' },
    { x: 3790, y: 155, w: 175, h: 14,  type: 'grass' },
    { x: 4030, y: 210, w: 145, h: 14,  type: 'grass' }
  ];

  const flameJets = [
    { x: 480,  y: 260, height: 68, cycle: 170, warnStart: 85,  fireStart: 115, offset: 0 },
    { x: 760,  y: 290, height: 74, cycle: 165, warnStart: 80,  fireStart: 110, offset: 55 },
    { x: 1120, y: 250, height: 68, cycle: 170, warnStart: 85,  fireStart: 115, offset: 20 },
    { x: 1520, y: 275, height: 72, cycle: 160, warnStart: 75,  fireStart: 105, offset: 90 },
    { x: 2180, y: 265, height: 72, cycle: 165, warnStart: 80,  fireStart: 110, offset: 40 },
    { x: 2770, y: 270, height: 74, cycle: 160, warnStart: 75,  fireStart: 105, offset: 15 },
    { x: 3290, y: 245, height: 68, cycle: 165, warnStart: 80,  fireStart: 110, offset: 70 },
    { x: 3710, y: 280, height: 74, cycle: 160, warnStart: 75,  fireStart: 105, offset: 30 },
    { x: 3960, y: 280, height: 74, cycle: 160, warnStart: 75,  fireStart: 105, offset: 110 }
  ];

  const capsuleTriggers = [
    { triggerX: 160,  y: 95,  weapon: 'M', spawned: false },
    { triggerX: 980,  y: 95,  weapon: 'S', spawned: false },
    { triggerX: 1420, y: 110, weapon: 'F', spawned: false },
    { triggerX: 1720, y: 110, weapon: 'R', spawned: false },
    { triggerX: 2640, y: 95,  weapon: 'L', spawned: false },
    { triggerX: 3420, y: 115, weapon: 'F', spawned: false }
  ];

  const wallSensors = [
    { x: 590,  y: 235, weapon: 'S', hp: 4, maxHp: 4, dead: false, openTimer: 0 },
    { x: 1860, y: 210, weapon: 'F', hp: 4, maxHp: 4, dead: false, openTimer: 0 },
    { x: 3340, y: 220, weapon: 'R', hp: 5, maxHp: 5, dead: false, openTimer: 0 }
  ];

  const fixedEnemies = [
    { type: 'sniper', x: 430,  y: 135, hp: 2 },
    { type: 'turret', x: 560,  y: 260, hp: 7 },
    { type: 'sniper', x: 1060, y: 175, hp: 2 },
    { type: 'sniper', x: 1255, y: 125, hp: 2 },
    { type: 'turret', x: 1475, y: 200, hp: 7 },
    { type: 'turret', x: 1810, y: 235, hp: 8 },
    { type: 'sniper', x: 2150, y: 185, hp: 2 },
    { type: 'sniper', x: 2455, y: 220, hp: 2 },
    { type: 'turret', x: 2730, y: 190, hp: 8 },
    { type: 'sniper', x: 2920, y: 135, hp: 2 },
    { type: 'turret', x: 3240, y: 245, hp: 9 },
    { type: 'sniper', x: 3640, y: 205, hp: 2 },
    { type: 'sniper', x: 3875, y: 155, hp: 2 },
    { type: 'turret', x: 4100, y: 210, hp: 9 }
  ];

  const trees = [];
  for (let tx = 60; tx < LEVEL_LENGTH - 360; tx += 140) {
    trees.push({
      x: tx + (tx % 29),
      h: 220 + (tx % 45),
      trunkW: 22 + (tx % 10)
    });
  }

  return {
    platforms,
    bridges: [],
    flameJets,
    capsuleTriggers,
    wallSensors,
    fixedEnemies,
    trees
  };
}

export const STAGES = [
  {
    id: 1,
    name: 'STAGE 1 - JUNGLE',
    theme: 'jungle',
    levelLength: 4600,
    bossX: 4380,
    bossY: 280,
    hasWater: true,
    spawn: { x: 80, y: 120 },
    createData: createLevelData
  },
  {
    id: 2,
    name: 'STAGE 2 - SNOW FIELD',
    theme: 'snow',
    levelLength: 4600,
    bossX: 4380,
    bossY: 280,
    hasWater: false,
    spawn: { x: 80, y: 140 },
    createData: createSnowLevelData
  },
  {
    id: 3,
    name: 'STAGE 3 - ENERGY ZONE',
    theme: 'energy',
    levelLength: 4600,
    bossX: 4380,
    bossY: 280,
    hasWater: false,
    spawn: { x: 80, y: 150 },
    createData: createEnergyZoneData
  }
];

export function rectCircleHit(rect, circle) {
  const closestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.h));
  const dx = circle.x - closestX;
  const dy = circle.y - closestY;
  return (dx * dx + dy * dy) <= (circle.radius * circle.radius);
}

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}