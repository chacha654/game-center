import { COLS, ROWS, TILE, TRAP_TYPES, BEAST_TYPES, WAVES_CONFIG, UPGRADES_CONFIG } from './config.js';
import { gameState, sniper, input, view, getUpgradeMult } from './state.js';
import { buildDungeonMap, computeFlowField } from './map.js';
import { sfx } from './sound.js';

// 由 main.js 注入 UI 回调，避免循环依赖
let uiHooks = {
    updateHUD: () => { },
    showToast: () => { },
    selectTool: () => { },
    openGameOver: () => { }
};

export function registerCombatUI(hooks) {
    uiHooks = { ...uiHooks, ...hooks };
}

// ==================== 特效辅助 ====================
export function spawnParticles(wx, wy, color, count) {
    for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.2 + Math.random() * 3.5;
        const life = 0.25 + Math.random() * 0.3;
        gameState.particles.push({
            x: wx,
            y: wy,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            color,
            size: 2 + Math.random() * 2.5,
            life,
            maxLife: life
        });
    }
}

export function addFloatingText(wx, wy, text, color = '#ffffff', size = 14) {
    gameState.floatingTexts.push({
        x: wx,
        y: wy,
        text,
        color,
        size,
        life: 0.95
    });
}

// ==================== 陷阱建造与拆除 ====================
export function getTrapAt(c, r) {
    return gameState.traps.find(t => t.c === c && t.r === r);
}

export function findArrowWallDirection(c, r) {
    const dirs = [
        { dc: 0, dr: 1 },
        { dc: 0, dr: -1 },
        { dc: 1, dr: 0 },
        { dc: -1, dr: 0 }
    ];
    let bestDir = null;
    let bestScore = -1;

    for (const d of dirs) {
        const nc = c + d.dc;
        const nr = r + d.dr;
        if (nc >= 0 && nc < COLS && nr >= 0 && nr < ROWS && gameState.grid[nr][nc] === TILE.FLOOR) {
            let span = 0;
            for (let step = 1; step <= 5; step++) {
                const sc = c + d.dc * step;
                const sr = r + d.dr * step;
                if (sc < 0 || sc >= COLS || sr < 0 || sr >= ROWS || gameState.grid[sr][sc] === TILE.WALL) break;
                span++;
            }
            if (span > bestScore) {
                bestScore = span;
                bestDir = d;
            }
        }
    }
    return bestDir;
}

export function canPlaceTrap(trapId, c, r) {
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return { ok: false, reason: '超出边界' };
    const cfg = TRAP_TYPES[trapId];
    if (!cfg) return { ok: false, reason: '未知陷阱' };

    const tile = gameState.grid[r][c];
    if (getTrapAt(c, r)) return { ok: false, reason: '该位置已有陷阱' };

    if (cfg.placement === 'floor') {
        if (tile !== TILE.FLOOR) return { ok: false, reason: '必须放置在石板地面上' };
        if (trapId === 'barricade') {
            const testField = computeFlowField({ c, r });
            if (!testField) return { ok: false, reason: '无法完全封死野兽前往裂隙的路线！' };
        }
    } else if (cfg.placement === 'wall') {
        if (tile !== TILE.WALL) return { ok: false, reason: '必须安装在石墙上' };
        if (!findArrowWallDirection(c, r)) return { ok: false, reason: '墙壁必须紧邻通道' };
    }

    if (gameState.gold < cfg.cost) {
        return { ok: false, reason: `金币不足 (需要 ${cfg.cost})` };
    }

    return { ok: true };
}

export function tryPlaceTrap(trapId, c, r) {
    const check = canPlaceTrap(trapId, c, r);
    if (!check.ok) {
        uiHooks.showToast(check.reason, 'error');
        return;
    }

    const cfg = TRAP_TYPES[trapId];
    gameState.gold -= cfg.cost;

    gameState.traps.push({
        id: Math.random().toString(36).slice(2),
        type: trapId,
        c,
        r,
        cost: cfg.cost,
        cooldownTimer: 0,
        activeAnim: 0,
        dir: cfg.placement === 'wall' ? findArrowWallDirection(c, r) : null
    });

    if (trapId === 'barricade') {
        gameState.flowField = computeFlowField();
    }

    sfx.playTrapPlace();
    spawnParticles(c + 0.5, r + 0.5, cfg.color, 10);
    uiHooks.updateHUD();
}

