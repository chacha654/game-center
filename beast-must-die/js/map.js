import { COLS, ROWS, TILE, DIFFICULTY_LEVELS, setGridDimensions } from './config.js';
import { gameState, sniper } from './state.js';

// spikes, tar, brimstone, arrowWall, flip, barricade 
export const LEVEL_MAPS = [
    // 第 1 关：原版默认（对称中庭双门）
    {
        name: "瓶颈咽喉",
        desc: "上下双门汇合，适合在中央立柱两侧布防",
        startGold: 600,
        disabledTrapIds: ['tar', 'brimstone', 'arrowWall', 'flip', 'barricade'],
        layout: [
            "11111111111111111",
            "11111111100000001",
            "11111111100000001",
            "11111111100110001",
            "11111111100110001",
            "11111111000110001",
            "11111110001110001",
            "12000000011110001",
            "10000000111100001",
            "11111111111000001",
            "11111111110000001",
            "11111111100000001",
            "11111111100000001",
            "11111111100000031",
            "11111111111111111"
        ]
    },
    // 第 2 关：参照 OMD1《The Hallway》— 死亡长廊
    {
        name: "死亡长廊",
        desc: "单门长直通道，极度适合铺满箭墙、地刺与焦油",
        startGold: 700,
        disabledTrapIds: ['flip', 'barricade'],
        layout: [
            "1111111111111111111",
            "1111111111111111111",
            "1111111111111111111",
            "1111111111111111111",
            "1111111111111111111",
            "1000000000000000001",
            "1200000000000000031",
            "1200000000000000031",
            "1000000000000000001",
            "1111111111111111111",
            "1111111111111111111",
            "1111111111111111111",
            "1111111111111111111",
            "1111111111111111111"
        ]
    },
    // 第 3 关：参照 OMD1《The Corner》— 折返弯道
    {
        name: "折返弯道",
        desc: "S 型连续直角拐弯，每个转角都是完美的箭墙杀戮区",
        startGold: 850,
        disabledTrapIds: ['tar', 'barricade'],
        layout: [
            "11111111111111111111",
            "12001100000011000001",
            "10001100000011000001",
            "11101100110011001101",
            "11101100110011001101",
            "11100000110000001101",
            "11100000110000001131",
            "11111111111111111131",
            "10000000000010000001",
            "12000010000000000001",
            "11111111111111111111",
            "11111111111111111111",
            "11111111111111111111",
            "11111111111111111111"
        ]
    },
    // 第 4 关：参照 OMD1《The Fork》— 三岔分流
    {
        name: "三岔分流",
        desc: "左中右多路汇聚，利用路障可迫使兽群绕进同一条走廊",
        startGold: 950,
        disabledTrapIds: [],
        layout: [
            "1111111111111111111111",
            "1200000000110000000001",
            "1000000000110000000001",
            "1001111100000011110001",
            "1001111100000011110001",
            "1000000000110000000001",
            "1200000000110000000031",
            "1000000000110000000031",
            "1000000000110000000001",
            "1001111100000011110001",
            "1001111100000011110001",
            "1000000000110000000001",
            "1200000000110000000001",
            "1111111111111111111111"
        ]
    },
    // 第 5 关：参照 OMD1《Twin Halls》— 双生回廊
    {
        name: "双生回廊",
        desc: "上下完全隔离的双厅，中段仅有一个汇合口用于集中火力",
        startGold: 1050,
        disabledTrapIds: [],
        layout: [
            "1111111111111111111111",
            "1200000000000000000021",
            "1000001111111111000001",
            "1000000000000000000001",
            "1111111100000011111111",
            "1111111100000011111111",
            "1000000000000000000031",
            "1000000000000000000031",
            "1111111100000011111111",
            "1111111100000011111111",
            "1000000000000000000001",
            "1000001111111111000001",
            "1200000000000000000021",
            "1111111111111111111111"
        ]
    },
    // 第 6 关：参照 OMD1《Chokepoint》— 瓶颈咽喉
    {
        name: "双门中庭",
        desc: "开阔前场在中央收束为 2 格窄喉，火坑与弹簧的绝佳舞台",
        startGold: 1150,
        disabledTrapIds: [],
        layout: [
            "1111111111111111111111",
            "1200001100000000110001",
            "1000001100000000110001",
            "1001100000111100000001",
            "1001100000111100000001",
            "1000000000000000001001",
            "1111001100003000111001",
            "1111001100003000111021",
            "1000000000000000001001",
            "1001100000111100000001",
            "1001100000111100000001",
            "1000001100000000110001",
            "1200001100000000110001",
            "1111111111111111111111"
        ]
    },
    // 第 7 关：参照 OMD1《The Arena》— 斗兽石阵
    {
        name: "斗兽石阵",
        desc: "四柱环绕的开阔竞技场，需要用路障人工制造迷宫杀戮线",
        startGold: 1250,
        disabledTrapIds: [],
        layout: [
            "1111111111111111111111",
            "1200000000000000000001",
            "1000000000000000000001",
            "1000000000000000000001",
            "1000110000110000110001",
            "1000110000110000110001",
            "1000000000000000000001",
            "1200000000000000000031",
            "1200000000000000000031",
            "1000000000000000000001",
            "1000110000110000110001",
            "1000110000110000110001",
            "1000000000000000000001",
            "1000000000000000000001",
            "1200000000000000000001",
            "1111111111111111111111"
        ]
    },
    // 第 8 关：参照 OMD1《Chaos Chamber》— 混沌十字
    {
        name: "混沌十字",
        desc: "四角出怪向中心十字路口冲锋，极其考验多线狙击与箭雨时机",
        startGold: 1350,
        disabledTrapIds: [],
        layout: [
            "1111111111111111111111",
            "1200000011110000000021",
            "1000000011110000000001",
            "1001110000000011110001",
            "1001110000000011110001",
            "1000000000000000000001",
            "1111000000300000001111",
            "1111000000300000001111",
            "1000000000000000000001",
            "1001110000000011110001",
            "1001110000000011110001",
            "1000000011110000000001",
            "1200000011110000000021",
            "1111111111111111111111"
        ]
    }
];

