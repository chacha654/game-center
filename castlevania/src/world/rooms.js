export const ROOMS = [
    {
        id: 0,
        name: '01 城堡正门',
        gx: 0, gy: 3,
        bgTheme: 'entrance',
        width: 960,
        height: 320,
        explored: true,
        exits: {
            right: { toRoom: 1, spawnX: 20, spawnY: 248 }
        },
        platforms: [
            { x: 0, y: 288, w: 960, h: 32, type: 'solid' },
            { x: 220, y: 236, w: 96, h: 10, type: 'oneway' },
            { x: 380, y: 196, w: 96, h: 10, type: 'oneway' },
            { x: 540, y: 236, w: 96, h: 10, type: 'oneway' },
            { x: 720, y: 204, w: 112, h: 10, type: 'oneway' }
        ],
        candles: [
            { x: 140, y: 264, drop: 'heart' },
            { x: 260, y: 212, drop: 'gold' },
            { x: 420, y: 172, drop: 'heart' },
            { x: 640, y: 264, drop: 'meat' },
            { x: 840, y: 264, drop: 'heart' }
        ],
        enemies: [
            { type: 'skeleton', x: 260, y: 256 },
            { type: 'bat', x: 420, y: 140 },
            { type: 'skeleton', x: 580, y: 256 },
            { type: 'bat', x: 760, y: 150 },
            { type: 'skeleton', x: 860, y: 256 }
        ]
    },
    {
        id: 1,
        name: '02 猩红长廊',
        gx: 1, gy: 3,
        bgTheme: 'corridor',
        width: 960,
        height: 320,
        explored: false,
        exits: {
            left: { toRoom: 0, spawnX: 920, spawnY: 248 },
            right: { toRoom: 2, spawnX: 20, spawnY: 248 },
            bottom: { toRoom: 4, spawnX: 120, spawnY: 36 }
        },
        platforms: [
            { x: 0, y: 288, w: 420, h: 32, type: 'solid' },
            { x: 540, y: 288, w: 420, h: 32, type: 'solid' },
            { x: 420, y: 288, w: 120, h: 10, type: 'oneway' },
            { x: 150, y: 232, w: 96, h: 10, type: 'oneway' },
            { x: 300, y: 188, w: 96, h: 10, type: 'oneway' },
            { x: 560, y: 188, w: 96, h: 10, type: 'oneway' },
            { x: 710, y: 232, w: 96, h: 10, type: 'oneway' }
        ],
        candles: [
            { x: 190, y: 208, drop: 'heart' },
            { x: 340, y: 164, drop: 'gold' },
            { x: 600, y: 164, drop: 'potion' },
            { x: 750, y: 208, drop: 'heart' }
        ],
        enemies: [
            { type: 'axe_armor', x: 240, y: 252 },
            { type: 'ghost', x: 380, y: 150 },
            { type: 'bat', x: 500, y: 130 },
            { type: 'axe_armor', x: 680, y: 252 },
            { type: 'skeleton', x: 840, y: 256 }
        ]
    },
    {
        id: 2,
        name: '03 守护者圣堂',
        gx: 2, gy: 3,
        bgTheme: 'chapel',
        width: 480,
        height: 320,
        explored: false,
        isBossRoom: true,
        bossDefeated: false,
        exits: {
            left: { toRoom: 1, spawnX: 920, spawnY: 248 },
            right: { toRoom: 3, spawnX: 20, spawnY: 248 }
        },
        platforms: [
            { x: 0, y: 288, w: 480, h: 32, type: 'solid' },
            { x: 60, y: 216, w: 80, h: 10, type: 'oneway' },
            { x: 340, y: 216, w: 80, h: 10, type: 'oneway' }
        ],
        candles: [
            { x: 36, y: 264, drop: 'heart' },
            { x: 444, y: 264, drop: 'meat' }
        ],
        enemies: [
            { type: 'boss_great_armor', x: 340, y: 224 }
        ]
    },
    {
        id: 3,
        name: '04 藏书阁',
        gx: 3, gy: 3,
        bgTheme: 'library',
        width: 960,
        height: 320,
        explored: false,
        exits: {
            left: { toRoom: 2, spawnX: 440, spawnY: 248 },
            top: { toRoom: 6, spawnX: 160, spawnY: 248 }
        },
        platforms: [
            { x: 0, y: 288, w: 960, h: 32, type: 'solid' },
            { x: 120, y: 236, w: 112, h: 10, type: 'oneway' },
            { x: 280, y: 184, w: 112, h: 10, type: 'oneway' },
            { x: 140, y: 132, w: 112, h: 10, type: 'oneway' },
            { x: 140, y: 80, w: 80, h: 10, type: 'oneway' },
            { x: 460, y: 216, w: 128, h: 10, type: 'oneway' },
            { x: 640, y: 176, w: 112, h: 10, type: 'oneway' }
        ],
        secretWall: {
            x: 816, y: 192, w: 24, h: 96,
            broken: false,
            rewardType: 'weapon',
            rewardId: 'valmanway',
            rewardX: 888, rewardY: 260
        },
        candles: [
            { x: 170, y: 212, drop: 'heart' },
            { x: 330, y: 160, drop: 'potion' },
            { x: 520, y: 192, drop: 'gold' },
            { x: 690, y: 152, drop: 'heart' }
        ],
        enemies: [
            { type: 'ghost', x: 240, y: 160 },
            { type: 'flame_demon', x: 420, y: 252 },
            { type: 'ghost', x: 560, y: 140 },
            { type: 'flame_demon', x: 720, y: 252 }
        ]
    },
    {
        id: 4,
        name: '05 地下水道',
        gx: 1, gy: 4,
        bgTheme: 'reservoir',
        width: 960,
        height: 320,
        explored: false,
        hasWater: true,
        exits: {
            top: { toRoom: 1, spawnX: 470, spawnY: 248 },
            right: { toRoom: 5, spawnX: 24, spawnY: 248 }
        },
        platforms: [
            { x: 0, y: 288, w: 960, h: 32, type: 'solid' },
            { x: 96, y: 76, w: 80, h: 10, type: 'oneway' },
            { x: 120, y: 136, w: 96, h: 10, type: 'oneway' },
            { x: 160, y: 204, w: 112, h: 10, type: 'oneway' },
            { x: 340, y: 224, w: 128, h: 10, type: 'oneway' },
            { x: 540, y: 204, w: 112, h: 10, type: 'oneway' },
            { x: 720, y: 228, w: 112, h: 10, type: 'oneway' }
        ],
        candles: [
            { x: 200, y: 180, drop: 'heart' },
            { x: 400, y: 200, drop: 'meat' },
            { x: 590, y: 180, drop: 'gold' },
            { x: 770, y: 204, drop: 'heart' }
        ],
        enemies: [
            { type: 'merman', x: 280, y: 256 },
            { type: 'merman', x: 460, y: 256 },
            { type: 'bat', x: 520, y: 140 },
            { type: 'merman', x: 660, y: 256 },
            { type: 'ghost', x: 820, y: 180 }
        ]
    },
    {
        id: 5,
        name: '06 东侧存档室',
        gx: 2, gy: 4,
        bgTheme: 'save',
        width: 480,
        height: 320,
        explored: false,
        isSaveRoom: true,
        exits: {
            left: { toRoom: 4, spawnX: 920, spawnY: 248 }
        },
        platforms: [
            { x: 0, y: 288, w: 480, h: 32, type: 'solid' }
        ],
        candles: [
            { x: 80, y: 264, drop: 'heart' },
            { x: 400, y: 264, drop: 'potion' }
        ],
        enemies: []
    },
    {
        id: 6,
        name: '07 机械钟楼',
        gx: 3, gy: 2,
        bgTheme: 'clocktower',
        width: 960,
        height: 320,
        explored: false,
        exits: {
            bottom: { toRoom: 3, spawnX: 172, spawnY: 48 },
            right: { toRoom: 7, spawnX: 20, spawnY: 248 },
            top: { toRoom: 8, spawnX: 80, spawnY: 248 }
        },
        platforms: [
            { x: 0, y: 288, w: 120, h: 32, type: 'solid' },
            { x: 120, y: 288, w: 80, h: 10, type: 'oneway' },
            { x: 200, y: 288, w: 220, h: 32, type: 'solid' },
            { x: 520, y: 288, w: 440, h: 32, type: 'solid' },
            { x: 240, y: 232, w: 96, h: 10, type: 'oneway' },
            { x: 380, y: 188, w: 112, h: 10, type: 'oneway' },
            { x: 540, y: 148, w: 96, h: 10, type: 'oneway' },
            { x: 700, y: 108, w: 112, h: 10, type: 'oneway' },
            { x: 720, y: 68, w: 80, h: 10, type: 'oneway' },
            { x: 740, y: 224, w: 112, h: 10, type: 'oneway' }
        ],
        candles: [
            { x: 280, y: 208, drop: 'heart' },
            { x: 430, y: 164, drop: 'meat' },
            { x: 580, y: 124, drop: 'heart' },
            { x: 800, y: 200, drop: 'gold' }
        ],
        enemies: [
            { type: 'medusa', x: 360, y: 150 },
            { type: 'axe_armor', x: 580, y: 252 },
            { type: 'medusa', x: 680, y: 110 },
            { type: 'medusa', x: 860, y: 180 },
            { type: 'final_guard', x: 820, y: 250 }
        ]
    },
    {
        id: 7,
        name: '08 炼金实验室',
        gx: 4, gy: 2,
        bgTheme: 'lab',
        width: 960,
        height: 320,
        explored: false,
        exits: {
            left: { toRoom: 6, spawnX: 920, spawnY: 248 }
        },
        platforms: [
            { x: 0, y: 288, w: 960, h: 32, type: 'solid' },
            { x: 160, y: 232, w: 112, h: 10, type: 'oneway' },
            { x: 340, y: 184, w: 112, h: 10, type: 'oneway' },
            { x: 520, y: 224, w: 112, h: 10, type: 'oneway' }
        ],
        secretWall: {
            x: 816, y: 192, w: 24, h: 96,
            broken: false,
            rewardType: 'weapon',
            rewardId: 'mjolnir',
            rewardX: 888, rewardY: 260
        },
        candles: [
            { x: 210, y: 208, drop: 'potion' },
            { x: 390, y: 160, drop: 'heart' },
            { x: 570, y: 200, drop: 'meat' }
        ],
        enemies: [
            { type: 'flame_demon', x: 280, y: 252 },
            { type: 'ghost', x: 440, y: 140 },
            { type: 'flame_demon', x: 620, y: 252 },
            { type: 'final_guard', x: 740, y: 250 }
        ]
    },
    {
        id: 8,
        name: '09 斗技场',
        gx: 3, gy: 1,
        bgTheme: 'arena',
        width: 480,
        height: 320,
        explored: false,
        isBossRoom: true,
        bossDefeated: false,
        exits: {
            bottom: { toRoom: 6, spawnX: 750, spawnY: 44 },
            right: { toRoom: 9, spawnX: 20, spawnY: 248 },
            top: { toRoom: 10, spawnX: 80, spawnY: 248 }
        },
        platforms: [
            { x: 0, y: 288, w: 40, h: 32, type: 'solid' },
            { x: 40, y: 288, w: 80, h: 10, type: 'oneway' },
            { x: 120, y: 288, w: 360, h: 32, type: 'solid' },
            { x: 64, y: 212, w: 88, h: 10, type: 'oneway' },
            { x: 328, y: 212, w: 88, h: 10, type: 'oneway' },
            { x: 190, y: 152, w: 100, h: 10, type: 'oneway' },
            { x: 56, y: 92, w: 80, h: 10, type: 'oneway' }
        ],
        candles: [
            { x: 24, y: 264, drop: 'heart' },
            { x: 452, y: 264, drop: 'meat' }
        ],
        enemies: [
            { type: 'boss_death', x: 340, y: 160 }
        ]
    },
    {
        id: 9,
        name: '10 西侧存档室',
        gx: 4, gy: 1,
        bgTheme: 'save',
        width: 480,
        height: 320,
        explored: false,
        isSaveRoom: true,
        exits: {
            left: { toRoom: 8, spawnX: 440, spawnY: 248 }
        },
        platforms: [
            { x: 0, y: 288, w: 480, h: 32, type: 'solid' }
        ],
        candles: [
            { x: 80, y: 264, drop: 'meat' },
            { x: 400, y: 264, drop: 'potion' }
        ],
        enemies: []
    },
    {
        id: 10,
        name: '11 恶魔城最上部',
        gx: 3, gy: 0,
        bgTheme: 'keep',
        width: 960,
        height: 320,
        explored: false,
        exits: {
            bottom: { toRoom: 8, spawnX: 88, spawnY: 64 },
            right: { toRoom: 11, spawnX: 24, spawnY: 248 }
        },
        platforms: [
            { x: 0, y: 288, w: 40, h: 32, type: 'solid' },
            { x: 40, y: 288, w: 80, h: 10, type: 'oneway' },
            { x: 120, y: 288, w: 840, h: 32, type: 'solid' },
            { x: 220, y: 236, w: 128, h: 10, type: 'oneway' },
            { x: 420, y: 192, w: 128, h: 10, type: 'oneway' },
            { x: 620, y: 236, w: 128, h: 10, type: 'oneway' }
        ],
        candles: [
            { x: 280, y: 212, drop: 'meat' },
            { x: 480, y: 168, drop: 'potion' },
            { x: 680, y: 212, drop: 'heart' }
        ],
        enemies: [
            { type: 'final_guard', x: 320, y: 250 },
            { type: 'medusa', x: 460, y: 140 },
            { type: 'flame_demon', x: 600, y: 252 },
            { type: 'final_guard', x: 780, y: 250 }
        ]
    },
    {
        id: 11,
        name: '12 混沌王座',
        gx: 4, gy: 0,
        bgTheme: 'throne',
        width: 480,
        height: 320,
        explored: false,
        isBossRoom: true,
        bossDefeated: false,
        exits: {
            left: { toRoom: 10, spawnX: 920, spawnY: 248 }
        },
        platforms: [
            { x: 0, y: 288, w: 480, h: 32, type: 'solid' },
            { x: 56, y: 214, w: 88, h: 10, type: 'oneway' },
            { x: 336, y: 214, w: 88, h: 10, type: 'oneway' },
            { x: 192, y: 156, w: 96, h: 10, type: 'oneway' }
        ],
        candles: [
            { x: 24, y: 264, drop: 'meat' },
            { x: 452, y: 264, drop: 'potion' }
        ],
        enemies: [
            { type: 'boss_dracula', x: 340, y: 224 }
        ]
    }
];
