// 全局游戏配置：通过普通 script 标签加载，不使用 ES Module。
const CONFIG = {
  CANVAS_WIDTH: 640,
  CANVAS_HEIGHT: 480,
  GROUND_Y: 418,             // 主角活动地面高度
  HORIZON_Y: 165,            // 远景地平线高度
  PLAYFIELD_TOP: 90,         // 准星可移动最高 Y 轴
  PLAYFIELD_BOTTOM: 375,     // 准星可移动最低 Y 轴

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
      targetProgress: 100,   // 清空该数值即可过关
      spawnInterval: 2,
      maxEnemies: 5,
      enemyWeights: { rifleman: 0.55, grenadier: 0.25, rusher: 0.20 },
      bossType: 'jeep',      // 进度过半时刷出吉普车小Boss
      covers: [
        { faction: 0, type: 'roadblock',  x: 45,  y: 365, w: 80, h: 32, hp: 220 },
        { faction: 0, type: 'roadblock',  x: 125, y: 365, w: 80, h: 32, hp: 220 },
        { faction: 0, type: 'roadblock', x: 205, y: 365, w: 80, h: 32, hp: 220 },
        { faction: 0, type: 'roadblock', x: 435, y: 365, w: 80, h: 32, hp: 220 },
        { faction: 0, type: 'roadblock', x: 515, y: 365, w: 80, h: 32, hp: 220 },
        { faction: 1, type: 'bunker',  x: 130, y: 200, w: 96, h: 64, hp: 160 },
        { faction: 1, type: 'wall',    x: 414, y: 205, w: 96, h: 58, hp: 140 },
        { faction: 1, type: 'sandbag', x: 95,  y: 300, w: 76, h: 30, hp: 65 },
        { faction: 1, type: 'crate',   x: 225, y: 295, w: 44, h: 38, hp: 45 },
        { faction: 1, type: 'barrel',  x: 298, y: 292, w: 34, h: 42, hp: 30 },
        { faction: 1, type: 'crate',   x: 365, y: 295, w: 44, h: 38, hp: 45 },
        { faction: 1, type: 'sandbag', x: 470, y: 300, w: 76, h: 30, hp: 65 }
      ]
    },
    {
      id: 2,
      name: 'STAGE 2 - 敌军指挥基地',
      theme: 'fortress',
      targetProgress: 140,
      spawnInterval: 1.7,
      maxEnemies: 6,
      enemyWeights: { rifleman: 0.40, grenadier: 0.35, rusher: 0.25 },
      bossType: 'chopper',   // 进度过半时刷出武装直升机小Boss
      covers: [
        { faction: 0, type: 'roadblock', x: 45,  y: 365, w: 80, h: 32, hp: 220 },
        { faction: 0, type: 'roadblock', x: 125, y: 365, w: 80, h: 32, hp: 220 },
        { faction: 0, type: 'roadblock', x: 205, y: 365, w: 80, h: 32, hp: 220 },
        { faction: 0, type: 'roadblock', x: 435, y: 365, w: 80, h: 32, hp: 220 },
        { faction: 0, type: 'roadblock', x: 515, y: 365, w: 80, h: 32, hp: 220 },
        { faction: 1, type: 'bunker',  x: 260, y: 185, w: 120, h: 72, hp: 220 },
        { faction: 1, type: 'wall',    x: 85,  y: 215, w: 88,  h: 56, hp: 150 },
        { faction: 1, type: 'wall',     x: 467, y: 215, w: 88,  h: 56, hp: 150 },
        { faction: 1, type: 'barrel',  x: 195, y: 235, w: 34,  h: 42, hp: 30 },
        { faction: 1, type: 'barrel',  x: 410, y: 235, w: 34,  h: 42, hp: 30 },
        { faction: 1, type: 'sandbag', x: 120, y: 305, w: 82,  h: 30, hp: 75 },
        { faction: 1, type: 'crate',   x: 298, y: 300, w: 44,  h: 38, hp: 50 },
        { faction: 1, type: 'sandbag', x: 438, y: 305, w: 82,  h: 30, hp: 75 }
      ]
    },
    {
      id: 3,
      name: 'STAGE 3 - 焦土补给线',
      theme: 'canyon',
      targetProgress: 180,
      spawnInterval: 1.5,
      maxEnemies: 7,
      enemyWeights: { rifleman: 0.30, grenadier: 0.35, rusher: 0.35 },
      bossType: 'jeep',
      covers: [
        { faction: 0, type: 'roadblock', x: 55,  y: 365, w: 85, h: 32, hp: 240 },
        { faction: 0, type: 'roadblock', x: 145, y: 365, w: 85, h: 32, hp: 240 },
        { faction: 0, type: 'roadblock', x: 410, y: 365, w: 85, h: 32, hp: 240 },
        { faction: 0, type: 'roadblock', x: 500, y: 365, w: 85, h: 32, hp: 240 },
        { faction: 1, type: 'wall',    x: 110, y: 198, w: 96, h: 58, hp: 170 },
        { faction: 1, type: 'bunker',  x: 272, y: 190, w: 96, h: 66, hp: 240 },
        { faction: 1, type: 'wall',    x: 434, y: 198, w: 96, h: 58, hp: 170 },
        { faction: 1, type: 'barrel',  x: 160, y: 295, w: 34, h: 42, hp: 30 },
        { faction: 1, type: 'crate',   x: 225, y: 298, w: 44, h: 38, hp: 55 },
        { faction: 1, type: 'barrel',  x: 303, y: 295, w: 34, h: 42, hp: 30 },
        { faction: 1, type: 'crate',   x: 371, y: 298, w: 44, h: 38, hp: 55 },
        { faction: 1, type: 'barrel',  x: 446, y: 295, w: 34, h: 42, hp: 30 }
      ]
    },
    {
      id: 4,
      name: 'STAGE 4 - 钢铁要塞外围',
      theme: 'fortress',
      targetProgress: 220,
      spawnInterval: 1.35,
      maxEnemies: 7,
      enemyWeights: { rifleman: 0.25, grenadier: 0.35, rusher: 0.40 },
      bossType: 'chopper',
      covers: [
        { faction: 0, type: 'roadblock', x: 45,  y: 365, w: 80, h: 32, hp: 240 },
        { faction: 0, type: 'roadblock', x: 280, y: 365, w: 80, h: 32, hp: 240 },
        { faction: 0, type: 'roadblock', x: 515, y: 365, w: 80, h: 32, hp: 240 },
        { faction: 1, type: 'bunker',  x: 115, y: 185, w: 110, h: 70, hp: 250 },
        { faction: 1, type: 'bunker',  x: 415, y: 185, w: 110, h: 70, hp: 250 },
        { faction: 1, type: 'barrel',  x: 255, y: 215, w: 34,  h: 42, hp: 30 },
        { faction: 1, type: 'barrel',  x: 351, y: 215, w: 34,  h: 42, hp: 30 },
        { faction: 1, type: 'sandbag', x: 85,  y: 302, w: 80,  h: 30, hp: 85 },
        { faction: 1, type: 'crate',   x: 205, y: 298, w: 44,  h: 38, hp: 60 },
        { faction: 1, type: 'sandbag', x: 280, y: 302, w: 80,  h: 30, hp: 85 },
        { faction: 1, type: 'crate',   x: 391, y: 298, w: 44,  h: 38, hp: 60 },
        { faction: 1, type: 'sandbag', x: 475, y: 302, w: 80,  h: 30, hp: 85 }
      ]
    },
    {
      id: 5,
      name: 'STAGE 5 - 最终决战阵地',
      theme: 'night',
      targetProgress: 260,
      spawnInterval: 1.2,
      maxEnemies: 8,
      enemyWeights: { rifleman: 0.20, grenadier: 0.40, rusher: 0.40 },
      bossType: 'chopper',
      covers: [
        { faction: 0, type: 'roadblock', x: 65,  y: 365, w: 85, h: 32, hp: 260 },
        { faction: 0, type: 'roadblock', x: 490, y: 365, w: 85, h: 32, hp: 260 },
        { faction: 1, type: 'bunker',  x: 80,  y: 192, w: 104, h: 68, hp: 260 },
        { faction: 1, type: 'bunker',  x: 268, y: 182, w: 104, h: 72, hp: 280 },
        { faction: 1, type: 'bunker',  x: 456, y: 192, w: 104, h: 68, hp: 260 },
        { faction: 1, type: 'barrel',  x: 205, y: 235, w: 34,  h: 42, hp: 30 },
        { faction: 1, type: 'barrel',  x: 401, y: 235, w: 34,  h: 42, hp: 30 },
        { faction: 1, type: 'crate',   x: 135, y: 300, w: 44,  h: 38, hp: 65 },
        { faction: 1, type: 'barrel',  x: 235, y: 298, w: 34,  h: 42, hp: 30 },
        { faction: 1, type: 'crate',   x: 298, y: 300, w: 44,  h: 38, hp: 65 },
        { faction: 1, type: 'barrel',  x: 371, y: 298, w: 34,  h: 42, hp: 30 },
        { faction: 1, type: 'crate',   x: 461, y: 300, w: 44,  h: 38, hp: 65 }
      ]
    }
  ]
};

/**
 * ============================================================================
 * 2. Web Audio API 复古街机合成音效系统 (零外部音频文件)
 * ============================================================================
 */
