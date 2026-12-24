import { LOGIC_W, LOGIC_H, HUD_H, LEVEL_LENGTH, HIGH_SCORE_STORAGE_KEY, WEAPONS, BULLET_RANGES, DIR_VECTORS, vecToDir8, SPAWN_CONFIG } from './constants.js';

export class GuerrillaGame {
    constructor(audio) {
        this.audio = audio;
        this.state = 'TITLE'; // TITLE, PLAYING, PAUSED, STAGE_CLEAR, GAME_OVER, VICTORY
        this.aimMode = 'MOVE'; // MOVE | MOUSE
        this.keys = {};
        this.mouse = { x: LOGIC_W / 2, y: LOGIC_H / 2, down: false };
        this.stageClearTimer = null;

        this.resetFullGame();
    }

    clearStageClearTimer() {
        if (this.stageClearTimer) {
            clearTimeout(this.stageClearTimer);
            this.stageClearTimer = null;
        }
    }

    resetFullGame() {
        this.clearStageClearTimer();
        this.score = 0;
        this.highScore = parseInt(localStorage.getItem(HIGH_SCORE_STORAGE_KEY) || '20000', 10);
        this.lives = 3;
        this.stage = 1;
        this.rescuedTotal = 0;
        this.killsTotal = 0;
        this.initStage(1);
    }

    initStage(stageNum) {
        this.clearStageClearTimer();
        this.stage = stageNum;
        this.cameraY = 0;
        this.screenShake = 0;
        this.frame = 0;
        this.bossSpawned = false;
        this.boss = null;
        this.stageRescued = 0;
        this.stageKills = 0;

        this.player = {
            x: LOGIC_W / 2,
            y: LOGIC_H - 65,
            dir: 0,
            weapon: 'NORMAL',
            grenades: 8,
            fireTimer: 0,
            grenadeTimer: 0,
            invulnTimer: 120,
            inTank: null,
            animFrame: 0
        };

        this.bullets = [];
        this.grenades = [];
        this.explosions = [];
        this.particles = [];
        this.floatingTexts = [];
        this.obstacles = [];
        this.powerups = [];
        this.hostages = [];
        this.tanks = [];
        this.enemies = [];
        this.bunkers = [];

        this.generateLevelMap();
    }

    generateLevelMap() {
        for (let wy = 620; wy < LEVEL_LENGTH - 240; wy += 110) {
            const pattern = Math.floor(wy / 110) % 4;
            if (pattern === 0) {
                this.obstacles.push({ x: 55, y: wy, w: 22, h: 22, type: 'CRATE', hp: 2 });
                this.obstacles.push({ x: 80, y: wy, w: 22, h: 22, type: 'CRATE', hp: 2 });
                this.obstacles.push({ x: 245, y: wy + 35, w: 36, h: 16, type: 'SANDBAG', hp: 999 });
            } else if (pattern === 1) {
                this.obstacles.push({ x: 0, y: wy, w: 115, h: 28, type: 'WATER', hp: 9999 });
                this.obstacles.push({ x: 205, y: wy, w: 115, h: 28, type: 'WATER', hp: 9999 });
            } else if (pattern === 2) {
                this.bunkers.push({ x: 75, y: wy, hp: 14, maxHp: 14, fireTimer: 40 });
                this.bunkers.push({ x: 245, y: wy - 20, hp: 14, maxHp: 14, fireTimer: 80 });
                this.obstacles.push({ x: 160, y: wy + 25, w: 24, h: 24, type: 'CRATE', hp: 2 });
            } else {
                this.obstacles.push({ x: 45, y: wy, w: 48, h: 14, type: 'WALL', hp: 12 });
                this.obstacles.push({ x: 225, y: wy, w: 48, h: 14, type: 'WALL', hp: 12 });
            }
        }

        const tankSpots = [480, 1550, 2650];
        tankSpots.forEach((ty, idx) => {
            this.tanks.push({
                x: idx % 2 === 0 ? 75 : LOGIC_W - 75,
                y: ty,
                dir: 0,
                turretDir: 0,
                hp: 35,
                maxHp: 35,
                occupied: false,
                fireTimer: 0,
                animFrame: 0
            });
        });

        for (let i = 2; i < 10; i++) {
            const hy = 320 + i * 310;
            const hx = 50 + ((i * 97) % (LOGIC_W - 100));
            this.hostages.push({
                x: hx,
                y: hy,
                rescued: false,
                alive: true,
                runTimer: 0,
                animFrame: 0
            });
            this.enemies.push(this.createEnemy(hx - 24, hy - 14, 'RIFLE'));
            this.enemies.push(this.createEnemy(hx + 24, hy + 10, i % 2 === 0 ? 'GRENADIER' : 'RIFLE'));
        }

        for (let ey = 720; ey < LEVEL_LENGTH - 280; ey += SPAWN_CONFIG.patrolStepY) {
            const count = 2 + (Math.floor(ey / 600) % 2);
            for (let c = 0; c < count; c++) {
                const ex = 35 + ((ey + c * 83) % (LOGIC_W - 70));
                const type = (ey + c) % 4 === 0 ? 'GRENADIER' : 'RIFLE';
                this.enemies.push(this.createEnemy(ex, ey + c * 18, type));
            }
        }
    }