export function trySellTrap(c, r) {
    const idx = gameState.traps.findIndex(t => t.c === c && t.r === r);
    if (idx === -1) return;

    const trap = gameState.traps[idx];
    const rate = gameState.phase === 'BUILD' ? 1.0 : 0.5;
    const refund = Math.floor(trap.cost * rate);

    gameState.traps.splice(idx, 1);
    gameState.gold += refund;

    if (trap.type === 'barricade') {
        gameState.flowField = computeFlowField();
    }

    sfx.playSell();
    addFloatingText(c + 0.5, r + 0.3, `+${refund} 🪙`, '#34d399', 15);
    spawnParticles(c + 0.5, r + 0.5, '#fbbf24', 8);
    uiHooks.updateHUD();
}

// ==================== 幕后狙击与箭雨 ====================
export function findTargetNearCrosshair(wx, wy) {
    const assistRad = sniper.baseAssistRadius * (1 + (getUpgradeMult('sniperRate') - 1) * 0.5);
    let bestBeast = null;
    let bestScore = Infinity;

    for (const b of gameState.beasts) {
        if (b.hp <= 0) continue;
        const dist = Math.hypot(b.x - wx, b.y - wy);
        if (dist <= assistRad + b.radius && dist < bestScore) {
            bestScore = dist;
            bestBeast = b;
        }
    }
    return bestBeast;
}

export function fireSniperBolt() {
    if (sniper.shootCooldown > 0) return;

    const rateMult = getUpgradeMult('sniperRate');
    const dmgMult = getUpgradeMult('sniperDmg');
    sniper.shootCooldown = sniper.baseShootInterval / rateMult;
    sniper.recoilAnim = 1.0;

    const wx = input.mouseX / view.tileSize;
    const wy = input.mouseY / view.tileSize;
    const targetBeast = findTargetNearCrosshair(wx, wy);

    const aimX = targetBeast ? targetBeast.x : wx;
    const aimY = targetBeast ? targetBeast.y : wy;

    // 从地图内裂隙右侧的狙击手站位射出
    const dx = aimX - sniper.x;
    const dy = aimY - sniper.y;
    const dist = Math.max(0.1, Math.hypot(dx, dy));
    sniper.aimAngle = Math.atan2(dy, dx);
    const speed = 28;

    sfx.playSnipe();

    gameState.projectiles.push({
        kind: 'sniperBolt',
        x: sniper.x + (dx / dist) * 0.35,
        y: sniper.y + (dy / dist) * 0.35,
        vx: (dx / dist) * speed,
        vy: (dy / dist) * speed,
        targetX: aimX,
        targetY: aimY,
        targetBeastId: targetBeast ? targetBeast.id : null,
        damage: 42 * dmgMult,
        source: 'sniperBolt',
        color: '#38bdf8',
        pierce: 1,
        life: 1.4
    });
}

export function fireVolleySupport() {
    if (sniper.volleyCooldown > 0) return;

    const volleyMult = getUpgradeMult('volleyPower');
    const dmgMult = getUpgradeMult('sniperDmg');
    sniper.volleyCooldown = sniper.baseVolleyMaxCooldown / volleyMult;

    const wx = input.mouseX > 0 ? input.mouseX / view.tileSize : COLS * 0.5;
    const wy = input.mouseY > 0 ? input.mouseY / view.tileSize : ROWS * 0.5;
    const radius = sniper.baseVolleyRadius * (1 + (volleyMult - 1) * 0.45);
    const damage = 68 * dmgMult;

    sfx.playVolley();
    gameState.screenShake = 0.2;

    gameState.volleyWaves.push({
        x: wx,
        y: wy,
        radius,
        life: 0.45,
        maxLife: 0.45
    });

    for (let i = 0; i < 14; i++) {
        const ang = Math.random() * Math.PI * 2;
        const r = Math.random() * radius * 0.85;
        spawnParticles(wx + Math.cos(ang) * r, wy + Math.sin(ang) * r, '#22d3ee', 3);
    }

    let hitCount = 0;
    for (const b of gameState.beasts) {
        if (b.hp <= 0) continue;
        const dx = b.x - wx;
        const dy = b.y - wy;
        const dist = Math.hypot(dx, dy);
        if (dist <= radius + b.radius) {
            hitCount++;
            damageBeast(b, damage, 'sniperVolley', true);
            b.slowTimer = Math.max(b.slowTimer, 2.2);
            b.slowFactor = Math.min(b.slowFactor, 0.55);
            const pushAng = dist > 0.05 ? Math.atan2(dy, dx) : Math.PI;
            const force = 2.6 / b.weight;
            b.knockbackVx += Math.cos(pushAng) * force;
            b.knockbackVy += Math.sin(pushAng) * force;
        }
    }

    if (hitCount > 0) {
        addFloatingText(wx, wy - 0.5, `🌧️ 箭雨命中 ${hitCount} 目标!`, '#22d3ee', 15);
    }
}