export function isTrapDisabledForCurrentLevel(trapId) {
    if (DIFFICULTY_LEVELS < 3) return false;

    const currentMap = LEVEL_MAPS[gameState.levelIndex] || LEVEL_MAPS[0];
    return (currentMap.disabledTrapIds || []).includes(trapId);
}

export function buildDungeonMap() {
    const currentMap = LEVEL_MAPS[gameState.levelIndex] || LEVEL_MAPS[0];
    const layout = currentMap.layout;

    let mapRows = layout.length;
    let mapCols = layout.reduce((max, rowStr) => Math.max(max, rowStr.length), 0);
    setGridDimensions(mapCols, mapRows);

    gameState.grid = [];
    gameState.spawners = [];

    for (let r = 0; r < ROWS; r++) {
        const row = [];
        const line = layout[r] || '';
        for (let c = 0; c < COLS; c++) {
            const ch = parseInt(line[c] ?? String(TILE.WALL), 10);
            row.push(ch);
            if (ch === TILE.SPAWNER) {
                gameState.spawners.push({ c, r });
            } else if (ch === TILE.RIFT) {
                gameState.riftPos = { c, r };
            }
        }
        gameState.grid.push(row);
    }

    // 狙击手站在裂隙右侧，若超出最右列则退回裂隙所在列
    const sniperCol = Math.min(COLS - 0.5, gameState.riftPos.c + 1.5);
    sniper.x = sniperCol;
    sniper.y = gameState.riftPos.r + 0.5;
}

export function computeFlowField(tempBlock = null) {
    const field = Array.from({ length: ROWS }, () =>
        Array.from({ length: COLS }, () => ({ dist: Infinity, nextC: -1, nextR: -1 }))
    );

    const blocked = new Set();
    for (const t of gameState.traps) {
        if (t.type === 'barricade') blocked.add(`${t.c},${t.r}`);
    }
    if (tempBlock) blocked.add(`${tempBlock.c},${tempBlock.r}`);

    // 狙击手站位格不让野兽走入，保持站位安全
    const sniperCell = `${Math.floor(sniper.x)},${Math.floor(sniper.y)}`;
    blocked.add(sniperCell);

    const queue = [];
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (gameState.grid[r][c] === TILE.RIFT) {
                field[r][c].dist = 0;
                queue.push({ c, r });
            }
        }
    }

    const dirs = [
        { dc: 1, dr: 0 },
        { dc: -1, dr: 0 },
        { dc: 0, dr: 1 },
        { dc: 0, dr: -1 }
    ];

    let head = 0;
    while (head < queue.length) {
        const curr = queue[head++];
        const currDist = field[curr.r][curr.c].dist;

        for (const d of dirs) {
            const nc = curr.c + d.dc;
            const nr = curr.r + d.dr;
            if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
            if (gameState.grid[nr][nc] === TILE.WALL) continue;
            if (blocked.has(`${nc},${nr}`)) continue;

            if (field[nr][nc].dist > currDist + 1) {
                field[nr][nc].dist = currDist + 1;
                field[nr][nc].nextC = curr.c;
                field[nr][nc].nextR = curr.r;
                queue.push({ c: nc, r: nr });
            }
        }
    }

    for (const sp of gameState.spawners) {
        if (field[sp.r][sp.c].dist === Infinity) return null;
    }

    for (const b of gameState.beasts) {
        const bc = Math.floor(b.x);
        const br = Math.floor(b.y);
        if (bc >= 0 && bc < COLS && br >= 0 && br < ROWS) {
            if (field[br][bc].dist === Infinity) return null;
        }
    }

    return field;
}