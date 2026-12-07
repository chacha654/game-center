import { ContraAudio } from "./ContraAudio.js";
import { W, H, TILE, ROWS, WEAPONS } from "./Config.js";
import { ContraRenderer } from "./ContraRenderer.js";
import { createDefaultLevelData, createBossFromSpawn } from "./LevelGenerator.js";

export class ContraGame {
    constructor(canvas, ui = {}) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.ui = ui;
        this.audio = new ContraAudio();
        this.renderer = new ContraRenderer(this);

        this.level = createDefaultLevelData();
        this.cameraX = 0;
        this.keys = {};
        this.score = 0;
        this.stageClear = false;
        this.gameOver = false;
        this.paused = false;

        this.resetPlaySession();
    }

    setLevelData(newLevel) {
        this.level = newLevel;
        this.resetPlaySession();
    }

    restoreDefaultLevel() {
        this.level = createDefaultLevelData();
        this.resetPlaySession();
    }

    resetPlaySession() {
        this.cameraX = 0;
        this.stageClear = false;
        this.gameOver = false;
        this.score = 0;
        this.paused = false;

        if (this.ui.onPauseChange) {
            this.ui.onPauseChange(false);
        }
        if (this.ui.onStageNameChange) {
            this.ui.onStageNameChange(this.level.name || 'CUSTOM STAGE');
        }

        this.player = {
            x: 140,
            y: 520,
            vx: 0,
            vy: 0,
            width: 28,
            height: 64,
            facing: 1,
            aimX: 1,
            aimY: 0,
            onGround: false,
            inWater: false,
            submerged: false,
            prone: false,
            coyoteTimer: 0,
            jumpBufferTimer: 0,
            dropThroughTimer: 0,
            weapon: 'R',
            weaponLevel: 1,
            fireCooldown: 0,
            muzzleFlashTimer: 0,
            muzzleX: 0,
            muzzleY: 0,
            muzzleAngle: 0,
            somersaultAngle: 0,
            lives: 5,
            invulnTimer: 2.0,
            animTimer: 0,
            jumpHoldTimer: 0,
            jumpTier: 0,
        };

        this.playerBullets = [];
        this.enemyBullets = [];
        this.enemies = [];
        this.capsules = [];
        this.particles = [];
        this.bosses = [];

        const bossSpawns = this.level.spawns.filter(s => s.type === 'boss');
        let bossIdx = 0;

        for (const sp of this.level.spawns) {
            const wx = sp.col * TILE + TILE / 2;
            const wy = (sp.row + 1) * TILE;

            if (sp.type.startsWith('capsule_')) {
                const wType = sp.type.split('_')[1];
                this.capsules.push({
                    x: wx,
                    baseY: wy - 20,
                    y: wy - 20,
                    weapon: wType,
                    vx: 145,
                    phase: Math.random() * Math.PI * 2,
                    active: true,
                    dropped: false,
                    vy: 0
                });
            } else if (sp.type === 'boss') {
                this.bosses.push(createBossFromSpawn(sp, bossIdx++, bossSpawns.length));
            } else {
                this.enemies.push({
                    type: sp.type,
                    x: wx,
                    y: wy,
                    vx: sp.type === 'runner' ? -150 : 0,
                    vy: 0,
                    width: sp.type === 'turret' ? 50 : 28,
                    height: sp.type === 'turret' ? 54 : (sp.type === 'sniper' ? 38 : 60),
                    hp: sp.type === 'turret' ? 6 : 1,
                    facing: -1,
                    aimAngle: Math.PI,
                    fireTimer: 1.0 + Math.random() * 1.2,
                    animTimer: Math.random() * 10,
                    alive: true,
                    activated: false
                });
            }
        }
    }

    togglePause() {
        if (this.gameOver || this.stageClear) return;
        this.paused = !this.paused;

        if (this.ui.onPauseChange) {
            this.ui.onPauseChange(this.paused);
        }

        if (this.audio && this.audio.ctx) {
            if (this.paused && this.audio.ctx.state === 'running') {
                this.audio.ctx.suspend();
            } else if (!this.paused && this.audio.ctx.state === 'suspended') {
                this.audio.ctx.resume();
            }
        }
    }

    cycleWeapon() {
        const order = ['R', 'M', 'S', 'L', 'F'];
        this.player.weapon = order[(order.indexOf(this.player.weapon) + 1) % order.length];
        this.audio.playPowerup();
    }

    toggleSound() {
        this.audio.enabled = !this.audio.enabled;
        return this.audio.enabled;
    }

    executeJump() {
        const p = this.player;
        const holdingDown = this.keys['KeyS'] || this.keys['ArrowDown'];

        if (holdingDown && p.onGround && !p.inWater) {
            const footRow = Math.floor((p.y + 2) / TILE);
            const col = Math.floor(p.x / TILE);
            if (footRow >= 0 && footRow < ROWS && col >= 0 && col < this.level.cols && this.level.grid[footRow][col] === 2) {
                p.dropThroughTimer = 0.24;
                p.onGround = false;
                p.coyoteTimer = 0;
                p.jumpBufferTimer = 0;
                p.y += 6;
                return;
            }
        }

        p.vy = -520;
        p.jumpHoldTimer = 0;
        p.jumpTier = 1;
        p.onGround = false;
        p.inWater = false;
        p.submerged = false;
        p.prone = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.somersaultAngle = 0;
        this.audio.playJump();
    }

    getActiveBlockingBoss() {
        for (const bs of this.bosses) {
            if (bs.alive && bs.x < this.cameraX + W + 40) {
                return bs;
            }
        }
        return null;
    }

    update(dt) {
        if (this.paused || this.gameOver || this.stageClear) return;

        this.updatePlayer(dt);
        this.updatePlayerBullets(dt);
        this.updateCapsules(dt);
        this.updateEnemies(dt);
        this.updateBosses(dt);
        this.updateEnemyBullets(dt);
        this.updateParticles(dt);

        const activeBoss = this.getActiveBlockingBoss();
        let maxCamX = Math.max(0, this.level.cols * TILE - W);
        if (activeBoss) {
            maxCamX = Math.min(maxCamX, activeBoss.x + activeBoss.width + 60 - W);
        }

        const targetCam = this.player.x - W * 0.42;
        if (targetCam > this.cameraX) {
            this.cameraX = Math.min(maxCamX, targetCam);
        }
    }

    updatePlayer(dt) {
        const p = this.player;
        if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
        if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);
        if (p.muzzleFlashTimer > 0) p.muzzleFlashTimer = Math.max(0, p.muzzleFlashTimer - dt);
        if (p.dropThroughTimer > 0) p.dropThroughTimer = Math.max(0, p.dropThroughTimer - dt);
        if (p.coyoteTimer > 0) p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
        if (p.jumpBufferTimer > 0) p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);

        const left = this.keys['KeyA'] || this.keys['ArrowLeft'];
        const right = this.keys['KeyD'] || this.keys['ArrowRight'];
        const up = this.keys['KeyW'] || this.keys['ArrowUp'];
        const down = this.keys['KeyS'] || this.keys['ArrowDown'];
        const firing = this.keys['KeyJ'] || this.keys['KeyZ'];

        if (p.jumpBufferTimer > 0 && (p.onGround || p.coyoteTimer > 0)) {
            this.executeJump();
        }

        const jumpHeld = this.keys['KeyK'] || this.keys['KeyX'] || this.keys['Space'];
        if (!p.onGround && p.vy < 0 && p.jumpTier > 0) {
            if (jumpHeld) {
                p.jumpHoldTimer += dt;
                if (p.jumpTier === 1 && p.jumpHoldTimer >= 0.07) {
                    p.vy = -600;
                    p.jumpTier = 2;
                } else if (p.jumpTier === 2 && p.jumpHoldTimer >= 0.14) {
                    p.vy = -675;
                    p.jumpTier = 3;
                }
            } else {
                p.jumpTier = 0;
            }
        }

        const moveSpeed = 285;
        p.vx = 0;
        if (left) {
            p.vx = -moveSpeed;
            p.facing = -1;
        } else if (right) {
            p.vx = moveSpeed;
            p.facing = 1;
        }

        p.prone = (down && p.onGround && !p.inWater && !left && !right);
        p.submerged = (down && p.inWater);
        p.height = (p.prone || p.submerged) ? 30 : 64;

        if (p.prone) {
            p.aimX = p.facing;
            p.aimY = 0;
        } else if (up && (left || right)) {
            p.aimX = p.facing * 0.707;
            p.aimY = -0.707;
        } else if (down && (left || right)) {
            p.aimX = p.facing * 0.707;
            p.aimY = 0.707;
        } else if (up) {
            p.aimX = 0;
            p.aimY = -1;
        } else if (down && !p.onGround) {
            p.aimX = 0;
            p.aimY = 1;
        } else {
            p.aimX = p.facing;
            p.aimY = 0;
        }

        p.x += p.vx * dt;
        if (p.x - p.width / 2 < this.cameraX + 16) {
            p.x = this.cameraX + 16 + p.width / 2;
        }
        if (p.x + p.width / 2 > this.level.cols * TILE - 16) {
            p.x = this.level.cols * TILE - 16 - p.width / 2;
        }

        for (const bs of this.bosses) {
            if (!bs.alive) continue;
            const wallLeft = bs.x + 22;
            const wallRight = bs.x + bs.width;
            if (p.x + p.width / 2 > wallLeft && p.x - p.width / 2 < wallRight && p.y > bs.y) {
                if (p.vx >= 0) p.x = wallLeft - p.width / 2;
            }
        }

        this.resolveHorizontalSolidCollision(p);

        const prevBottom = p.y;
        const prevTop = p.y - p.height;
        p.vy += 1550 * dt;
        if (p.vy > 860) p.vy = 860;
        p.y += p.vy * dt;

        if (p.vy < 0) {
            this.resolveCeilingSolidCollision(p, prevTop);
        }

        p.onGround = false;
        p.inWater = false;

        if (p.vy >= 0) {
            const leftCol = Math.floor((p.x - 10) / TILE);
            const rightCol = Math.floor((p.x + 10) / TILE);
            const footRow = Math.floor(p.y / TILE);

            if (footRow >= 0 && footRow < ROWS) {
                for (let c = leftCol; c <= rightCol; c++) {
                    if (c < 0 || c >= this.level.cols) continue;
                    const tileVal = this.level.grid[footRow][c];
                    if (tileVal === 3) {
                        const waterBottom = (footRow + 1) * TILE;
                        if (p.y >= waterBottom) {
                            p.y = waterBottom;
                            p.vy = 0;
                            p.onGround = true;
                            p.inWater = true;
                            p.somersaultAngle = 0;
                            p.coyoteTimer = 0.10;
                            break;
                        }
                    } else if (tileVal === 1 || (tileVal === 2 && p.dropThroughTimer <= 0)) {
                        const tileTop = footRow * TILE;
                        if (prevBottom <= tileTop + 14 && p.y >= tileTop) {
                            p.y = tileTop;
                            p.vy = 0;
                            p.onGround = true;
                            p.inWater = false;
                            p.somersaultAngle = 0;
                            p.coyoteTimer = 0.10;
                            break;
                        }
                    }
                }
            }
        }

        if (!p.onGround && !p.inWater) {
            p.somersaultAngle += p.facing * 15.5 * dt;
        } else {
            p.somersaultAngle = 0;
        }

        if (p.y > H + 60) {
            this.killPlayer();
            return;
        }

        if (firing && p.fireCooldown <= 0 && !p.submerged) {
            this.firePlayerWeapon();
        }

        if (Math.abs(p.vx) > 0 && p.onGround) {
            p.animTimer += dt * 11;
        } else {
            p.animTimer = 0;
        }
    }

    resolveHorizontalSolidCollision(p) {
        const halfW = p.width / 2;
        const topRow = Math.max(0, Math.floor((p.y - p.height + 4) / TILE));
        const botRow = Math.min(ROWS - 1, Math.floor((p.y - 4) / TILE));

        for (let r = topRow; r <= botRow; r++) {
            const leftCol = Math.floor((p.x - halfW) / TILE);
            const rightCol = Math.floor((p.x + halfW) / TILE);

            if (p.vx > 0 && rightCol >= 0 && rightCol < this.level.cols) {
                if (this.level.grid[r][rightCol] === 1) {
                    p.x = rightCol * TILE - halfW;
                }
            } else if (p.vx < 0 && leftCol >= 0 && leftCol < this.level.cols) {
                if (this.level.grid[r][leftCol] === 1) {
                    p.x = (leftCol + 1) * TILE + halfW;
                }
            }
        }
    }

    resolveCeilingSolidCollision(p, prevTop) {
        const halfW = p.width / 2 - 3;
        const leftCol = Math.floor((p.x - halfW) / TILE);
        const rightCol = Math.floor((p.x + halfW) / TILE);
        const headRow = Math.floor((p.y - p.height) / TILE);

        if (headRow >= 0 && headRow < ROWS) {
            for (let c = leftCol; c <= rightCol; c++) {
                if (c < 0 || c >= this.level.cols) continue;
                if (this.level.grid[headRow][c] === 1) {
                    const tileBottom = (headRow + 1) * TILE;
                    if (prevTop >= tileBottom - 14 && (p.y - p.height) < tileBottom) {
                        p.y = tileBottom + p.height;
                        p.vy = 0;
                        break;
                    }
                }
            }
        }
    }

    firePlayerWeapon() {
        const p = this.player;
        const wCfg = WEAPONS[p.weapon] || WEAPONS.R;
        const lv = p.weaponLevel || 1;

        const dmgMult  = lv === 3 ? 2.0 : (lv === 2 ? 1.45 : 1.0);
        const cdMult   = lv === 3 ? 0.82 : (lv === 2 ? 0.90 : 1.0);
        const sizeMult = lv === 3 ? 1.45 : (lv === 2 ? 1.22 : 1.0);

        p.fireCooldown = wCfg.cooldown * cdMult;
        this.audio.playShoot(wCfg.code);

        const muzzleX = p.x + p.aimX * 26;
        const muzzleY = (p.prone ? p.y - 16 : p.y - 42) + p.aimY * 22;
        const baseAngle = Math.atan2(p.aimY, p.aimX);

        p.muzzleFlashTimer = 0.06;
        p.muzzleX = muzzleX;
        p.muzzleY = muzzleY;
        p.muzzleAngle = baseAngle;

        const finalDamage = wCfg.damage * dmgMult;
        const finalRadius = wCfg.radius * sizeMult;

        if (wCfg.code === 'S') {
            const spreads = lv >= 3
                ? [-0.42, -0.28, -0.14, 0, 0.14, 0.28, 0.42]
                : [-0.34, -0.17, 0, 0.17, 0.34];
            for (const offset of spreads) {
                const a = baseAngle + offset;
                this.playerBullets.push({
                    type: 'S',
                    x: muzzleX,
                    y: muzzleY,
                    vx: Math.cos(a) * wCfg.speed,
                    vy: Math.sin(a) * wCfg.speed,
                    angle: a,
                    radius: finalRadius,
                    color: wCfg.color,
                    damage: finalDamage,
                    pierce: false
                });
            }
        } else if (wCfg.code === 'F') {
            const phases = lv >= 3 ? [0, Math.PI] : [0];
            for (const ph of phases) {
                this.playerBullets.push({
                    type: 'F',
                    originX: muzzleX,
                    originY: muzzleY,
                    x: muzzleX,
                    y: muzzleY,
                    baseAngle,
                    speed: wCfg.speed,
                    dist: 0,
                    spiralPhase: ph,
                    radius: finalRadius,
                    color: wCfg.color,
                    damage: lv >= 3 ? finalDamage * 0.65 : finalDamage,
                    pierce: false
                });
            }
        } else {
            this.playerBullets.push({
                type: wCfg.code,
                x: muzzleX,
                y: muzzleY,
                vx: Math.cos(baseAngle) * wCfg.speed,
                vy: Math.sin(baseAngle) * wCfg.speed,
                angle: baseAngle,
                radius: finalRadius,
                color: wCfg.color,
                damage: finalDamage,
                pierce: wCfg.code === 'L'
            });
        }
    }

    triggerFireballSplash(x, y, splashDamage) {
        this.spawnExplosion(x, y, ['#f97316', '#facc15', '#ef4444'], 14);
        for (const en of this.enemies) {
            if (!en.alive) continue;
            if (Math.hypot(x - en.x, y - (en.y - en.height / 2)) < 58) {
                en.hp -= splashDamage;
                if (en.hp <= 0) {
                    en.alive = false;
                    this.score += en.type === 'turret' ? 500 : 100;
                    this.spawnExplosion(en.x, en.y - en.height / 2, ['#ef4444', '#fbbf24'], 12);
                }
            }
        }
    }

    updatePlayerBullets(dt) {
        for (let i = this.playerBullets.length - 1; i >= 0; i--) {
            const b = this.playerBullets[i];

            if (b.type === 'F') {
                b.dist += b.speed * dt;
                b.spiralPhase += dt * 24;
                const spiralRadius = Math.min(24, b.dist * 0.08 + 6);
                const perpAngle = b.baseAngle + Math.PI / 2;
                const offset = Math.sin(b.spiralPhase) * spiralRadius;
                b.x = b.originX + Math.cos(b.baseAngle) * b.dist + Math.cos(perpAngle) * offset;
                b.y = b.originY + Math.sin(b.baseAngle) * b.dist + Math.sin(perpAngle) * offset;

                if (Math.random() < 0.65) {
                    this.particles.push({
                        x: b.x + (Math.random() - 0.5) * 6,
                        y: b.y + (Math.random() - 0.5) * 6,
                        vx: (Math.random() - 0.5) * 40,
                        vy: -20 - Math.random() * 40,
                        size: 3 + Math.random() * 3,
                        color: Math.random() < 0.5 ? '#f97316' : '#fef08a',
                        life: 0.14
                    });
                }
            } else {
                b.x += b.vx * dt;
                b.y += b.vy * dt;
            }

            if (b.x < this.cameraX - 60 || b.x > this.cameraX + W + 60 || b.y < -60 || b.y > H + 60) {
                this.playerBullets.splice(i, 1);
                continue;
            }

            let consumed = false;

            for (const cap of this.capsules) {
                if (!cap.active || cap.dropped) continue;
                if (Math.hypot(b.x - cap.x, b.y - cap.y) < b.radius + 20) {
                    cap.dropped = true;
                    cap.vy = -180;
                    this.audio.playExplosion(false);
                    this.spawnExplosion(cap.x, cap.y, ['#fbbf24', '#ffffff'], 14);
                    consumed = true;
                    break;
                }
            }

            if (!consumed) {
                for (const en of this.enemies) {
                    if (!en.alive) continue;
                    const hitX = Math.abs(b.x - en.x) < en.width / 2 + b.radius;
                    const hitY = b.y > en.y - en.height - b.radius && b.y < en.y + b.radius;
                    if (hitX && hitY) {
                        en.hp -= b.damage;
                        if (b.type === 'F') this.triggerFireballSplash(b.x, b.y, 1.0);
                        if (en.hp <= 0) {
                            en.alive = false;
                            this.score += en.type === 'turret' ? 500 : 100;
                            this.audio.playExplosion(false);
                            this.spawnExplosion(en.x, en.y - en.height / 2, ['#ef4444', '#fbbf24', '#ffffff'], 18);
                        } else {
                            this.spawnExplosion(b.x, b.y, ['#ffffff'], 4);
                        }
                        if (!b.pierce) consumed = true;
                        break;
                    }
                }
            }

            if (!consumed) {
                for (const bs of this.bosses) {
                    if (!bs.alive) continue;

                    for (const core of bs.cores) {
                        if (core.hp <= 0) continue;
                        const cx = bs.x + core.relX;
                        const cy = bs.y + core.relY;
                        if (Math.hypot(b.x - cx, b.y - cy) < b.radius + core.radius + 6) {
                            core.hp = Math.max(0, core.hp - b.damage);
                            bs.coreHp = Math.max(0, bs.coreHp - b.damage);
                            bs.flashTimer = 0.08;
                            this.spawnExplosion(b.x, b.y, b.type === 'F' ? ['#fb923c', '#fef08a'] : ['#f43f5e', '#fef08a'], 7);

                            if (core.hp <= 0) {
                                this.score += 2000 * bs.tier;
                                this.audio.playExplosion(true);
                                this.spawnExplosion(cx, cy, ['#ef4444', '#fbbf24', '#ffffff'], 34);
                            }

                            if (bs.coreHp <= 0) {
                                this.destroyBoss(bs);
                            }
                            if (!b.pierce) consumed = true;
                            break;
                        }
                    }

                    if (!consumed && bs.alive) {
                        for (const tur of bs.turrets) {
                            if (tur.hp <= 0) continue;
                            const tx = bs.x + tur.relX;
                            const ty = bs.y + tur.relY;
                            if (Math.hypot(b.x - tx, b.y - ty) < b.radius + 22) {
                                tur.hp -= b.damage;
                                this.spawnExplosion(b.x, b.y, ['#fbbf24', '#ffffff'], 6);
                                if (tur.hp <= 0) {
                                    this.score += 1200 * bs.tier;
                                    this.audio.playExplosion(false);
                                    this.spawnExplosion(tx, ty, ['#ef4444', '#fbbf24'], 24);
                                }
                                if (!b.pierce) consumed = true;
                                break;
                            }
                        }
                    }

                    if (!consumed && bs.alive) {
                        if (b.x > bs.x + 24 && b.x < bs.x + bs.width && b.y > bs.y && b.y < bs.y + bs.height) {
                            this.spawnExplosion(b.x, b.y, b.type === 'F' ? ['#fb923c', '#fde047'] : ['#94a3b8'], 4);
                            if (!b.pierce) consumed = true;
                        }
                    }

                    if (consumed) break;
                }
            }

            if (consumed) {
                this.playerBullets.splice(i, 1);
            }
        }
    }

    destroyBoss(bs) {
        bs.alive = false;
        this.score += 8000 * bs.tier;
        this.audio.playExplosion(true);

        for (let k = 0; k < 5; k++) {
            const ex = bs.x + 30 + Math.random() * (bs.width - 40);
            const ey = bs.y + (bs.height / 5) * k + 20;
            this.spawnExplosion(ex, ey, ['#ef4444', '#fbbf24', '#38bdf8', '#ffffff'], 28);
        }

        if (bs.isFinal) {
            this.stageClear = true;
        }
    }

    updateCapsules(dt) {
        for (const cap of this.capsules) {
            if (!cap.active) continue;
            if (cap.x > this.cameraX + W + 120) continue;

            if (!cap.dropped) {
                cap.phase += dt * 4.5;
                cap.x += cap.vx * dt;
                cap.y = cap.baseY + Math.sin(cap.phase) * 32;
            } else {
                cap.vy += 980 * dt;
                cap.y += cap.vy * dt;
                const col = Math.floor(cap.x / TILE);
                const row = Math.floor((cap.y + 16) / TILE);
                if (col >= 0 && col < this.level.cols && row >= 0 && row < ROWS) {
                    const t = this.level.grid[row][col];
                    if (t === 1 || t === 2 || t === 3) {
                        cap.y = row * TILE - 16;
                        cap.vy = 0;
                    }
                }
            }

            if (Math.hypot(this.player.x - cap.x, (this.player.y - 30) - cap.y) < 38) {
                cap.active = false;
                if (this.player.weapon === cap.weapon) {
                    this.player.weaponLevel = Math.min(3, (this.player.weaponLevel || 1) + 1);
                    this.score += 1500;
                } else {
                    this.player.weapon = cap.weapon;
                    this.player.weaponLevel = 1;
                    this.score += 1000;
                }
                this.audio.playPowerup();
                this.spawnExplosion(cap.x, cap.y, ['#4ade80', '#fbbf24', '#38bdf8'], 22);
            }
        }
    }

    updateEnemies(dt) {
        for (const en of this.enemies) {
            if (!en.alive) continue;

            if (!en.activated && en.x < this.cameraX + W + 40) {
                en.activated = true;
            }
            if (!en.activated) continue;

            en.animTimer += dt * 9;

            if (en.type === 'runner') {
                en.x += en.vx * dt;
                en.vy += 1400 * dt;
                en.y += en.vy * dt;

                const col = Math.floor(en.x / TILE);
                const row = Math.floor(en.y / TILE);
                if (col >= 0 && col < this.level.cols && row >= 0 && row < ROWS) {
                    const t = this.level.grid[row][col];
                    if (t === 1 || t === 2 || t === 3) {
                        en.y = row * TILE;
                        en.vy = 0;
                    }
                }
                if (en.y > H + 50 || en.x < this.cameraX - 60) en.alive = false;
            } else if (en.type === 'sniper' || en.type === 'turret') {
                en.facing = this.player.x < en.x ? -1 : 1;
                const originY = en.y - en.height * 0.65;
                const rawAngle = Math.atan2((this.player.y - 28) - originY, this.player.x - en.x);

                if (en.type === 'turret') {
                    const step = Math.PI / 4;
                    const snappedAngle = Math.round(rawAngle / step) * step;

                    en.rotTimer = (en.rotTimer || 0) + dt;
                    if (en.rotTimer >= 0.14 && en.aimAngle !== snappedAngle) {
                        en.rotTimer = 0;
                        let diff = snappedAngle - en.aimAngle;
                        while (diff > Math.PI) diff -= Math.PI * 2;
                        while (diff < -Math.PI) diff += Math.PI * 2;
                        if (Math.abs(diff) <= step + 0.01) {
                            en.aimAngle = snappedAngle;
                        } else {
                            en.aimAngle += Math.sign(diff) * step;
                        }
                    }
                } else {
                    en.aimAngle = rawAngle;
                }
            }

            if (this.player.invulnTimer <= 0 && !this.player.submerged) {
                const hitX = Math.abs(this.player.x - en.x) < (this.player.width + en.width) * 0.38;
                const hitY = Math.abs((this.player.y - this.player.height / 2) - (en.y - en.height / 2)) < (this.player.height + en.height) * 0.4;
                if (hitX && hitY) {
                    this.killPlayer();
                }
            }
        }
    }

    updateBosses(dt) {
        for (const bs of this.bosses) {
            if (!bs.alive) continue;
            if (bs.flashTimer > 0) bs.flashTimer = Math.max(0, bs.flashTimer - dt);

            if (bs.x < this.cameraX + W + 40) {
                bs.fireTimer -= dt;
                if (bs.fireTimer <= 0) {
                    bs.fireTimer = Math.max(0.95, 1.55 - bs.tier * 0.05);

                    for (const tur of bs.turrets) {
                        if (tur.hp <= 0) continue;
                        const mx = bs.x + tur.relX - 10;
                        const my = bs.y + tur.relY;
                        const baseAngle = Math.atan2((this.player.y - 24) - my, this.player.x - mx);
                        const baseSpd = 330 + bs.tier * 22;

                        if (tur.spread) {
                            for (const off of [-0.18, 0.18]) {
                                const spd = baseSpd + (Math.random() - 0.5) * 100;
                                this.enemyBullets.push({
                                    x: mx,
                                    y: my,
                                    vx: Math.cos(baseAngle + off) * spd,
                                    vy: Math.sin(baseAngle + off) * spd,
                                    radius: 7
                                });
                            }
                        } else {
                            const jitter = (Math.random() - 0.5) * 0.28;
                            const spd = baseSpd + (Math.random() - 0.5) * 100;
                            this.enemyBullets.push({
                                x: mx,
                                y: my,
                                vx: Math.cos(baseAngle + jitter) * spd,
                                vy: Math.sin(baseAngle + jitter) * spd,
                                radius: 7
                            });
                        }
                    }
                }
            }
        }
    }

    updateEnemyBullets(dt) {
        const p = this.player;
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
            const b = this.enemyBullets[i];
            b.x += b.vx * dt;
            b.y += b.vy * dt;

            if (b.x < this.cameraX - 40 || b.x > this.cameraX + W + 40 || b.y < -40 || b.y > H + 40) {
                this.enemyBullets.splice(i, 1);
                continue;
            }

            if (p.invulnTimer <= 0 && !p.submerged) {
                const hitX = Math.abs(b.x - p.x) < p.width * 0.4 + b.radius;
                const hitY = b.y > p.y - p.height && b.y < p.y;
                if (hitX && hitY) {
                    this.enemyBullets.splice(i, 1);
                    this.killPlayer();
                    break;
                }
            }
        }
    }

    findSafeRespawnPoint() {
        const startCol = Math.max(2, Math.floor((this.cameraX + 120) / TILE));
        const endCol = Math.min(this.level.cols - 3, Math.floor((this.cameraX + 520) / TILE));

        for (let c = startCol; c <= endCol; c++) {
            for (let r = 4; r < ROWS; r++) {
                const t = this.level.grid[r][c];
                if (t === 1 || t === 2 || t === 3) {
                    return {
                        x: c * TILE + TILE / 2,
                        y: Math.max(120, r * TILE - 180)
                    };
                }
            }
        }
        return { x: this.cameraX + 180, y: 200 };
    }

    killPlayer() {
        const p = this.player;
        this.audio.playExplosion(true);
        this.spawnExplosion(p.x, p.y - 30, ['#ef4444', '#38bdf8', '#ffffff'], 35);
        p.lives--;
        p.weapon = 'R';
        p.weaponLevel = 1;
        p.jumpTier = 0;
        p.jumpHoldTimer = 0;
        if (p.lives <= 0) {
            this.gameOver = true;
        } else {
            const safePos = this.findSafeRespawnPoint();
            p.x = safePos.x;
            p.y = safePos.y;
            p.vx = 0;
            p.vy = 0;
            p.onGround = false;
            p.inWater = false;
            p.prone = false;
            p.submerged = false;
            p.coyoteTimer = 0;
            p.jumpBufferTimer = 0;
            p.dropThroughTimer = 0;
            p.somersaultAngle = 0;
            p.invulnTimer = 2.6;
        }
    }

    spawnExplosion(x, y, colors, count = 16) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 60 + Math.random() * 280;
            this.particles.push({
                x,
                y,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                size: 3 + Math.random() * 4,
                color: colors[i % colors.length],
                life: 0.25 + Math.random() * 0.35
            });
        }
    }

    updateParticles(dt) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const pt = this.particles[i];
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.life -= dt;
            if (pt.life <= 0) this.particles.splice(i, 1);
        }
    }
}