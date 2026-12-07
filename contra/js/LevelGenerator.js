import { TILE, ROWS } from "./Config.js";

export function createDefaultLevelData() {
    const cols = 750;
    const grid = Array.from({ length: ROWS }, () => Array(cols).fill(0));
    const spawns = [];

    const addPlatform = (startCol, endCol, row) => {
        for (let c = startCol; c <= endCol; c++) {
            if (c >= 0 && c < cols && row >= 0 && row < ROWS) {
                grid[row][c] = 2;
            }
        }
    };

    const bossCols = [143, 293, 443, 593, 740];

    // 将 750 列划分为 5 个 150 列的战区，每区末放置一座强化 Boss
    for (let zone = 0; zone < 5; zone++) {
        const base = zone * 150;
        const bossCol = bossCols[zone];

        // 1. 地形生成（Boss 战区前 14 列至后 14 列保证平整地面以便走位）
        for (let offset = 0; offset < 150; offset++) {
            const c = base + offset;
            if (c >= cols) break;

            const nearBoss = Math.abs(c - bossCol) <= 14;
            const nearStart = c < 12;

            if (!nearBoss && !nearStart && ((offset >= 24 && offset <= 34) || (offset >= 64 && offset <= 75) || (offset >= 102 && offset <= 110))) {
                // 水域战壕
                grid[17][c] = 3;
                grid[18][c] = 3;
                grid[19][c] = 1;
            } else if (!nearBoss && !nearStart && ((offset >= 45 && offset <= 48) || (offset >= 88 && offset <= 91 && zone >= 1))) {
                // 深渊跳台缺口（随关卡深入略增）
            } else {
                grid[17][c] = 1;
                grid[18][c] = 1;
                grid[19][c] = 1;
            }
        }

        // 2. 分层跳跃平台
        addPlatform(base + 6,   base + 14, 13);
        addPlatform(base + 12,  base + 21, 9);
        addPlatform(base + 18,  base + 24, 13);
        addPlatform(base + 26,  base + 34, 13);
        addPlatform(base + 37,  base + 44, 12);
        addPlatform(base + 50,  base + 59, 13);
        addPlatform(base + 53,  base + 62, 9);
        addPlatform(base + 65,  base + 74, 13);
        addPlatform(base + 77,  base + 87, 13);
        addPlatform(base + 81,  base + 92, 9);
        addPlatform(base + 94,  base + 106, 12);
        addPlatform(base + 109, base + 120, 13);
        addPlatform(base + 113, base + 124, 9);

        // Boss 战区前水平对齐炮台的阶梯跳台
        addPlatform(bossCol - 18, bossCol - 10, 14);
        addPlatform(bossCol - 15, bossCol - 7,  11);
        if (zone >= 1) {
            addPlatform(bossCol - 13, bossCol - 5, 8);
        }
        if (zone >= 3) {
            addPlatform(bossCol - 11, bossCol - 4, 5);
        }

        // 3. 武器胶囊投放（种类随机）
        const weaponPool = ['M', 'S', 'L', 'F'];
        const pickRandomWeapon = () => weaponPool[Math.floor(Math.random() * weaponPool.length)];

        spawns.push({ type: `capsule_${pickRandomWeapon()}`, col: base + 10,    row: 7 });
        spawns.push({ type: `capsule_${pickRandomWeapon()}`, col: base + 42,    row: 7 });
        spawns.push({ type: `capsule_${pickRandomWeapon()}`, col: base + 76,    row: 6 });
        spawns.push({ type: `capsule_${pickRandomWeapon()}`, col: bossCol - 16, row: 8 });

        // 4. 沿途小兵配置
        spawns.push({ type: 'runner', col: base + 20,  row: 16 });
        spawns.push({ type: 'sniper', col: base + 22,  row: 12 });
        spawns.push({ type: 'runner', col: base + 31,  row: 12 });
        spawns.push({ type: 'turret', col: base + 39,  row: 16 });
        spawns.push({ type: 'sniper', col: base + 57,  row: 8 });
        spawns.push({ type: 'runner', col: base + 62,  row: 16 });
        spawns.push({ type: 'turret', col: base + 69,  row: 12 });
        spawns.push({ type: 'sniper', col: base + 85,  row: 8 });
        spawns.push({ type: 'runner', col: base + 95,  row: 16 });
        spawns.push({ type: 'turret', col: base + 100, row: 11 });
        spawns.push({ type: 'sniper', col: base + 117, row: 8 });
        spawns.push({ type: 'runner', col: base + 124, row: 16 });

        if (zone >= 1) {
            spawns.push({ type: 'runner', col: base + 79, row: 16 });
        }
        if (zone >= 2) {
            spawns.push({ type: 'turret', col: base + 115, row: 16 });
        }
        if (zone >= 3) {
            spawns.push({ type: 'sniper', col: base + 41, row: 11 });
        }

        // 5. 每隔 150 列放置一座逐步进化的 Boss
        spawns.push({
            type: 'boss',
            col: bossCol,
            row: 16,
            tier: zone + 1
        });
    }

    return {
        name: "750-COL FORTRESS MARATHON",
        cols,
        grid,
        spawns
    };
}

export function createBossFromSpawn(sp, index, totalBosses) {
    const tier = sp.tier || (index + 1);
    const groundY = (sp.row + 1) * TILE;

    const width = 132 + (tier - 1) * 14;
    const height = 260 + (tier - 1) * 48;
    const maxCoreHp = 60 + (tier - 1) * 42;
    const turretCount = Math.min(5, 1 + tier);
    const coreCount = Math.min(3, Math.ceil(tier / 2));

    const turrets = [];
    const turretZoneTop = 44;
    const turretZoneBottom = height * 0.56;
    for (let t = 0; t < turretCount; t++) {
        const ratio = turretCount === 1 ? 0.5 : t / (turretCount - 1);
        const relY = turretZoneTop + ratio * (turretZoneBottom - turretZoneTop);
        const hp = 16 + (tier - 1) * 6;
        turrets.push({
            relX: -12,
            relY,
            hp,
            maxHp: hp,
            spread: tier >= 3 && t % 2 === 1
        });
    }

    const cores = [];
    const coreZoneTop = height * 0.62;
    const coreZoneBottom = height - 42;
    const perCoreHp = Math.ceil(maxCoreHp / coreCount);
    for (let c = 0; c < coreCount; c++) {
        const ratio = coreCount === 1 ? 0.5 : c / (coreCount - 1);
        const relY = coreZoneTop + ratio * (coreZoneBottom - coreZoneTop);
        cores.push({
            relX: 12,
            relY,
            hp: perCoreHp,
            maxHp: perCoreHp,
            radius: 24 + Math.min(6, tier)
        });
    }

    const titles = [
        'DEFENSE WALL MK-I',
        'HEAVY BASTION MK-II',
        'CITADEL GATE MK-III',
        'IRON FORTRESS MK-IV',
        'OMEGA REACTOR CORE'
    ];

    return {
        tier,
        title: titles[tier - 1] || `BOSS MK-${tier}`,
        isFinal: index === totalBosses - 1,
        x: sp.col * TILE,
        y: groundY - height,
        width,
        height,
        coreHp: maxCoreHp,
        maxCoreHp,
        turrets,
        cores,
        fireTimer: 1.4,
        flashTimer: 0,
        alive: true
    };
}