    createEnemy(x, y, type) {
        return {
            x: Math.max(20, Math.min(LOGIC_W - 20, x)),
            y,
            type,
            dir: 4,
            hp: type === 'GRENADIER' ? 2 : 1,
            fireTimer: 40 + Math.floor(Math.random() * 60),
            moveTimer: 0,
            vx: 0,
            vy: 0,
            animFrame: Math.random() * 10
        };
    }

    worldToScreenY(worldY) {
        return LOGIC_H - (worldY - this.cameraY);
    }

    startGame() {
        this.audio.init();
        this.state = 'PLAYING';
        this.audio.startBGM();
    }

    restartGame() {
        this.resetFullGame();
        this.startGame();
    }

    nextStage() {
        this.initStage(this.stage + 1);
        this.state = 'PLAYING';
        this.audio.startBGM();
    }

    togglePause() {
        if (this.state === 'PLAYING' || this.state === 'PAUSED') {
            this.state = this.state === 'PLAYING' ? 'PAUSED' : 'PLAYING';
        }
    }

    addScore(pts, x = null, y = null, label = null, color = '#ffdd44') {
        this.score = Math.max(0, this.score + pts);
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(this.highScore));
        }
        if (x !== null && y !== null) {
            this.floatingTexts.push({
                x, y,
                text: label || (pts >= 0 ? `+${pts}` : `${pts}`),
                color,
                life: 48
            });
        }
    }

    toggleTank() {
        const p = this.player;
        if (p.inTank) {
            const t = p.inTank;
            t.occupied = false;
            p.inTank = null;
            p.x = Math.min(LOGIC_W - 20, t.x + 22);
            p.y = t.y;
            p.invulnTimer = 45;
            this.audio.sfxTankEnter();
            return;
        }
        for (const t of this.tanks) {
            if (!t.occupied && t.hp > 0) {
                const dist = Math.hypot(p.x - t.x, p.y - t.y);
                if (dist < 28) {
                    t.occupied = true;
                    p.inTank = t;
                    p.x = t.x;
                    p.y = t.y;
                    this.audio.sfxTankEnter();
                    this.addScore(200, t.x, t.y - 16, 'TANK IN!', '#55ff55');
                    break;
                }
            }
        }
    }

    playerShoot() {
        const p = this.player;
        if (p.fireTimer > 0) return;

        if (p.inTank) {
            const t = p.inTank;
            p.fireTimer = 22;
            const dv = DIR_VECTORS[t.turretDir];
            this.bullets.push({
                x: t.x + dv.x * 22,
                y: t.y + dv.y * 22,
                vx: dv.x * 5.6,
                vy: dv.y * 5.6,
                fromPlayer: true,
                type: 'TANK_SHELL',
                damage: 6,
                range: BULLET_RANGES.TANK_SHELL,
                traveled: 0
            });
            this.audio.sfxShoot('TANK');
            this.screenShake = 3;
            return;
        }

        const w = WEAPONS[p.weapon];
        p.fireTimer = w.fireRate;
        const dv = DIR_VECTORS[p.dir];
        const muzzleX = p.x + dv.x * 10;
        const muzzleY = p.y + dv.y * 10;
        const baseAngle = Math.atan2(dv.y, dv.x);

        if (p.weapon === 'S') {
            [-0.32, -0.16, 0, 0.16, 0.32].forEach(offset => {
                const a = baseAngle + offset;
                this.bullets.push({
                    x: muzzleX, y: muzzleY,
                    vx: Math.cos(a) * w.speed,
                    vy: Math.sin(a) * w.speed,
                    fromPlayer: true, type: 'S', damage: w.damage,
                    range: w.range, traveled: 0
                });
            });
        } else if (p.weapon === 'F') {
            [-0.14, 0, 0.14].forEach(offset => {
                const a = baseAngle + offset + (Math.random() - 0.5) * 0.1;
                this.bullets.push({
                    x: muzzleX, y: muzzleY,
                    vx: Math.cos(a) * w.speed,
                    vy: Math.sin(a) * w.speed,
                    fromPlayer: true, type: 'F', damage: w.damage, pierce: true,
                    range: w.range, traveled: 0
                });
            });
        } else if (p.weapon === 'L') {
            this.bullets.push({
                x: muzzleX, y: muzzleY,
                vx: dv.x * w.speed,
                vy: dv.y * w.speed,
                fromPlayer: true, type: 'L', damage: w.damage,
                range: w.range, traveled: 0
            });
        } else {
            this.bullets.push({
                x: muzzleX, y: muzzleY,
                vx: dv.x * w.speed,
                vy: dv.y * w.speed,
                fromPlayer: true, type: p.weapon, damage: w.damage,
                range: w.range, traveled: 0
            });
        }

        this.audio.sfxShoot(p.weapon);
    }

    throwGrenade() {
        const p = this.player;
        if (p.grenadeTimer > 0 || p.grenades <= 0) return;
        p.grenades--;
        p.grenadeTimer = 26;
        const dir = p.inTank ? p.inTank.turretDir : p.dir;
        const dv = DIR_VECTORS[dir];
        const dist = 78;

        this.grenades.push({
            startX: p.x,
            startY: p.y,
            targetX: Math.max(16, Math.min(LOGIC_W - 16, p.x + dv.x * dist)),
            targetY: p.y - dv.y * dist,
            progress: 0,
            speed: 0.036,
            fromPlayer: true
        });
        this.audio.sfxGrenadeThrow();
    }

    triggerExplosion(x, y, radius, damage, fromPlayer = true) {
        this.audio.sfxExplosion();
        this.screenShake = Math.max(this.screenShake, radius > 30 ? 8 : 4);
        this.explosions.push({ x, y, radius, timer: 18, maxTimer: 18 });

        for (let i = 0; i < 14; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 1 + Math.random() * 2.8;
            this.particles.push({
                x, y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp,
                color: i % 2 === 0 ? '#ffdd44' : '#ff5522',
                life: 16 + Math.random() * 10
            });
        }

        if (fromPlayer) {
            for (let i = this.obstacles.length - 1; i >= 0; i--) {
                const ob = this.obstacles[i];
                if (ob.type === 'CRATE' || ob.type === 'WALL') {
                    const cx = ob.x + ob.w / 2;
                    const cy = ob.y + ob.h / 2;
                    if (Math.hypot(cx - x, cy - y) <= radius + 14) {
                        ob.hp -= damage;
                        if (ob.hp <= 0) {
                            if (ob.type === 'CRATE') this.spawnRandomPowerup(cx, cy);
                            this.obstacles.splice(i, 1);
                            this.addScore(100, cx, cy);
                        }
                    }
                }
            }

            for (let i = this.enemies.length - 1; i >= 0; i--) {
                const e = this.enemies[i];
                if (Math.hypot(e.x - x, e.y - y) <= radius + 10) {
                    this.killEnemy(i);
                }
            }

            for (let i = this.bunkers.length - 1; i >= 0; i--) {
                const b = this.bunkers[i];
                if (Math.hypot(b.x - x, b.y - y) <= radius + 16) {
                    b.hp -= damage;
                    if (b.hp <= 0) {
                        this.addScore(800, b.x, b.y, '+800 BUNKER!');
                        this.spawnRandomPowerup(b.x, b.y);
                        this.bunkers.splice(i, 1);
                    }
                }
            }

            if (this.boss && this.boss.hp > 0) {
                if (Math.hypot(this.boss.x - x, this.boss.y - y) <= radius + 45) {
                    this.damageBoss(damage);
                }
            }

            for (const h of this.hostages) {
                if (h.alive && !h.rescued && Math.hypot(h.x - x, h.y - y) <= radius + 6) {
                    h.alive = false;
                    this.audio.sfxHostageHurt();
                    this.addScore(-500, h.x, h.y, '-500 HOSTAGE!', '#ff4444');
                }
            }
        } else if (Math.hypot(this.player.x - x, this.player.y - y) <= radius + 6) {
            this.damagePlayer();
        }
    }

    spawnRandomPowerup(x, y) {
        const pool = ['S', 'M', 'F', 'L', 'G', 'G', '1UP'];
        const pick = pool[Math.floor(Math.random() * pool.length)];
        this.powerups.push({ x, y, type: pick, life: 600 });
    }

    killEnemy(index) {
        const e = this.enemies[index];
        this.killsTotal++;
        this.stageKills++;
        this.addScore(e.type === 'GRENADIER' ? 300 : 150, e.x, e.y);
        if (Math.random() < 0.22) {
            this.spawnRandomPowerup(e.x, e.y);
        }
        for (let i = 0; i < 6; i++) {
            this.particles.push({
                x: e.x, y: e.y,
                vx: (Math.random() - 0.5) * 3,
                vy: (Math.random() - 0.5) * 3,
                color: '#ffaa44',
                life: 14
            });
        }
        this.enemies.splice(index, 1);
    }

    damageBoss(dmg) {
        if (!this.boss) return;
        this.boss.hp -= dmg;
        this.boss.hitFlash = 6;
        if (this.boss.hp <= 0) {
            this.boss.hp = 0;
            this.addScore(5000, this.boss.x, this.boss.y, '+5000 BOSS CLEAR!', '#ffdd44');
            for (let k = 0; k < 6; k++) {
                setTimeout(() => {
                    if (this.boss) {
                        this.triggerExplosion(
                            this.boss.x + (Math.random() - 0.5) * 80,
                            this.boss.y + (Math.random() - 0.5) * 50,
                            35, 0, false
                        );
                    }
                }, k * 160);
            }
            this.clearStageClearTimer();
            this.stageClearTimer = setTimeout(() => {
                this.audio.stopBGM();
                this.state = this.stage < 2 ? 'STAGE_CLEAR' : 'VICTORY';
            }, 1200);
        }
    }

    damagePlayer() {
        const p = this.player;
        if (p.invulnTimer > 0) return;

        if (p.inTank) {
            const t = p.inTank;
            t.hp -= 5;
            p.invulnTimer = 25;
            this.audio.sfxPlayerHit();
            this.screenShake = 4;
            if (t.hp <= 0) {
                t.hp = 0;
                t.occupied = false;
                p.inTank = null;
                p.invulnTimer = 90;
                this.triggerExplosion(t.x, t.y, 42, 8, true);
                this.addScore(0, t.x, t.y - 20, 'BAIL OUT!', '#ff8844');
            }
            return;
        }

        this.audio.sfxPlayerHit();
        this.screenShake = 8;
        this.lives--;
        p.weapon = 'NORMAL';
        if (this.lives <= 0) {
            this.lives = 0;
            this.state = 'GAME_OVER';
            this.audio.stopBGM();
        } else {
            p.invulnTimer = 150;
            p.grenades = Math.max(p.grenades, 5);
            this.addScore(0, p.x, p.y - 16, '1UP LOST!', '#ff5555');
        }
    }

    collidesWithObstacle(nx, ny, radius = 6, ignoreWater = false) {
        for (const ob of this.obstacles) {
            if (ignoreWater && ob.type === 'WATER') continue;
            if (nx + radius > ob.x && nx - radius < ob.x + ob.w &&
                ny + radius > ob.y && ny - radius < ob.y + ob.h) {
                return ob;
            }
        }
        return null;
    }

    update() {
        if (this.state !== 'PLAYING') return;
        this.frame++;
        if (this.screenShake > 0) this.screenShake--;

        const p = this.player;
        if (p.fireTimer > 0) p.fireTimer--;
        if (p.grenadeTimer > 0) p.grenadeTimer--;
        if (p.invulnTimer > 0) p.invulnTimer--;

        let dx = 0, dy = 0;
        if (this.keys['ArrowUp'] || this.keys['KeyW']) dy += 1;
        if (this.keys['ArrowDown'] || this.keys['KeyS']) dy -= 1;
        if (this.keys['ArrowLeft'] || this.keys['KeyA']) dx -= 1;
        if (this.keys['ArrowRight'] || this.keys['KeyD']) dx += 1;

        const speed = p.inTank ? 1.55 : 2.15;
        if (dx !== 0 || dy !== 0) {
            const len = Math.hypot(dx, dy);
            const mx = (dx / len) * speed;
            const my = (dy / len) * speed;

            const nextX = Math.max(16, Math.min(LOGIC_W - 16, p.x + mx));
            const nextY = Math.max(this.cameraY + 22, Math.min(this.cameraY + LOGIC_H - HUD_H - 22, p.y + my));

            const hitRadius = p.inTank ? 12 : 6;
            if (!this.collidesWithObstacle(nextX, p.y, hitRadius, !!p.inTank)) {
                p.x = nextX;
            }
            if (!this.collidesWithObstacle(p.x, nextY, hitRadius, !!p.inTank)) {
                p.y = nextY;
            }

            p.animFrame++;

            if (!this.keys['ShiftLeft'] && !this.keys['ShiftRight'] && this.aimMode === 'MOVE') {
                const moveDir = vecToDir8(dx, -dy);
                p.dir = moveDir;
                if (p.inTank) {
                    p.inTank.dir = moveDir;
                    p.inTank.turretDir = moveDir;
                }
            }
        }

        if (this.aimMode === 'MOUSE') {
            const pScreenY = this.worldToScreenY(p.y);
            const aimDir = vecToDir8(this.mouse.x - p.x, -(this.mouse.y - pScreenY));
            p.dir = aimDir;
            if (p.inTank) p.inTank.turretDir = aimDir;
        }

        if (p.inTank) {
            const t = p.inTank;
            t.x = p.x;
            t.y = p.y;
            if (dx !== 0 || dy !== 0) t.animFrame++;

            for (let i = this.enemies.length - 1; i >= 0; i--) {
                const e = this.enemies[i];
                if (Math.hypot(e.x - t.x, e.y - t.y) < 18) {
                    this.addScore(100, e.x, e.y, 'CRUSH!');
                    this.killEnemy(i);
                }
            }
        }

        if (this.keys['KeyJ'] || this.keys['KeyZ'] || this.mouse.down) {
            this.playerShoot();
        }
        if (this.keys['KeyK'] || this.keys['KeyX']) {
            this.throwGrenade();
        }

        const triggerScrollY = this.cameraY + (LOGIC_H - HUD_H) * 0.48;
        if (p.y > triggerScrollY && this.cameraY < LEVEL_LENGTH - LOGIC_H) {
            this.cameraY = Math.min(LEVEL_LENGTH - LOGIC_H, p.y - (LOGIC_H - HUD_H) * 0.48);
        }

        if (this.cameraY >= LEVEL_LENGTH - LOGIC_H - 20 && !this.bossSpawned) {
            this.bossSpawned = true;
            this.boss = {
                x: LOGIC_W / 2,
                y: this.cameraY + LOGIC_H - HUD_H - 65,
                hp: 90 + (this.stage - 1) * 40,
                maxHp: 90 + (this.stage - 1) * 40,
                vx: 0.9,
                fireTimer: 50,
                hitFlash: 0,
                animFrame: 0
            };
            this.addScore(0, LOGIC_W / 2, this.cameraY + 220, 'WARNING! BOSS!', '#ff4444');
        }

        for (const h of this.hostages) {
            if (!h.alive) continue;
            h.animFrame++;
            if (!h.rescued) {
                if (Math.hypot(p.x - h.x, p.y - h.y) < 22) {
                    h.rescued = true;
                    this.rescuedTotal++;
                    this.stageRescued++;
                    this.audio.sfxRescue();
                    this.addScore(1000, h.x, h.y + 12, '+1000 RESCUE!', '#55ff88');
                }
            } else {
                h.y -= 2.2;
                h.runTimer++;
            }
        }

        for (let i = this.powerups.length - 1; i >= 0; i--) {
            const pw = this.powerups[i];
            pw.life--;
            if (pw.life <= 0) {
                this.powerups.splice(i, 1);
                continue;
            }
            if (Math.hypot(p.x - pw.x, p.y - pw.y) < 18) {
                this.audio.sfxPowerup();
                if (pw.type === 'G') {
                    p.grenades = Math.min(99, p.grenades + 5);
                    this.addScore(300, pw.x, pw.y, 'GRENADE +5', '#55ff55');
                } else if (pw.type === '1UP') {
                    this.lives = Math.min(9, this.lives + 1);
                    this.addScore(1000, pw.x, pw.y, '1UP!!', '#ff77ff');
                } else {
                    p.weapon = pw.type;
                    this.addScore(500, pw.x, pw.y, `WEAPON [${pw.type}]`, '#ffdd44');
                }
                this.powerups.splice(i, 1);
            }
        }

        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const b = this.bullets[i];
            b.x += b.vx;
            b.y -= b.vy;
            b.traveled = (b.traveled || 0) + Math.hypot(b.vx, b.vy);

            if ((b.range && b.traveled >= b.range) ||
                b.x < 0 || b.x > LOGIC_W ||
                b.y < this.cameraY - 20 || b.y > this.cameraY + LOGIC_H + 20) {
                this.bullets.splice(i, 1);
                continue;
            }

            const hitOb = this.collidesWithObstacle(b.x, b.y, 2, true);
            if (hitOb) {
                if (b.fromPlayer && (hitOb.type === 'CRATE' || hitOb.type === 'WALL')) {
                    hitOb.hp -= b.damage;
                    if (hitOb.hp <= 0) {
                        const idx = this.obstacles.indexOf(hitOb);
                        if (idx >= 0) {
                            if (hitOb.type === 'CRATE') this.spawnRandomPowerup(hitOb.x + 11, hitOb.y + 11);
                            this.obstacles.splice(idx, 1);
                        }
                    }
                }
                if (b.type === 'L' || b.type === 'TANK_SHELL') {
                    this.triggerExplosion(b.x, b.y, 28, b.damage, b.fromPlayer);
                }
                this.bullets.splice(i, 1);
                continue;
            }

            if (b.fromPlayer) {
                let consumed = false;

                for (let j = this.enemies.length - 1; j >= 0; j--) {
                    const e = this.enemies[j];
                    if (Math.hypot(e.x - b.x, e.y - b.y) < 11) {
                        e.hp -= b.damage;
                        if (e.hp <= 0) this.killEnemy(j);
                        if (b.type === 'L' || b.type === 'TANK_SHELL') {
                            this.triggerExplosion(b.x, b.y, 30, b.damage, true);
                        }
                        if (!b.pierce) { consumed = true; break; }
                    }
                }

                if (!consumed) {
                    for (let j = this.bunkers.length - 1; j >= 0; j--) {
                        const bk = this.bunkers[j];
                        if (Math.hypot(bk.x - b.x, bk.y - b.y) < 16) {
                            bk.hp -= b.damage;
                            if (bk.hp <= 0) {
                                this.addScore(800, bk.x, bk.y, '+800 BUNKER!');
                                this.spawnRandomPowerup(bk.x, bk.y);
                                this.bunkers.splice(j, 1);
                            }
                            if (b.type === 'L' || b.type === 'TANK_SHELL') {
                                this.triggerExplosion(b.x, b.y, 30, b.damage, true);
                            }
                            consumed = true;
                            break;
                        }
                    }
                }

                if (!consumed && this.boss && this.boss.hp > 0) {
                    if (Math.abs(b.x - this.boss.x) < 46 && Math.abs(b.y - this.boss.y) < 32) {
                        this.damageBoss(b.damage);
                        if (b.type === 'L' || b.type === 'TANK_SHELL') {
                            this.triggerExplosion(b.x, b.y, 26, 1, true);
                        }
                        consumed = true;
                    }
                }

                if (!consumed) {
                    for (const h of this.hostages) {
                        if (h.alive && !h.rescued && Math.hypot(h.x - b.x, h.y - b.y) < 9) {
                            h.alive = false;
                            this.audio.sfxHostageHurt();
                            this.addScore(-500, h.x, h.y, '-500 HOSTAGE!', '#ff4444');
                            consumed = true;
                            break;
                        }
                    }
                }

                if (consumed) {
                    this.bullets.splice(i, 1);
                }
            } else {
                const hitR = p.inTank ? 14 : 7;
                if (Math.hypot(p.x - b.x, p.y - b.y) < hitR) {
                    this.damagePlayer();
                    this.bullets.splice(i, 1);
                }
            }
        }

        for (let i = this.grenades.length - 1; i >= 0; i--) {
            const g = this.grenades[i];
            g.progress += g.speed;
            if (g.progress >= 1) {
                this.triggerExplosion(g.targetX, g.targetY, 34, 6, g.fromPlayer);
                this.grenades.splice(i, 1);
            }
        }

        for (const e of this.enemies) {
            if (e.y < this.cameraY - 30 || e.y > this.cameraY + LOGIC_H + 30) continue;
            e.animFrame++;
            const dxP = p.x - e.x;
            const dyP = p.y - e.y;
            const dist = Math.hypot(dxP, dyP);
            e.dir = vecToDir8(dxP, -dyP);

            e.moveTimer--;
            if (e.moveTimer <= 0) {
                e.moveTimer = 45 + Math.floor(Math.random() * 45);
                if (dist > 75) {
                    e.vx = (dxP / dist) * 0.75 + (Math.random() - 0.5) * 0.6;
                    e.vy = (dyP / dist) * 0.75 + (Math.random() - 0.5) * 0.6;
                } else {
                    e.vx = (Math.random() - 0.5) * 1.1;
                    e.vy = (Math.random() - 0.5) * 1.1;
                }
            }
            const enx = Math.max(16, Math.min(LOGIC_W - 16, e.x + e.vx));
            const eny = e.y + e.vy;
            if (!this.collidesWithObstacle(enx, e.y, 6, false)) e.x = enx;
            if (!this.collidesWithObstacle(e.x, eny, 6, false)) e.y = eny;

            e.fireTimer--;
            if (e.fireTimer <= 0 && dist < 240) {
                if (e.type === 'GRENADIER' && dist < 160 && Math.random() < 0.45) {
                    e.fireTimer = 140;
                    this.grenades.push({
                        startX: e.x, startY: e.y,
                        targetX: p.x + (Math.random() - 0.5) * 24,
                        targetY: p.y + (Math.random() - 0.5) * 24,
                        progress: 0, speed: 0.024, fromPlayer: false
                    });
                } else {
                    e.fireTimer = 85 + Math.floor(Math.random() * 55);
                    this.bullets.push({
                        x: e.x, y: e.y,
                        vx: (dxP / dist) * 2.5,
                        vy: (-dyP / dist) * 2.5,
                        fromPlayer: false, type: 'ENEMY', damage: 1,
                        range: BULLET_RANGES.ENEMY, traveled: 0
                    });
                }
            }
        }

        for (const bk of this.bunkers) {
            if (bk.y < this.cameraY - 20 || bk.y > this.cameraY + LOGIC_H + 20) continue;
            bk.fireTimer--;
            if (bk.fireTimer <= 0) {
                bk.fireTimer = 75;
                const dxP = p.x - bk.x;
                const dyP = p.y - bk.y;
                const dist = Math.hypot(dxP, dyP);
                if (dist < 250) {
                    [-0.18, 0, 0.18].forEach(spread => {
                        const baseA = Math.atan2(-dyP, dxP) + spread;
                        this.bullets.push({
                            x: bk.x, y: bk.y - 8,
                            vx: Math.cos(baseA) * 2.7,
                            vy: Math.sin(baseA) * 2.7,
                            fromPlayer: false, type: 'ENEMY', damage: 1,
                            range: BULLET_RANGES.ENEMY, traveled: 0
                        });
                    });
                }
            }
        }

        if (this.boss && this.boss.hp > 0) {
            const b = this.boss;
            b.animFrame++;
            if (b.hitFlash > 0) b.hitFlash--;
            b.x += b.vx;
            if (b.x < 72 || b.x > LOGIC_W - 72) b.vx *= -1;

            b.fireTimer--;
            if (b.fireTimer <= 0) {
                b.fireTimer = 55;
                [-0.4, -0.2, 0, 0.2, 0.4].forEach(ang => {
                    const a = Math.PI / 2 + ang;
                    this.bullets.push({
                        x: b.x, y: b.y - 26,
                        vx: Math.cos(a) * 3.1,
                        vy: Math.sin(a) * 3.1,
                        fromPlayer: false, type: 'BOSS', damage: 1,
                        range: BULLET_RANGES.BOSS, traveled: 0
                    });
                });
                if (this.enemies.length < 3 && Math.random() < 0.35) {
                    this.enemies.push(this.createEnemy(b.x + (Math.random() > 0.5 ? 50 : -50), b.y - 35, 'RIFLE'));
                }
            }
        }

        for (let i = this.explosions.length - 1; i >= 0; i--) {
            this.explosions[i].timer--;
            if (this.explosions[i].timer <= 0) this.explosions.splice(i, 1);
        }
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const pt = this.particles[i];
            pt.x += pt.vx;
            pt.y += pt.vy;
            pt.life--;
            if (pt.life <= 0) this.particles.splice(i, 1);
        }
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.y += 0.45;
            ft.life--;
            if (ft.life <= 0) this.floatingTexts.splice(i, 1);
        }
    }
}
