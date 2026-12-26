// 全局游戏配置：通过普通 script 标签加载，不使用 ES Module。
const CONFIG = {
  CANVAS_WIDTH: 800,
  CANVAS_HEIGHT: 600,
  GROUND_Y: 522,             // 主角活动地面高度
  HORIZON_Y: 206,            // 远景地平线高度
  PLAYFIELD_TOP: 110,        // 准星可移动最高 Y 轴
  PLAYFIELD_BOTTOM: 470,     // 准星可移动最低 Y 轴

  PLAYER: {
    SPEED: 300,              // 主角左右移动速度 (px/s)
    CROSSHAIR_SPEED: 680,    // 键盘控制准星移动速度 (px/s)
    ROLL_SPEED: 400,         // 翻滚位移速度 (px/s)
    ROLL_DURATION: 0.40,     // 翻滚持续时间 (s)
    ROLL_INVULN: 0.36,       // 翻滚无敌帧时长 (s)
    ROLL_COOLDOWN: 0.55,     // 翻滚冷却时间 (s)
    RESPAWN_INVULN: 2.0,     // 复活无敌保护时间 (s)
    INITIAL_LIVES: 3,
    INITIAL_GRENADES: 5,
    HITBOX_RADIUS: 14
  },

  WEAPONS: {
    RIFLE:   { name: '步枪', fireRate: 0.14, damage: 12, spread: 10, pellets: 1, duration: Infinity, color: '#fde047' },
    MACHINE: { name: '重机枪(M)', fireRate: 0.065, damage: 11, spread: 16, pellets: 1, duration: 12.0, color: '#38bdf8' },
    SHOTGUN: { name: '散弹枪(S)', fireRate: 0.34, damage: 14, spread: 42, pellets: 5, duration: 12.0, color: '#fb923c' }
  },

  GRENADE: {
    FLIGHT_TIME: 0.55,       // 手雷抛物线飞行时间 (s)
    BLAST_RADIUS: 72,        // 手雷爆炸半径
    DAMAGE: 95               // 手雷伤害
  },

  ENEMY_BULLET: {
    DAMAGE: 12
  },

  BARREL: {
    BLAST_RADIUS: 85,        // 油桶引爆范围半径
    DAMAGE: 110              // 油桶引爆伤害
  },

  LEVELS: [
    {
      id: 1,
      name: 'STAGE 1 - 前线哨所',
      theme: 'desert',
      targetProgress: 130,
      spawnInterval: 1.85,
      maxEnemies: 5,
      enemyWeights: { rifleman: 0.52, grenadier: 0.25, rusher: 0.23 },
      // spawnAt 为绝对关卡进度；也可使用 spawnAtRatio（0~1）按关卡进度比例触发
      bosses: [
        { type: 'jeep', spawnAt: 58 }
      ],
      covers: [
        { faction: 0, type: 'roadblock', x: 55,  y: 456, w: 80, h: 50, hp: 220 },
        { faction: 0, type: 'roadblock', x: 140, y: 456, w: 80, h: 50, hp: 220 },
        { faction: 0, type: 'roadblock', x: 225, y: 456, w: 80, h: 50, hp: 220 },
        { faction: 0, type: 'roadblock', x: 495, y: 456, w: 80, h: 50, hp: 220 },
        { faction: 0, type: 'roadblock', x: 580, y: 456, w: 80, h: 50, hp: 220 },
        { faction: 0, type: 'roadblock', x: 665, y: 456, w: 80, h: 50, hp: 220 },
        { faction: 1, type: 'bunker',    x: 155, y: 250, w: 96, h: 64, hp: 160 },
        { faction: 1, type: 'wall',      x: 352, y: 245, w: 96, h: 58, hp: 140 },
        { faction: 1, type: 'bunker',    x: 549, y: 250, w: 96, h: 64, hp: 160 },
        { faction: 1, type: 'sandbag',   x: 110, y: 375, w: 76, h: 30, hp: 65 },
        { faction: 1, type: 'crate',     x: 235, y: 370, w: 44, h: 38, hp: 45 },
        { faction: 1, type: 'barrel',    x: 315, y: 366, w: 34, h: 42, hp: 30 },
        { faction: 1, type: 'crate',     x: 383, y: 370, w: 44, h: 38, hp: 45 },
        { faction: 1, type: 'barrel',    x: 451, y: 366, w: 34, h: 42, hp: 30 },
        { faction: 1, type: 'crate',     x: 521, y: 370, w: 44, h: 38, hp: 45 },
        { faction: 1, type: 'sandbag',   x: 614, y: 375, w: 76, h: 30, hp: 65 }
      ]
    },
    {
      id: 2,
      name: 'STAGE 2 - 敌军指挥基地',
      theme: 'fortress',
      targetProgress: 180,
      spawnInterval: 1.6,
      maxEnemies: 6,
      enemyWeights: { rifleman: 0.40, grenadier: 0.34, rusher: 0.26 },
      bosses: [
        { type: 'chopper', spawnAt: 81 }
      ],
      covers: [
        { faction: 0, type: 'roadblock', x: 55,  y: 456, w: 80,  h: 50, hp: 220 },
        { faction: 0, type: 'roadblock', x: 140, y: 456, w: 80,  h: 50, hp: 220 },
        { faction: 0, type: 'roadblock', x: 225, y: 456, w: 80,  h: 50, hp: 220 },
        { faction: 0, type: 'roadblock', x: 495, y: 456, w: 80,  h: 50, hp: 220 },
        { faction: 0, type: 'roadblock', x: 580, y: 456, w: 80,  h: 50, hp: 220 },
        { faction: 0, type: 'roadblock', x: 665, y: 456, w: 80,  h: 50, hp: 220 },
        { faction: 1, type: 'wall',      x: 105, y: 268, w: 88,  h: 56, hp: 150 },
        { faction: 1, type: 'bunker',    x: 340, y: 232, w: 120, h: 72, hp: 220 },
        { faction: 1, type: 'wall',      x: 607, y: 268, w: 88,  h: 56, hp: 150 },
        { faction: 1, type: 'barrel',    x: 240, y: 294, w: 34,  h: 42, hp: 30 },
        { faction: 1, type: 'barrel',    x: 526, y: 294, w: 34,  h: 42, hp: 30 },
        { faction: 1, type: 'sandbag',   x: 135, y: 380, w: 82,  h: 30, hp: 75 },
        { faction: 1, type: 'crate',     x: 265, y: 375, w: 44,  h: 38, hp: 50 },
        { faction: 1, type: 'barrel',    x: 345, y: 371, w: 34,  h: 42, hp: 30 },
        { faction: 1, type: 'crate',     x: 421, y: 375, w: 44,  h: 38, hp: 50 },
        { faction: 1, type: 'sandbag',   x: 583, y: 380, w: 82,  h: 30, hp: 75 }
      ]
    },
    {
      id: 3,
      name: 'STAGE 3 - 焦土补给线',
      theme: 'canyon',
      targetProgress: 230,
      spawnInterval: 1.42,
      maxEnemies: 7,
      enemyWeights: { rifleman: 0.30, grenadier: 0.35, rusher: 0.35 },
      bosses: [
        { type: 'jeep', spawnAt: 104 },
        { type: 'jeep', spawnAt: 180 }
      ],
      covers: [
        { faction: 0, type: 'roadblock', x: 65,  y: 456, w: 85, h: 50, hp: 240 },
        { faction: 0, type: 'roadblock', x: 165, y: 456, w: 85, h: 50, hp: 240 },
        { faction: 0, type: 'roadblock', x: 265, y: 456, w: 85, h: 50, hp: 240 },
        { faction: 0, type: 'roadblock', x: 450, y: 456, w: 85, h: 50, hp: 240 },
        { faction: 0, type: 'roadblock', x: 550, y: 456, w: 85, h: 50, hp: 240 },
        { faction: 0, type: 'roadblock', x: 650, y: 456, w: 85, h: 50, hp: 240 },
        { faction: 1, type: 'wall',      x: 130, y: 248, w: 96, h: 58, hp: 170 },
        { faction: 1, type: 'bunker',    x: 352, y: 238, w: 96, h: 66, hp: 240 },
        { faction: 1, type: 'wall',      x: 574, y: 248, w: 96, h: 58, hp: 170 },
        { faction: 1, type: 'barrel',    x: 180, y: 368, w: 34, h: 42, hp: 30 },
        { faction: 1, type: 'crate',     x: 255, y: 372, w: 44, h: 38, hp: 55 },
        { faction: 1, type: 'barrel',    x: 335, y: 368, w: 34, h: 42, hp: 30 },
        { faction: 1, type: 'crate',     x: 410, y: 372, w: 44, h: 38, hp: 55 },
        { faction: 1, type: 'barrel',    x: 485, y: 368, w: 34, h: 42, hp: 30 },
        { faction: 1, type: 'crate',     x: 555, y: 372, w: 44, h: 38, hp: 55 }
      ]
    },
    {
      id: 4,
      name: 'STAGE 4 - 钢铁要塞外围',
      theme: 'fortress',
      targetProgress: 280,
      spawnInterval: 1.28,
      maxEnemies: 8,
      enemyWeights: { rifleman: 0.25, grenadier: 0.35, rusher: 0.40 },
      bosses: [
        { type: 'chopper', spawnAt: 126 }
      ],
      covers: [
        { faction: 0, type: 'roadblock', x: 55,  y: 456, w: 80,  h: 50, hp: 240 },
        { faction: 0, type: 'roadblock', x: 210, y: 456, w: 80,  h: 50, hp: 240 },
        { faction: 0, type: 'roadblock', x: 360, y: 456, w: 80,  h: 50, hp: 240 },
        { faction: 0, type: 'roadblock', x: 510, y: 456, w: 80,  h: 50, hp: 240 },
        { faction: 0, type: 'roadblock', x: 665, y: 456, w: 80,  h: 50, hp: 240 },
        { faction: 1, type: 'bunker',    x: 130, y: 232, w: 110, h: 70, hp: 250 },
        { faction: 1, type: 'bunker',    x: 345, y: 232, w: 110, h: 70, hp: 250 },
        { faction: 1, type: 'bunker',    x: 560, y: 232, w: 110, h: 70, hp: 250 },
        { faction: 1, type: 'barrel',    x: 285, y: 268, w: 34,  h: 42, hp: 30 },
        { faction: 1, type: 'barrel',    x: 481, y: 268, w: 34,  h: 42, hp: 30 },
        { faction: 1, type: 'sandbag',   x: 95,  y: 378, w: 80,  h: 30, hp: 85 },
        { faction: 1, type: 'crate',     x: 225, y: 374, w: 44,  h: 38, hp: 60 },
        { faction: 1, type: 'sandbag',   x: 360, y: 378, w: 80,  h: 30, hp: 85 },
        { faction: 1, type: 'crate',     x: 531, y: 374, w: 44,  h: 38, hp: 60 },
        { faction: 1, type: 'sandbag',   x: 625, y: 378, w: 80,  h: 30, hp: 85 }
      ]
    },
    {
      id: 5,
      name: 'STAGE 5 - 最终决战阵地',
      theme: 'night',
      targetProgress: 330,
      spawnInterval: 1.15,
      maxEnemies: 9,
      enemyWeights: { rifleman: 0.20, grenadier: 0.40, rusher: 0.40 },
      bosses: [
        { type: 'jeep', spawnAt: 149 },
        { type: 'chopper', spawnAt: 240 }
      ],
      covers: [
        { faction: 0, type: 'roadblock', x: 75,  y: 456, w: 85,  h: 50, hp: 260 },
        { faction: 0, type: 'roadblock', x: 240, y: 456, w: 85,  h: 50, hp: 260 },
        { faction: 0, type: 'roadblock', x: 475, y: 456, w: 85,  h: 50, hp: 260 },
        { faction: 0, type: 'roadblock', x: 640, y: 456, w: 85,  h: 50, hp: 260 },
        { faction: 1, type: 'bunker',    x: 95,  y: 240, w: 104, h: 68, hp: 260 },
        { faction: 1, type: 'bunker',    x: 348, y: 228, w: 104, h: 72, hp: 280 },
        { faction: 1, type: 'bunker',    x: 601, y: 240, w: 104, h: 68, hp: 260 },
        { faction: 1, type: 'barrel',    x: 245, y: 294, w: 34,  h: 42, hp: 30 },
        { faction: 1, type: 'barrel',    x: 521, y: 294, w: 34,  h: 42, hp: 30 },
        { faction: 1, type: 'crate',     x: 155, y: 376, w: 44,  h: 38, hp: 65 },
        { faction: 1, type: 'barrel',    x: 275, y: 374, w: 34,  h: 42, hp: 30 },
        { faction: 1, type: 'crate',     x: 378, y: 376, w: 44,  h: 38, hp: 65 },
        { faction: 1, type: 'barrel',    x: 491, y: 374, w: 34,  h: 42, hp: 30 },
        { faction: 1, type: 'crate',     x: 595, y: 376, w: 44,  h: 38, hp: 65 }
      ]
    }
  ]
};