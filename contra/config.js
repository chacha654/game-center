// config.js - 全局常量、多关配置（丛林 / 雪地水平推进）与碰撞几何工具

export const CANVAS_W = 512;
export const CANVAS_H = 384;
export const LEVEL_LENGTH = 4600; // 第一关总长度
export const WATER_Y = 332;       // 第一关水面高度
export const GRAVITY = 0.44;
export const MAX_FALL_SPEED = 8.5;
export const BOSS_X = 4380;
export const BOSS_Y = 280;

// 主角各类武器同屏子弹数量上限
export const PLAYER_BULLET_LIMITS = {
  N: 4,
  M: 6,
  S: 10,
  L: 1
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
    { triggerX: 1520, y: 95,  weapon: 'R', spawned: false },
    { triggerX: 2350, y: 105, weapon: 'L', spawned: false },
    { triggerX: 3320, y: 110, weapon: 'S', spawned: false }
  ];

  const wallSensors = [
    { x: 540,  y: 205, weapon: 'R', hp: 3, maxHp: 3, dead: false, openTimer: 0 },
    { x: 1720, y: 198, weapon: 'S', hp: 4, maxHp: 4, dead: false, openTimer: 0 },
    { x: 3180, y: 238, weapon: 'M', hp: 4, maxHp: 4, dead: false, openTimer: 0 }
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
    // 起始雪原台地 (0 ~ 820)
    { x: 0,    y: 250, w: 620, h: 134, type: 'ground' },
    { x: 140,  y: 185, w: 160, h: 14,  type: 'grass' },
    { x: 350,  y: 135, w: 150, h: 14,  type: 'grass' },
    { x: 620,  y: 290, w: 200, h: 94,  type: 'ground' },

    // 雪谷跃进段 (820 ~ 1680)
    { x: 920,  y: 240, w: 240, h: 144, type: 'ground' },
    { x: 980,  y: 170, w: 140, h: 14,  type: 'grass' },
    { x: 1250, y: 210, w: 150, h: 14,  type: 'grass' },
    { x: 1440, y: 265, w: 240, h: 119, type: 'ground' },

    // 冰原战壕与多层雪台 (1680 ~ 2850)
    { x: 1780, y: 230, w: 280, h: 154, type: 'ground' },
    { x: 1840, y: 155, w: 165, h: 14,  type: 'grass' },
    { x: 2140, y: 275, w: 300, h: 109, type: 'ground' },
    { x: 2200, y: 200, w: 150, h: 14,  type: 'grass' },
    { x: 2390, y: 140, w: 155, h: 14,  type: 'grass' },
    { x: 2540, y: 240, w: 310, h: 144, type: 'ground' },

    // 雪峰哨卡与终段雪原推进 (2850 ~ 4600)
    { x: 2950, y: 215, w: 260, h: 169, type: 'ground' },
    { x: 3020, y: 145, w: 150, h: 14,  type: 'grass' },
    { x: 3290, y: 260, w: 270, h: 124, type: 'ground' },
    { x: 3360, y: 190, w: 160, h: 14,  type: 'grass' },
    { x: 3620, y: 280, w: 980, h: 104, type: 'ground' },
    { x: 3720, y: 210, w: 155, h: 14,  type: 'grass' },
    { x: 3960, y: 165, w: 170, h: 14,  type: 'grass' },
    { x: 4170, y: 215, w: 125, h: 14,  type: 'grass' }
  ];

  // 雪原爆破冰桥（穿插在雪谷与冰原之间）
  const bridges = [
    { id: 1, startX: 1680, y: 265, segments: 3, segW: 34, triggered: false, timer: 0, explodedCount: 0 },
    { id: 2, startX: 2850, y: 240, segments: 3, segW: 34, triggered: false, timer: 0, explodedCount: 0 }
  ];

  const capsuleTriggers = [
    { triggerX: 180,  y: 95,  weapon: 'S', spawned: false },
    { triggerX: 960,  y: 115, weapon: 'M', spawned: false },
    { triggerX: 1820, y: 100, weapon: 'R', spawned: false },
    { triggerX: 2420, y: 90,  weapon: 'L', spawned: false },
    { triggerX: 3340, y: 120, weapon: 'S', spawned: false }
  ];

  const wallSensors = [
    { x: 560,  y: 225, weapon: 'M', hp: 3, maxHp: 3, dead: false, openTimer: 0 },
    { x: 2010, y: 205, weapon: 'S', hp: 4, maxHp: 4, dead: false, openTimer: 0 },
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

  // 雪地枯树/雪松装饰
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