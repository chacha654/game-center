import { COLS, ROWS, TILE } from './config.js';
import { gameState, sniper } from './state.js';

export function buildDungeonMap() {
    const layout = [
        "1111111111111111111111",
        "1200001100000000110001",
        "1000001100000000110001",
        "1001100000111100000001",
        "1001100000111100000001",
        "1000000000000000001001",
        "1111001100000000111031",
        "1111001100000000111031",
        "1000000000000000001001",
        "1001100000111100000001",
        "1001100000111100000001",
        "1000001100000000110001",
        "1200001100000000110001",
        "1111111111111111111111"
    ];

    gameState.grid = [];
    gameState.spawners = [];

    for (let r = 0; r < ROWS; r++) {
        const row = [];
        for (let c = 0; c < COLS; c++) {
            const ch = parseInt(layout[r][c], 10);
            row.push(ch);
            if (ch === TILE.SPAWNER) {
                gameState.spawners.push({ c, r });
            } else if (ch === TILE.RIFT) {
                gameState.riftPos = { c, r };
            }
        }
        gameState.grid.push(row);
    }

    // 狙击手站在裂隙（c=20, r=6）正右侧（c=21, r=6）
    sniper.x = gameState.riftPos.c + 1.5;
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