// ==================== 波次与连击伤害 ====================
export function startNextWave() {
    if (gameState.phase !== 'BUILD') return;

    gameState.phase = 'COMBAT';
    sfx.playWaveHorn();
    uiHooks.showToast(`⚔️ 第 ${gameState.wave} 波兽潮来袭！用鼠标狙击掩护陷阱！`, 'warning');

    gameState.spawnQueue = [];
    let waveData;

    if (gameState.wave <= WAVES_CONFIG.length) {
        waveData = WAVES_CONFIG[gameState.wave - 1];
    } else {
        const scale = gameState.wave - WAVES_CONFIG.length;
        waveData = {
            bonus: 350 + scale * 50,
            groups: [
                { type: 'wolf', count: 14 + scale * 3, interval: 0.45 },
                { type: 'boar', count: 10 + scale * 2, interval: 0.75 },
                { type: 'shaman', count: 4 + scale, interval: 1.1 },
                { type: 'bear', count: 3 + Math.floor(scale * 1.2), interval: 1.8 }
            ]
        };
    }

    let delay = 0.5;
    waveData.groups.forEach((grp, gIdx) => {
        for (let i = 0; i < grp.count; i++) {
            const spawner = gameState.spawners[(i + gIdx) % gameState.spawners.length];
            gameState.spawnQueue.push({ delay, type: grp.type, spawner });
            delay += grp.interval;
        }
        delay += 1.2;
    });

    gameState.spawnTimer = 0;
    uiHooks.updateHUD();
}

function spawnBeast(typeId, spawner) {
    const cfg = BEAST_TYPES[typeId];
    const hpMult = 1 + (gameState.wave - 1) * 0.12;
    const maxHp = Math.round(cfg.hp * hpMult);

    gameState.beasts.push({
        id: Math.random().toString(36).slice(2),
        type: typeId,
        x: spawner.c + 0.5,
        y: spawner.r + 0.5,
        hp: maxHp,
        maxHp,
        speed: cfg.speed,
        radius: cfg.radius,
        gold: cfg.gold,
        score: cfg.score,
        riftDamage: cfg.riftDamage,
        weight: cfg.weight,
        bodyColor: cfg.bodyColor,
        earColor: cfg.earColor,
        accent: cfg.accent,
        healer: cfg.healer || false,
        healTimer: 2.0,
        walkPhase: Math.random() * Math.PI * 2,

        slowTimer: 0,
        slowFactor: 1,
        burnTimer: 0,
        burnDps: 0,
        knockbackVx: 0,
        knockbackVy: 0,
        hitFlash: 0,
        comboSources: new Map()
    });
}

function registerComboSource(beast, sourceKey) {
    const now = performance.now();
    beast.comboSources.set(sourceKey, now + 4500);
    for (const [k, exp] of beast.comboSources.entries()) {
        if (exp < now) beast.comboSources.delete(k);
    }
}

function damageBeast(beast, amount, sourceKey, isCrit = false) {
    if (beast.hp <= 0) return;

    registerComboSource(beast, sourceKey);
    beast.hp -= amount;
    beast.hitFlash = 0.12;

    addFloatingText(
        beast.x + (Math.random() - 0.5) * 0.25,
        beast.y - 0.35,
        isCrit ? `💥${Math.round(amount)}` : `${Math.round(amount)}`,
        isCrit ? '#fbbf24' : '#f8fafc',
        isCrit ? 15 : 12
    );

    if (beast.hp <= 0) {
        onBeastKilled(beast);
    }
}

