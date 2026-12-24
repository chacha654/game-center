// 经典FC纵版比例：逻辑分辨率 320 x 420
export const LOGIC_W = 320;
export const LOGIC_H = 420;
export const HUD_H = 34; // 顶部FC经典黑色状态栏高度
export const LEVEL_LENGTH = 3600; // 关卡总推进距离（像素）
export const HIGH_SCORE_STORAGE_KEY = 'fc_gw_hi';

export const WEAPONS = {
    NORMAL: { code: 'N', name: 'RIFLE', color: '#e5e5e5', fireRate: 14, speed: 5.2, damage: 1, range: 160 },
    S:      { code: 'S', name: 'SPREAD', color: '#ff5555', fireRate: 18, speed: 5.0, damage: 1, range: 160 },
    M:      { code: 'M', name: 'MACHINE', color: '#55aaff', fireRate: 6,  speed: 6.2, damage: 1, range: 220 },
    F:      { code: 'F', name: 'FLAME', color: '#ff9922', fireRate: 4,  speed: 3.6, damage: 0.65, range: 100 },
    L:      { code: 'L', name: 'ROCKET', color: '#ffdd44', fireRate: 24, speed: 4.6, damage: 4, range: 240 }
};

export const BULLET_RANGES = {
    TANK_SHELL: 260,
    ENEMY: 160,
    BOSS: 280
};

// 八方向向量查找表 (0:上, 1:右上, 2:右, 3:右下, 4:下, 5:左下, 6:左, 7:左上)
export const DIR_VECTORS = [
    { x: 0, y: -1 },
    { x: 0.707, y: -0.707 },
    { x: 1, y: 0 },
    { x: 0.707, y: 0.707 },
    { x: 0, y: 1 },
    { x: -0.707, y: 0.707 },
    { x: -1, y: 0 },
    { x: -0.707, y: -0.707 }
];

export function vecToDir8(dx, dy) {
    if (dx === 0 && dy === 0) return 0;
    const angle = Math.atan2(dy, dx);
    const octant = Math.round((8 * angle) / (2 * Math.PI) + 8) % 8;
    const map = [2, 3, 4, 5, 6, 7, 0, 1];
    return map[octant];
}

export const SPAWN_CONFIG = {
    patrolStepY: 180,          // 原 95，越大越稀疏
    patrolBaseCount: 1,        // 原 2
    hostageGuards: 1,          // 原 2（每名人质旁看守数）
    bossMaxAdds: 1,            // 原 3
    bossAddChance: 0.15,       // 原 0.35
    enemyFireRateScale: 1.25   // 可选：顺便拉长敌兵开火间隔，减轻压制感
};
