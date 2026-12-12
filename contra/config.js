// config.js - 全局常量、第一关关卡数据与碰撞几何工具

export const CANVAS_W = 512;
export const CANVAS_H = 384;
export const LEVEL_LENGTH = 4600; // 第一关总长度
export const WATER_Y = 332;       // 水面高度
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

// 关卡地形数据构建 (经典第一关丛林：高地、水域、双爆破木桥、基地墙)
export function createLevelData() {
  // 平台结构: { x, y, w, h, type: 'ground' | 'grass' }
  // type === 'grass' 为单向穿透平台，支持从下方跳上，以及“下+跳”向下跳落
  const platforms = [
    // 起始丛林高地 (0 ~ 880)
    { x: 0,    y: 230, w: 660, h: 154, type: 'ground' },
    { x: 130,  y: 165, w: 170, h: 16,  type: 'grass' },
    { x: 340,  y: 120, w: 140, h: 16,  type: 'grass' },
    { x: 470,  y: 180, w: 140, h: 16,  type: 'grass' },
    { x: 660,  y: 270, w: 220, h: 114, type: 'ground' },
    { x: 710,  y: 200, w: 120, h: 16,  type: 'grass' },

    // 第一座经典跨水木桥区域 (880 ~ 1160 为水域，桥面 y=270)

    // 桥后双层丛林岛屿 (1160 ~ 1880)
    { x: 1160, y: 270, w: 320, h: 114, type: 'ground' },
    { x: 1220, y: 195, w: 200, h: 16,  type: 'grass' },
    { x: 1480, y: 225, w: 400, h: 159, type: 'ground' },
    { x: 1550, y: 150, w: 180, h: 16,  type: 'grass' },

    // 第二座跨水木桥区域 (1880 ~ 2160 为水域，桥面 y=225)

    // 中段峡谷与多层次高台 (2160 ~ 3300)
    { x: 2160, y: 225, w: 260, h: 159, type: 'ground' },
    { x: 2420, y: 285, w: 320, h: 99,  type: 'ground' },
    { x: 2470, y: 210, w: 130, h: 16,  type: 'grass' },
    { x: 2640, y: 155, w: 160, h: 16,  type: 'grass' },
    { x: 2820, y: 245, w: 140, h: 16,  type: 'grass' }, // 水上浮台
    { x: 3020, y: 265, w: 280, h: 119, type: 'ground' },
    { x: 3080, y: 185, w: 180, h: 16,  type: 'grass' },

    // 终段通往基地防御墙 (3300 ~ 4600)
    { x: 3380, y: 240, w: 150, h: 16,  type: 'grass' },
    { x: 3580, y: 280, w: 1020, h: 104, type: 'ground' },
    { x: 3680, y: 210, w: 160, h: 16,  type: 'grass' },
    { x: 3920, y: 170, w: 180, h: 16,  type: 'grass' },
    { x: 4160, y: 215, w: 130, h: 16,  type: 'grass' }
  ];

  // 两座经典爆破木桥
  const bridges = [
    { id: 1, startX: 880,  y: 270, segments: 7, segW: 40, triggered: false, timer: 0, explodedCount: 0 },
    { id: 2, startX: 1880, y: 225, segments: 7, segW: 40, triggered: false, timer: 0, explodedCount: 0 }
  ];

  // 飞行武器胶囊触发点 (玩家走到 triggerX 时飞出红色猎鹰)
  const capsuleTriggers = [
    { triggerX: 160,  y: 95,  weapon: 'M', spawned: false },
    { triggerX: 780,  y: 110, weapon: 'S', spawned: false },
    { triggerX: 1520, y: 95,  weapon: 'R', spawned: false },
    { triggerX: 2350, y: 105, weapon: 'L', spawned: false },
    { triggerX: 3320, y: 110, weapon: 'S', spawned: false }
  ];

  // 固定壁挂武器传感器
  const wallSensors = [
    { x: 540,  y: 205, weapon: 'R', hp: 3, maxHp: 3, dead: false, openTimer: 0 },
    { x: 1720, y: 198, weapon: 'S', hp: 4, maxHp: 4, dead: false, openTimer: 0 },
    { x: 3180, y: 238, weapon: 'M', hp: 4, maxHp: 4, dead: false, openTimer: 0 }
  ];

  // 固定炮台与狙击手配置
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

  // 丛林背景装饰树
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