function onBeastKilled(beast) {
    const now = performance.now();
    let activeSources = 0;
    for (const exp of beast.comboSources.values()) {
        if (exp >= now) activeSources++;
    }

    const comboMult = Math.max(1, Math.min(5, activeSources));
    if (comboMult > gameState.maxCombo) {
        gameState.maxCombo = comboMult;
    }

    const greedMult = comboMult > 1 ? getUpgradeMult('comboGreed') : 1;
    const bonusGold = comboMult > 1 ? Math.round(beast.gold * (comboMult - 1) * 0.45 * greedMult) : 0;
    const totalGold = beast.gold + bonusGold;
    const totalScore = beast.score * comboMult;

    gameState.gold += totalGold;
    gameState.score += totalScore;
    gameState.kills += 1;

    spawnParticles(beast.x, beast.y, beast.accent, 14);

    if (comboMult >= 2) {
        sfx.playCombo(comboMult);
        addFloatingText(
            beast.x,
            beast.y - 0.65,
            `🔥 ${comboMult}x 连击! +${totalGold}🪙`,
            '#d8b4fe',
            16 + comboMult
        );
    } else {
        addFloatingText(beast.x, beast.y - 0.45, `+${totalGold}🪙`, '#fbbf24', 13);
    }

    uiHooks.updateHUD();
}

function moveBeastWithWallCollision(ent, dx, dy) {
    const r = ent.radius * 0.78;
    const isBlocked = (nx, ny) => {
        const minC = Math.floor(nx - r);
        const maxC = Math.floor(nx + r);
        const minR = Math.floor(ny - r);
        const maxR = Math.floor(ny + r);
        for (let rr = minR; rr <= maxR; rr++) {
            for (let cc = minC; cc <= maxC; cc++) {
                if (cc < 0 || cc >= COLS || rr < 0 || rr >= ROWS) return true;
                if (gameState.grid[rr][cc] === TILE.WALL) return true;
                const trap = getTrapAt(cc, rr);
                if (trap && trap.type === 'barricade') return true;
            }
        }
        return false;
    };

    if (!isBlocked(ent.x + dx, ent.y)) ent.x += dx;
    if (!isBlocked(ent.x, ent.y + dy)) ent.y += dy;
}

function updateSniper(dt) {
    if (sniper.shootCooldown > 0) sniper.shootCooldown = Math.max(0, sniper.shootCooldown - dt);
    if (sniper.volleyCooldown > 0) sniper.volleyCooldown = Math.max(0, sniper.volleyCooldown - dt);
    if (sniper.recoilAnim > 0) sniper.recoilAnim = Math.max(0, sniper.recoilAnim - dt * 6);

    const wx = input.mouseX / view.tileSize;
    const wy = input.mouseY / view.tileSize;
    sniper.lockedBeast = input.mouseInCanvas ? findTargetNearCrosshair(wx, wy) : null;
    if (input.mouseInCanvas) {
        const aimTargetX = sniper.lockedBeast ? sniper.lockedBeast.x : wx;
        const aimTargetY = sniper.lockedBeast ? sniper.lockedBeast.y : wy;
        sniper.aimAngle = Math.atan2(aimTargetY - sniper.y, aimTargetX - sniper.x);
    }

    if (input.mouseDown && gameState.selectedTool === 'combat' && input.mouseInCanvas) {
        fireSniperBolt();
    }

    const volleyEl = document.getElementById('hud-volley-status');
    if (sniper.volleyCooldown <= 0) {
        volleyEl.textContent = '就绪';
        volleyEl.style.color = '#34d399';
    } else {
        volleyEl.textContent = `${sniper.volleyCooldown.toFixed(1)}s`;
        volleyEl.style.color = '#94a3b8';
    }
}

function updateTraps(dt) {
    const trapMult = getUpgradeMult('trapPower');

    for (const trap of gameState.traps) {
        if (trap.cooldownTimer > 0) trap.cooldownTimer = Math.max(0, trap.cooldownTimer - dt);
        if (trap.activeAnim > 0) trap.activeAnim = Math.max(0, trap.activeAnim - dt * 2.5);

        const cfg = TRAP_TYPES[trap.type];

        if (trap.type === 'tar') {
            for (const b of gameState.beasts) {
                if (Math.floor(b.x) === trap.c && Math.floor(b.y) === trap.r) {
                    b.slowTimer = 0.4;
                    b.slowFactor = cfg.slowFactor;
                    registerComboSource(b, 'tar');
                }
            }
            continue;
        }

        if (cfg.placement === 'floor' && trap.type !== 'barricade') {
            const victims = gameState.beasts.filter(
                b => b.hp > 0 && Math.floor(b.x) === trap.c && Math.floor(b.y) === trap.r
            );

            if (victims.length > 0 && trap.cooldownTimer <= 0) {
                trap.cooldownTimer = cfg.cooldown;
                trap.activeAnim = 1.0;

                if (trap.type === 'spikes') {
                    sfx.playSpike();
                    for (const v of victims) damageBeast(v, cfg.damage * trapMult, 'spikes');
                    spawnParticles(trap.c + 0.5, trap.r + 0.5, '#cbd5e1', 8);
                } else if (trap.type === 'brimstone') {
                    sfx.playFire();
                    for (const v of victims) {
                        damageBeast(v, 14 * trapMult, 'brimstone');
                        v.burnTimer = cfg.burnDuration;
                        v.burnDps = cfg.burnDps * trapMult;
                        registerComboSource(v, 'brimstone');
                    }
                    spawnParticles(trap.c + 0.5, trap.r + 0.5, '#f97316', 12);
                } else if (trap.type === 'flip') {
                    sfx.playFlip();
                    const cellInfo = gameState.flowField[trap.r][trap.c];
                    let pushX = 0, pushY = 0;
                    if (cellInfo && cellInfo.nextC !== -1) {
                        pushX = -(cellInfo.nextC - trap.c);
                        pushY = -(cellInfo.nextR - trap.r);
                    }
                    if (pushX === 0 && pushY === 0) pushX = -1;

                    for (const v of victims) {
                        damageBeast(v, cfg.damage * trapMult, 'flip');
                        const force = (cfg.knockback * 4.5) / v.weight;
                        v.knockbackVx += pushX * force;
                        v.knockbackVy += pushY * force;
                    }
                    spawnParticles(trap.c + 0.5, trap.r + 0.5, '#38bdf8', 10);
                }
            }
        }

        if (trap.type === 'arrowWall' && trap.dir && trap.cooldownTimer <= 0) {
            let triggered = false;
            for (let step = 1; step <= cfg.range; step++) {
                const sc = trap.c + trap.dir.dc * step;
                const sr = trap.r + trap.dir.dr * step;
                if (sc < 0 || sc >= COLS || sr < 0 || sr >= ROWS || gameState.grid[sr][sc] === TILE.WALL) break;
                if (gameState.beasts.some(b => b.hp > 0 && Math.floor(b.x) === sc && Math.floor(b.y) === sr)) {
                    triggered = true;
                    break;
                }
            }

            if (triggered) {
                trap.cooldownTimer = cfg.cooldown;
                trap.activeAnim = 1.0;
                sfx.playArrow();

                const perpX = -trap.dir.dr;
                const perpY = trap.dir.dc;
                [-0.24, 0, 0.24].forEach(offset => {
                    gameState.projectiles.push({
                        kind: 'wallArrow',
                        x: trap.c + 0.5 + trap.dir.dc * 0.45 + perpX * offset,
                        y: trap.r + 0.5 + trap.dir.dr * 0.45 + perpY * offset,
                        vx: trap.dir.dc * 12,
                        vy: trap.dir.dr * 12,
                        damage: cfg.damage * trapMult,
                        source: 'arrowWall',
                        color: '#fbbf24',
                        pierce: 3,
                        hitIds: new Set(),
                        life: 0.55
                    });
                });
            }
        }
    }
}

function updateBeasts(dt) {
    for (let i = gameState.beasts.length - 1; i >= 0; i--) {
        const b = gameState.beasts[i];
        if (b.hp <= 0) {
            gameState.beasts.splice(i, 1);
            continue;
        }

        if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
        b.walkPhase += dt * b.speed * 4.5;

        if (b.slowTimer > 0) {
            b.slowTimer -= dt;
        } else {
            b.slowFactor = 1.0;
        }

        if (b.burnTimer > 0) {
            b.burnTimer -= dt;
            b.hp -= b.burnDps * dt;
            if (Math.random() < 0.25) spawnParticles(b.x, b.y - 0.2, '#f97316', 1);
            if (b.hp <= 0) {
                onBeastKilled(b);
                gameState.beasts.splice(i, 1);
                continue;
            }
        }

        if (b.healer) {
            b.healTimer -= dt;
            if (b.healTimer <= 0) {
                b.healTimer = 3.2;
                let healedAny = false;
                for (const ally of gameState.beasts) {
                    if (ally !== b && ally.hp > 0 && ally.hp < ally.maxHp) {
                        if (Math.hypot(ally.x - b.x, ally.y - b.y) <= 2.2) {
                            ally.hp = Math.min(ally.maxHp, ally.hp + ally.maxHp * 0.14);
                            healedAny = true;
                        }
                    }
                }
                if (healedAny) {
                    spawnParticles(b.x, b.y, '#d8b4fe', 8);
                    addFloatingText(b.x, b.y - 0.4, '💚 萨满愈合', '#d8b4fe', 11);
                }
            }
        }

        if (Math.abs(b.knockbackVx) > 0.05 || Math.abs(b.knockbackVy) > 0.05) {
            moveBeastWithWallCollision(b, b.knockbackVx * dt, b.knockbackVy * dt);
            b.knockbackVx *= Math.pow(0.05, dt);
            b.knockbackVy *= Math.pow(0.05, dt);
        }

        const bc = Math.floor(b.x);
        const br = Math.floor(b.y);

        if (bc >= 0 && bc < COLS && br >= 0 && br < ROWS && gameState.grid[br][bc] === TILE.RIFT) {
            onBeastReachedRift(b);
            gameState.beasts.splice(i, 1);
            continue;
        }

        const cell = (gameState.flowField[br] && gameState.flowField[br][bc]) ? gameState.flowField[br][bc] : null;
        if (cell && cell.nextC !== -1) {
            const targetX = cell.nextC + 0.5;
            const targetY = cell.nextR + 0.5;
            const dx = targetX - b.x;
            const dy = targetY - b.y;
            const dist = Math.hypot(dx, dy);

            if (dist > 0.01) {
                const effSpeed = b.speed * b.slowFactor;
                moveBeastWithWallCollision(b, (dx / dist) * effSpeed * dt, (dy / dist) * effSpeed * dt);
            }
        }
    }
}

function updateProjectiles(dt) {
    for (let i = gameState.projectiles.length - 1; i >= 0; i--) {
        const p = gameState.projectiles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (p.kind === 'wallArrow') {
            const pc = Math.floor(p.x);
            const pr = Math.floor(p.y);
            if (pc < 0 || pc >= COLS || pr < 0 || pr >= ROWS || gameState.grid[pr][pc] === TILE.WALL || p.life <= 0) {
                gameState.projectiles.splice(i, 1);
                continue;
            }
        } else if (p.life <= 0) {
            gameState.projectiles.splice(i, 1);
            continue;
        }

        let hit = false;
        for (const b of gameState.beasts) {
            if (b.hp <= 0) continue;
            if (p.hitIds && p.hitIds.has(b.id)) continue;

            const hitRadius = p.kind === 'sniperBolt' ? b.radius + 0.24 : b.radius + 0.16;
            if (Math.hypot(b.x - p.x, b.y - p.y) <= hitRadius) {
                if (p.hitIds) p.hitIds.add(b.id);
                const isHeadshot = p.kind === 'sniperBolt' && p.targetBeastId === b.id;
                damageBeast(b, p.damage, p.source, isHeadshot);
                spawnParticles(p.x, p.y, p.color, p.kind === 'sniperBolt' ? 8 : 5);
                p.pierce -= 1;
                if (p.pierce <= 0) {
                    gameState.projectiles.splice(i, 1);
                    hit = true;
                    break;
                }
            }
        }

        if (!hit && p.kind === 'sniperBolt') {
            if (Math.hypot(p.x - p.targetX, p.y - p.targetY) <= 0.35) {
                spawnParticles(p.targetX, p.targetY, '#94a3b8', 4);
                gameState.projectiles.splice(i, 1);
            }
        }
    }
}

function updateEffects(dt) {
    for (let i = gameState.particles.length - 1; i >= 0; i--) {
        const pt = gameState.particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.life <= 0) gameState.particles.splice(i, 1);
    }

    for (let i = gameState.floatingTexts.length - 1; i >= 0; i--) {
        const ft = gameState.floatingTexts[i];
        ft.life -= dt;
        ft.y -= 0.75 * dt;
        if (ft.life <= 0) gameState.floatingTexts.splice(i, 1);
    }

    for (let i = gameState.volleyWaves.length - 1; i >= 0; i--) {
        const vw = gameState.volleyWaves[i];
        vw.life -= dt;
        if (vw.life <= 0) gameState.volleyWaves.splice(i, 1);
    }
}

function onBeastReachedRift(beast) {
    gameState.riftHp = Math.max(0, gameState.riftHp - beast.riftDamage);
    gameState.screenShake = 0.25;
    sfx.playRiftHit();
    spawnParticles(beast.x, beast.y, '#3b82f6', 20);
    addFloatingText(beast.x, beast.y - 0.5, `⚠️ 裂隙受损 -${beast.riftDamage}!`, '#ef4444', 17);
    uiHooks.updateHUD();

    if (gameState.riftHp <= 0) {
        triggerGameOver(false);
    }
}

function onWaveCleared() {
    const waveData = WAVES_CONFIG[Math.min(gameState.wave - 1, WAVES_CONFIG.length - 1)];
    const bonus = waveData ? waveData.bonus : 350;
    gameState.gold += bonus;
    gameState.score += bonus * 2;

    if (!gameState.endless && gameState.wave >= gameState.maxWaves) {
        triggerGameOver(true);
        return;
    }

    gameState.wave += 1;
    gameState.phase = 'BUILD';
    uiHooks.showToast(`✨ 波次击退！获得守卫赏金 +${bonus} 金币`, 'success');
    uiHooks.updateHUD();
}

function triggerGameOver(victory) {
    gameState.phase = 'GAMEOVER';
    uiHooks.openGameOver(victory);
    uiHooks.updateHUD();
}

export function update(dt) {
    if (gameState.phase === 'GAMEOVER') return;

    if (gameState.screenShake > 0) {
        gameState.screenShake = Math.max(0, gameState.screenShake - dt);
    }

    updateSniper(dt);

    if (gameState.phase === 'COMBAT' && gameState.spawnQueue.length > 0) {
        gameState.spawnTimer += dt;
        while (gameState.spawnQueue.length > 0 && gameState.spawnTimer >= gameState.spawnQueue[0].delay) {
            const item = gameState.spawnQueue.shift();
            spawnBeast(item.type, item.spawner);
        }
    }

    updateTraps(dt);
    updateBeasts(dt);
    updateProjectiles(dt);
    updateEffects(dt);

    if (gameState.phase === 'COMBAT' && gameState.spawnQueue.length === 0 && gameState.beasts.length === 0) {
        onWaveCleared();
    }
}

export function resetGame() {
    gameState.phase = 'BUILD';
    gameState.wave = 1;
    gameState.endless = false;
    gameState.riftHp = 20;
    gameState.gold = 650;
    gameState.score = 0;
    gameState.kills = 0;
    gameState.maxCombo = 1;
    gameState.traps = [];
    gameState.beasts = [];
    gameState.projectiles = [];
    gameState.volleyWaves = [];
    gameState.particles = [];
    gameState.floatingTexts = [];
    gameState.spawnQueue = [];
    gameState.upgrades = structuredClone(UPGRADES_CONFIG);

    // 1. 重置狙击手冷却、锁敌与瞄准方向
    sniper.shootCooldown = 0;
    sniper.volleyCooldown = 0;
    sniper.recoilAnim = 0;
    sniper.lockedBeast = null;
    sniper.aimAngle = Math.PI;

    // 2. 重建地图（内部会将 sniper.x / sniper.y 设为裂隙右侧）并计算流场
    buildDungeonMap();
    gameState.flowField = computeFlowField();

    uiHooks.selectTool('combat');
    uiHooks.updateHUD();
}