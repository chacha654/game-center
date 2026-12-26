import { NATIVE_W, STATE } from '../core/constants.js';
import { runtimeState, resetRuntimeEntities } from '../core/state.js';
import { isKeyDown, isKeyJustPressed, clearJustPressed } from '../core/input.js';
import { audio } from '../audio/chiptune.js';
import { SOULS_DB } from '../data/souls.js';
import { ENEMY_DB } from '../data/enemies.js';
import { ROOMS } from '../world/rooms.js';
import { player, getEquippedWeapon } from '../entities/player.js';
import {
    getSaveData,
    loadGameFromStorage,
    clearSaveStorage,
    saveGameToStorage
} from './save.js';
import {
    rectOverlap,
    spawnParticles,
    spawnFloatingText,
    spawnPickup,
    spawnSecretReward,
    acquireSoul,
    performWeaponAttack,
    castBulletSoul,
    updateGuardianEffect,
    damageEnemy,
    takeDamage
} from './combat.js';

export function loadRoom(roomId, spawnX, spawnY) {
    const room = ROOMS.find(r => r.id === roomId) || ROOMS[0];
    runtimeState.currentRoom = room;
    room.explored = true;

    player.x = spawnX;
    player.y = spawnY;
    player.vx = 0;
    player.vy = 0;
    player.dropThroughTimer = 0;
    player.slideTimer = 0;
    player._touchedSavePoint = false;

    resetRuntimeEntities();

    runtimeState.activeCandles = (room.candles || []).map(c => ({
        x: c.x, y: c.y, w: 12, h: 20, drop: c.drop, broken: false
    }));

    if (room.secretWall && room.secretWall.broken) {
        spawnSecretReward(room.secretWall);
    }

    runtimeState.activeEnemies = [];
    if (!(room.isBossRoom && room.bossDefeated)) {
        for (const sp of (room.enemies || [])) {
            const tpl = ENEMY_DB[sp.type];
            if (!tpl) continue;
            runtimeState.activeEnemies.push({
                type: sp.type,
                name: tpl.name,
                x: sp.x,
                y: sp.y,
                baseY: sp.y,
                w: tpl.w,
                h: tpl.h,
                hp: tpl.hp,
                maxHp: tpl.hp,
                atk: tpl.atk,
                exp: tpl.exp,
                soulId: tpl.soulId,
                weaponDrop: tpl.weaponDrop || null,
                isBoss: !!tpl.isBoss,
                isFinalBoss: !!tpl.isFinalBoss,
                facing: -1,
                vx: 0,
                vy: 0,
                hurtTimer: 0,
                aiTimer: Math.floor(Math.random() * 40),
                state: 'idle',
                phase: 1
            });
        }
    }

    runtimeState.cameraX = Math.max(0, Math.min(room.width - NATIVE_W, player.x + player.w / 2 - NATIVE_W / 2));

    if (runtimeState.gameState === STATE.PLAYING) {
        const hasBoss = runtimeState.activeEnemies.some(e => e.isBoss);
        if (hasBoss !== audio.isBossMusic) {
            audio.startBGM(hasBoss);
        }
    }
}

export function resetGame() {
    runtimeState.playTimeFrames = 0;
    player.level = 1;
    player.exp = 0;
    player.nextExp = 45;
    player.maxHp = 150;
    player.hp = 150;
    player.maxMp = 100;
    player.mp = 100;
    player.str = 12;
    player.con = 10;
    player.int = 12;
    player.lck = 10;
    player.gold = 0;
    player.ownedWeapons = ['short_sword', 'rapier'];
    player.equippedWeaponId = 'short_sword';
    player.ownedSouls = ['skeleton', 'bat_familiar', 'double_jump'];
    player.equippedBullet = 'skeleton';
    player.equippedGuardian = 'bat_familiar';
    player.equippedEnchant = 'double_jump';
    player.invulnTimer = 0;
    ROOMS.forEach(r => {
        r.explored = (r.id === 0);
        if (r.isBossRoom) r.bossDefeated = false;
        if (r.secretWall) r.secretWall.broken = false;
    });
    loadRoom(0, 64, 240);
}

export function update() {
    runtimeState.frameCount++;

    if (runtimeState.screenShake > 0) runtimeState.screenShake--;
    if (runtimeState.flashScreen > 0) runtimeState.flashScreen--;
    if (runtimeState.soulBannerTimer > 0) runtimeState.soulBannerTimer--;
    if (runtimeState.saveBannerTimer > 0) runtimeState.saveBannerTimer--;

    if (runtimeState.hitStop > 0) {
        runtimeState.hitStop--;
        clearJustPressed();
        return;
    }

    if (runtimeState.gameState === STATE.TITLE) {
        const hasSave = !!getSaveData();
        if (!hasSave) runtimeState.titleMenuSelection = 1;
        if (hasSave && isKeyJustPressed(['ArrowUp', 'KeyW', 'ArrowDown', 'KeyS'])) {
            runtimeState.titleMenuSelection = runtimeState.titleMenuSelection === 0 ? 1 : 0;
            audio.sfxMenuMove();
        }
        if (isKeyJustPressed(['Enter', 'Space', 'KeyJ', 'KeyZ'])) {
            audio.sfxMenuSelect();
            if (hasSave && runtimeState.titleMenuSelection === 0) {
                loadGameFromStorage(loadRoom);
            } else {
                resetGame();
            }
            runtimeState.gameState = STATE.PLAYING;
            audio.startBGM(runtimeState.currentRoom.isBossRoom && runtimeState.activeEnemies.length > 0);
        }
        clearJustPressed();
        return;
    }

    if (runtimeState.gameState === STATE.GAMEOVER) {
        const hasSave = !!getSaveData();
        if (!hasSave) runtimeState.gameOverSelection = 1;
        if (hasSave && isKeyJustPressed(['ArrowUp', 'KeyW', 'ArrowDown', 'KeyS'])) {
            runtimeState.gameOverSelection = runtimeState.gameOverSelection === 0 ? 1 : 0;
            audio.sfxMenuMove();
        }
        if (isKeyJustPressed(['Enter', 'Space', 'KeyJ', 'KeyZ'])) {
            audio.sfxMenuSelect();
            if (hasSave && runtimeState.gameOverSelection === 0) {
                loadGameFromStorage(loadRoom);
            } else {
                resetGame();
            }
            runtimeState.gameState = STATE.PLAYING;
            audio.startBGM(runtimeState.currentRoom.isBossRoom && runtimeState.activeEnemies.length > 0);
        }
        clearJustPressed();
        return;
    }

    if (runtimeState.gameState === STATE.VICTORY) {
        if (isKeyJustPressed(['Enter', 'Space', 'KeyJ', 'KeyZ'])) {
            audio.sfxMenuSelect();
            resetGame();
            runtimeState.gameState = STATE.PLAYING;
            audio.startBGM(false);
        }
        clearJustPressed();
        return;
    }

    if (runtimeState.gameState === STATE.MENU) {
        updateMenu();
        clearJustPressed();
        return;
    }

    if (runtimeState.gameState === STATE.MAP) {
        if (isKeyJustPressed(['KeyM', 'Tab', 'Escape', 'Enter'])) {
            audio.sfxMenuSelect();
            runtimeState.gameState = STATE.PLAYING;
        }
        clearJustPressed();
        return;
    }

    if (isKeyJustPressed(['Enter', 'Escape'])) {
        audio.sfxMenuSelect();
        runtimeState.gameState = STATE.MENU;
        clearJustPressed();
        return;
    }
    if (isKeyJustPressed(['KeyM', 'Tab'])) {
        audio.sfxMenuSelect();
        runtimeState.gameState = STATE.MAP;
        clearJustPressed();
        return;
    }

    runtimeState.playTimeFrames++;
    updatePlayer();
    updateProjectiles();
    updateEnemies();
    updatePickupsAndSouls();
    updateParticlesAndTexts();
    updateCamera();

    clearJustPressed();
}

function updateMenu() {
    if (isKeyJustPressed(['Escape', 'Enter'])) {
        audio.sfxMenuSelect();
        runtimeState.gameState = STATE.PLAYING;
        return;
    }
    if (isKeyJustPressed(['Backspace', 'Delete'])) {
        clearSaveStorage();
        audio.sfxHurt();
        resetGame();
        runtimeState.gameState = STATE.PLAYING;
        spawnFloatingText(player.x, player.y - 16, 'SAVE CLEARED & RESET!', '#f87171', 1, 70);
        return;
    }
    if (isKeyJustPressed(['ArrowUp', 'KeyW'])) {
        runtimeState.menuRow = (runtimeState.menuRow + 3) % 4;
        audio.sfxMenuMove();
    }
    if (isKeyJustPressed(['ArrowDown', 'KeyS'])) {
        runtimeState.menuRow = (runtimeState.menuRow + 1) % 4;
        audio.sfxMenuMove();
    }
    if (isKeyJustPressed(['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD', 'KeyJ', 'KeyZ'])) {
        const dir = isKeyJustPressed(['ArrowLeft', 'KeyA']) ? -1 : 1;
        audio.sfxMenuSelect();

        if (runtimeState.menuRow === 0) {
            const idx = player.ownedWeapons.indexOf(player.equippedWeaponId);
            player.equippedWeaponId = player.ownedWeapons[(idx + dir + player.ownedWeapons.length) % player.ownedWeapons.length];
        } else if (runtimeState.menuRow === 1) {
            const list = player.ownedSouls.filter(id => SOULS_DB[id].type === 'BULLET');
            if (list.length > 0) {
                const idx = list.indexOf(player.equippedBullet);
                player.equippedBullet = list[(idx + dir + list.length) % list.length];
            }
        } else if (runtimeState.menuRow === 2) {
            const list = player.ownedSouls.filter(id => SOULS_DB[id].type === 'GUARDIAN');
            if (list.length > 0) {
                const idx = list.indexOf(player.equippedGuardian);
                player.equippedGuardian = list[(idx + dir + list.length) % list.length];
            }
        } else if (runtimeState.menuRow === 3) {
            const list = player.ownedSouls.filter(id => SOULS_DB[id].type === 'ENCHANT');
            if (list.length > 0) {
                const idx = list.indexOf(player.equippedEnchant);
                player.equippedEnchant = list[(idx + dir + list.length) % list.length];
            }
        }
    }
}

function updatePlayer() {
    const currentRoom = runtimeState.currentRoom;
    player.maxJumps = player.equippedEnchant === 'double_jump' ? 2 : 1;

    if (player.invulnTimer > 0) player.invulnTimer--;
    if (player.attackCooldown > 0) player.attackCooldown--;
    if (player.soulCastTimer > 0) player.soulCastTimer--;
    if (player.dropThroughTimer > 0) player.dropThroughTimer--;

    const regenInterval = player.equippedEnchant === 'mana_spring' ? 10 : 20;
    if (runtimeState.frameCount % regenInterval === 0 && player.mp < player.maxMp && !player.guardianActive) {
        player.mp = Math.min(player.maxMp, player.mp + 1);
    }

    const downHeld = isKeyDown(['ArrowDown', 'KeyS']);
    const jumpPressed = isKeyJustPressed(['KeyK', 'Space', 'KeyZ']) || (isKeyJustPressed(['KeyW', 'ArrowUp']) && !currentRoom.isSaveRoom && !downHeld);
    const attackPressed = isKeyJustPressed(['KeyJ']);

    if (isKeyJustPressed(['KeyQ', 'KeyL']) && player.dashTimer <= 0 && player.slideTimer <= 0 && player.attackTimer <= 0) {
        player.dashTimer = 14;
        player.invulnTimer = Math.max(player.invulnTimer, 10);
        player.vx = -player.facing * 4.2;
        audio.sfxDash();
    }

    if (downHeld && player.onGround && attackPressed && player.slideTimer <= 0) {
        player.slideTimer = 18;
        player.vx = player.facing * 4.4;
        audio.sfxDash();
    }

    if (player.dashTimer > 0) {
        player.dashTimer--;
        player.vx *= 0.92;
        if (player.dashTimer % 2 === 0) {
            player.afterimages.push({
                x: player.x, y: player.y, facing: player.facing,
                crouching: player.crouching, life: 12, color: 'rgba(96, 165, 250, 0.55)'
            });
        }
    } else if (player.slideTimer > 0) {
        player.slideTimer--;
        player.vx *= 0.94;
        if (player.slideTimer % 3 === 0) {
            player.afterimages.push({
                x: player.x, y: player.y, facing: player.facing,
                crouching: true, life: 10, color: 'rgba(250, 204, 21, 0.45)'
            });
        }
        for (const e of runtimeState.activeEnemies) {
            if (e.hp > 0 && rectOverlap(player, e)) {
                damageEnemy(e, Math.floor((player.str + getEquippedWeapon().atk) * 0.5), player.facing * 2);
            }
        }
    } else {
        const wantCrouch = downHeld && player.onGround;
        if (wantCrouch && !player.crouching) {
            player.crouching = true;
            player.y += 10;
            player.h = 20;
        } else if (!wantCrouch && player.crouching) {
            player.crouching = false;
            player.y -= 10;
            player.h = 30;
        }

        const moveLeft = isKeyDown(['ArrowLeft', 'KeyA']);
        const moveRight = isKeyDown(['ArrowRight', 'KeyD']);
        const wpn = getEquippedWeapon();
        const speedBonus = (player.guardianActive && player.equippedGuardian === 'devil_wings') ? 1.25 : 1.0;

        if (player.attackTimer > 0 && player.onGround && wpn.special !== 'vacuum') {
            player.vx = 0;
        } else if (!player.crouching) {
            if (moveLeft) {
                player.vx = -2.25 * speedBonus;
                if (player.attackTimer <= 0) player.facing = -1;
            } else if (moveRight) {
                player.vx = 2.25 * speedBonus;
                if (player.attackTimer <= 0) player.facing = 1;
            } else {
                player.vx = 0;
            }
        } else {
            player.vx = 0;
            if (moveLeft) player.facing = -1;
            if (moveRight) player.facing = 1;
        }

        if (jumpPressed) {
            if (downHeld && player.onGround) {
                const standingOnOneway = currentRoom.platforms.some(p =>
                    p.type === 'oneway' &&
                    player.x + player.w > p.x && player.x < p.x + p.w &&
                    Math.abs((player.y + player.h) - p.y) <= 4
                );
                if (standingOnOneway) {
                    player.dropThroughTimer = 16;
                    player.onGround = false;
                    player.y += 3;
                    player.vy = 1.6;
                    if (player.crouching) {
                        player.crouching = false;
                        player.y -= 10;
                        player.h = 30;
                    }
                    audio.playTone(220, 0.08, 'triangle', 0.05, 130);
                }
            } else if (player.onGround) {
                const jumpPower = (player.guardianActive && player.equippedGuardian === 'devil_wings') ? -5.9 : -5.4;
                player.vy = jumpPower;
                player.onGround = false;
                player.jumpsUsed = 1;
                if (player.crouching) {
                    player.crouching = false;
                    player.y -= 10;
                    player.h = 30;
                }
                audio.sfxJump();
            } else if (player.jumpsUsed < player.maxJumps) {
                player.vy = -4.9;
                player.jumpsUsed++;
                audio.sfxDoubleJump();
                spawnParticles(player.x + 7, player.y + player.h, '#93c5fd', 8, 2);
            }
        }
    }

    let gravity = 0.26;
    let maxFall = 6.5;
    if (player.guardianActive && player.equippedGuardian === 'devil_wings' && player.vy > 0) {
        gravity = 0.08;
        maxFall = 1.4;
    }
    player.vy = Math.min(maxFall, player.vy + gravity);

    player.x += player.vx;
    if (player.x < 0) player.x = 0;
    if (player.x + player.w > currentRoom.width) player.x = currentRoom.width - player.w;

    if (currentRoom.secretWall && !currentRoom.secretWall.broken) {
        const sw = currentRoom.secretWall;
        if (rectOverlap(player, sw)) {
            if (player.vx > 0) player.x = sw.x - player.w;
            else if (player.vx < 0) player.x = sw.x + sw.w;
        }
    }

    const prevBottom = player.y + player.h;
    player.y += player.vy;
    player.onGround = false;

    for (const p of currentRoom.platforms) {
        const withinX = player.x + player.w > p.x && player.x < p.x + p.w;
        if (!withinX) continue;

        if (p.type === 'solid') {
            if (player.vy >= 0 && prevBottom <= p.y + 5 && player.y + player.h >= p.y) {
                player.y = p.y - player.h;
                player.vy = 0;
                player.onGround = true;
                player.jumpsUsed = 0;
            } else if (player.vy < 0 && player.y <= p.y + p.h && prevBottom > p.y + p.h) {
                player.y = p.y + p.h;
                player.vy = 0;
            }
        } else if (p.type === 'oneway') {
            if (player.dropThroughTimer <= 0 && player.vy >= 0 && prevBottom <= p.y + 5 && player.y + player.h >= p.y) {
                player.y = p.y - player.h;
                player.vy = 0;
                player.onGround = true;
                player.jumpsUsed = 0;
            }
        }
    }

    if (currentRoom.isSaveRoom) {
        const distToSave = Math.hypot((player.x + 7) - 240, (player.y + 15) - 245);
        const manualSave = distToSave < 34 && isKeyJustPressed(['ArrowUp', 'KeyW']);
        const touchSave = distToSave < 14 && runtimeState.saveBannerTimer <= 0 && !player._touchedSavePoint;
        if (distToSave >= 24) {
            player._touchedSavePoint = false;
        }
        if (manualSave || touchSave) {
            player._touchedSavePoint = true;
            player.hp = player.maxHp;
            player.mp = player.maxMp;
            saveGameToStorage();
            audio.sfxSave();
            runtimeState.flashScreen = 10;
            spawnFloatingText(240, 206, 'HP/MP RESTORED & SAVED!', '#38bdf8', 1, 70);
            spawnParticles(240, 245, '#f87171', 20, 3);
        }
    }

    const upHeld = isKeyDown(['ArrowUp', 'KeyW']);
    const bulletInput = isKeyJustPressed(['KeyU', 'KeyX']) || (upHeld && attackPressed);

    if (bulletInput && player.soulCastTimer <= 0) {
        castBulletSoul();
    } else if (attackPressed && player.attackCooldown <= 0 && player.slideTimer <= 0) {
        performWeaponAttack();
    }

    if (player.attackTimer > 0) player.attackTimer--;

    const guardianInput = isKeyDown(['KeyI', 'KeyC']);
    const gSoul = SOULS_DB[player.equippedGuardian];
    if (guardianInput && gSoul && player.mp >= 2) {
        player.guardianActive = true;
        player.mp = Math.max(0, player.mp - gSoul.mpDrain);
        updateGuardianEffect(gSoul.id);
    } else {
        player.guardianActive = false;
    }

    if (Math.abs(player.vx) > 0.1 && player.onGround) {
        player.animTimer++;
        if (player.animTimer >= 7) {
            player.animTimer = 0;
            player.animFrame = (player.animFrame + 1) % 4;
        }
    } else {
        player.animFrame = 0;
    }

    player.afterimages.forEach(img => img.life--);
    player.afterimages = player.afterimages.filter(img => img.life > 0);

    checkRoomTransitions();
}

function updateProjectiles() {
    for (let i = runtimeState.projectiles.length - 1; i >= 0; i--) {
        const p = runtimeState.projectiles[i];
        p.life--;
        p.rot = (p.rot || 0) + 0.35;

        if (p.type === 'homing_scythe' && runtimeState.activeEnemies.length > 0) {
            const target = runtimeState.activeEnemies[0];
            const ang = Math.atan2((target.y + target.h / 2) - p.y, (target.x + target.w / 2) - p.x);
            p.vx += Math.cos(ang) * 0.28;
            p.vy += Math.sin(ang) * 0.28;
            const spd = Math.hypot(p.vx, p.vy);
            if (spd > 4.8) {
                p.vx = (p.vx / spd) * 4.8;
                p.vy = (p.vy / spd) * 4.8;
            }
        }

        if (p.accelX) p.vx += p.accelX;
        if (p.gravity) p.vy += p.gravity;
        p.x += p.vx;
        p.y += p.vy;

        for (const c of runtimeState.activeCandles) {
            if (!c.broken && rectOverlap(p, c)) {
                c.broken = true;
                spawnParticles(c.x + 6, c.y + 8, '#fbbf24', 8, 2);
                spawnPickup(c.x + 2, c.y + 4, c.drop);
            }
        }

        for (const e of runtimeState.activeEnemies) {
            if (e.hp > 0 && rectOverlap(p, e)) {
                damageEnemy(e, p.dmg, p.vx > 0 ? 1.5 : -1.5);
                if (!p.pierce) {
                    p.life = 0;
                    break;
                }
            }
        }

        if (p.life <= 0) runtimeState.projectiles.splice(i, 1);
    }

    for (let i = runtimeState.enemyProjectiles.length - 1; i >= 0; i--) {
        const ep = runtimeState.enemyProjectiles[i];
        ep.life--;
        ep.rot = (ep.rot || 0) + 0.25;
        if (ep.gravity) ep.vy += ep.gravity;
        ep.x += ep.vx;
        ep.y += ep.vy;

        if (rectOverlap(ep, player)) {
            takeDamage(ep.dmg);
            if (!ep.pierce) ep.life = 0;
        }
        if (ep.life <= 0) runtimeState.enemyProjectiles.splice(i, 1);
    }

    for (let i = runtimeState.lightningBolts.length - 1; i >= 0; i--) {
        runtimeState.lightningBolts[i].life--;
        if (runtimeState.lightningBolts[i].life <= 0) runtimeState.lightningBolts.splice(i, 1);
    }
}

function updateEnemies() {
    const currentRoom = runtimeState.currentRoom;
    for (let i = runtimeState.activeEnemies.length - 1; i >= 0; i--) {
        const e = runtimeState.activeEnemies[i];
        if (e.hp <= 0) {
            runtimeState.activeEnemies.splice(i, 1);
            continue;
        }
        if (e.hurtTimer > 0) e.hurtTimer--;
        e.aiTimer++;

        const distX = (player.x + player.w / 2) - (e.x + e.w / 2);
        const distY = (player.y + player.h / 2) - (e.y + e.h / 2);
        const dist = Math.hypot(distX, distY);

        if (e.type === 'skeleton') {
            e.facing = distX >= 0 ? 1 : -1;
            if (e.hurtTimer <= 0) {
                e.vx = (dist < 180 && dist > 65) ? e.facing * 0.85 : 0;
                if (dist < 200 && e.aiTimer % 115 === 0) {
                    runtimeState.enemyProjectiles.push({
                        type: 'bone', x: e.x + 6, y: e.y + 6, w: 8, h: 8,
                        vx: e.facing * 2.2, vy: -3.2, gravity: 0.15,
                        dmg: e.atk, life: 100
                    });
                }
            }
            e.vy += 0.25; e.x += e.vx; e.y += e.vy;
            if (e.y + e.h >= 288) { e.y = 288 - e.h; e.vy = 0; }
        } else if (e.type === 'bat') {
            e.facing = distX >= 0 ? 1 : -1;
            if (dist < 220) {
                e.x += e.facing * 1.15;
                e.y = e.baseY + Math.sin(e.aiTimer * 0.08) * 18 + (distY > 10 ? 0.4 : -0.2);
            } else {
                e.y = e.baseY + Math.sin(e.aiTimer * 0.06) * 8;
            }
        } else if (e.type === 'axe_armor') {
            e.facing = distX >= 0 ? 1 : -1;
            if (e.hurtTimer <= 0) {
                e.vx = (dist < 220 && dist > 48) ? e.facing * 0.65 : 0;
                if (dist < 220 && e.aiTimer % 130 === 0) {
                    runtimeState.enemyProjectiles.push({
                        type: 'axe', x: e.x + 6, y: e.y + 8, w: 14, h: 14,
                        vx: e.facing * 2.8, vy: 0, dmg: e.atk, life: 120
                    });
                }
            }
            e.vy += 0.25; e.x += e.vx; e.y += e.vy;
            if (e.y + e.h >= 288) { e.y = 288 - e.h; e.vy = 0; }
        } else if (e.type === 'medusa') {
            e.x -= 1.65;
            e.y = e.baseY + Math.sin(e.aiTimer * 0.07) * 26;
            if (e.x < -30) e.x = currentRoom.width + 20;
        } else if (e.type === 'ghost') {
            if (dist < 260) {
                e.facing = distX >= 0 ? 1 : -1;
                e.x += (distX / dist) * 0.75;
                e.y += (distY / dist) * 0.75;
            }
        } else if (e.type === 'merman') {
            e.facing = distX >= 0 ? 1 : -1;
            if (e.aiTimer % 120 === 0 && e.y + e.h >= 286) e.vy = -5.2;
            if (e.aiTimer % 120 === 35 && dist < 240) {
                runtimeState.enemyProjectiles.push({
                    type: 'fireball', x: e.x + 6, y: e.y + 8, w: 8, h: 8,
                    vx: e.facing * 2.6, vy: 0, dmg: e.atk, life: 110
                });
            }
            e.vy += 0.24; e.x += e.vx; e.y += e.vy;
            if (e.y + e.h >= 288) { e.y = 288 - e.h; e.vy = 0; }
        } else if (e.type === 'flame_demon') {
            e.facing = distX >= 0 ? 1 : -1;
            if (dist < 240 && e.aiTimer % 110 === 0) {
                for (let k = -1; k <= 1; k++) {
                    runtimeState.enemyProjectiles.push({
                        type: 'fireball', x: e.x + 8, y: e.y + 10, w: 10, h: 10,
                        vx: e.facing * 2.5, vy: k * 0.8, dmg: e.atk, life: 110
                    });
                }
            }
            e.vy += 0.25; e.x += e.vx; e.y += e.vy;
            if (e.y + e.h >= 288) { e.y = 288 - e.h; e.vy = 0; }
        } else if (e.type === 'final_guard') {
            e.facing = distX >= 0 ? 1 : -1;
            if (e.hurtTimer <= 0) e.vx = (dist < 210 && dist > 36) ? e.facing * 0.75 : 0;
            e.vy += 0.25; e.x += e.vx; e.y += e.vy;
            if (e.y + e.h >= 288) { e.y = 288 - e.h; e.vy = 0; }
        } else if (e.type === 'boss_great_armor') {
            e.phase = e.hp < e.maxHp * 0.5 ? 2 : 1;
            const spd = e.phase === 2 ? 1.5 : 1.0;
            if (e.state === 'idle') {
                e.facing = distX >= 0 ? 1 : -1;
                e.vx = e.facing * 0.9 * spd;
                if (e.aiTimer % Math.floor(110 / spd) === 0) {
                    e.state = 'charge';
                    e.vx = e.facing * 3.8 * spd;
                    audio.sfxDash();
                }
            } else if (e.state === 'charge') {
                if (e.x <= 16 || e.x + e.w >= 464 || e.aiTimer % 45 === 0) {
                    e.state = 'idle';
                    runtimeState.screenShake = 8;
                    runtimeState.enemyProjectiles.push({
                        type: 'shockwave', x: e.x + (e.facing === 1 ? e.w : -14), y: 272, w: 14, h: 16,
                        vx: e.facing * 3.2, vy: 0, dmg: e.atk, life: 110
                    });
                }
            }
            e.vy += 0.28; e.x += e.vx; e.y += e.vy;
            if (e.y + e.h >= 288) { e.y = 288 - e.h; e.vy = 0; }
        } else if (e.type === 'boss_death') {
            e.facing = distX >= 0 ? 1 : -1;
            e.phase = e.hp < e.maxHp * 0.5 ? 2 : 1;
            const spd = e.phase === 2 ? 1.45 : 1.0;

            const targetX = 240 + Math.cos(e.aiTimer * 0.025 * spd) * 160;
            const targetY = 135 + Math.sin(e.aiTimer * 0.05 * spd) * 55;
            e.x += (targetX - e.x) * 0.045;
            e.y += (targetY - e.y) * 0.045;

            if (e.aiTimer % Math.floor(80 / spd) === 0) {
                const ang = Math.atan2(distY, distX);
                runtimeState.enemyProjectiles.push({
                    type: 'scythe', x: e.x + 12, y: e.y + 18, w: 14, h: 14,
                    vx: Math.cos(ang) * 2.7 * spd, vy: Math.sin(ang) * 2.7 * spd,
                    dmg: e.atk, life: 150
                });
            }
            if (e.phase === 2 && e.aiTimer % 130 === 0) {
                for (let k = 0; k < 8; k++) {
                    const a = (Math.PI * 2 / 8) * k + e.aiTimer * 0.02;
                    runtimeState.enemyProjectiles.push({
                        type: 'orb', x: e.x + 16, y: e.y + 24, w: 10, h: 10,
                        vx: Math.cos(a) * 2.3, vy: Math.sin(a) * 2.3,
                        dmg: e.atk, life: 165
                    });
                }
            }
        } else if (e.type === 'boss_dracula') {
            e.facing = distX >= 0 ? 1 : -1;
            e.phase = e.hp < e.maxHp * 0.5 ? 2 : 1;

            if (e.phase === 1) {
                if (e.aiTimer % 120 === 0) {
                    spawnParticles(e.x + 16, e.y + 28, '#dc2626', 16, 2.5);
                    e.x = player.x > 240 ? 64 : 380;
                    e.y = 230;
                    spawnParticles(e.x + 16, e.y + 28, '#dc2626', 16, 2.5);

                    for (let k = -1; k <= 1; k++) {
                        runtimeState.enemyProjectiles.push({
                            type: 'fireball', x: e.x + 12, y: e.y + 16, w: 12, h: 12,
                            vx: e.facing * 3.1, vy: k * 0.9, dmg: e.atk, life: 130
                        });
                    }
                }
            } else {
                const tx = 240 + Math.sin(e.aiTimer * 0.03) * 140;
                const ty = 110 + Math.cos(e.aiTimer * 0.04) * 30;
                e.x += (tx - e.x) * 0.05;
                e.y += (ty - e.y) * 0.05;

                if (e.aiTimer % 65 === 0) {
                    runtimeState.enemyProjectiles.push({
                        type: 'meteor', x: player.x + (Math.random() - 0.5) * 90, y: 10, w: 16, h: 16,
                        vx: 0, vy: 3.6, dmg: e.atk, life: 100
                    });
                }
                if (e.aiTimer % 140 === 0) {
                    runtimeState.enemyProjectiles.push({
                        type: 'laser', x: e.x + 8, y: e.y + 40, w: 20, h: 240,
                        vx: 0, vy: 0, dmg: e.atk + 8, life: 28, pierce: true
                    });
                    runtimeState.screenShake = 10;
                }
            }
        }

        if (rectOverlap(player, e)) {
            takeDamage(e.atk);
        }
    }
}

function updatePickupsAndSouls() {
    for (let i = runtimeState.pickups.length - 1; i >= 0; i--) {
        const item = runtimeState.pickups[i];
        item.life--;
        item.vy += 0.18;
        item.y += item.vy;
        if (item.y + item.h >= 288) {
            item.y = 288 - item.h;
            item.vy = 0;
        }

        if (rectOverlap(player, item)) {
            if (item.type === 'heart') {
                player.mp = Math.min(player.maxMp, player.mp + 18);
                spawnFloatingText(item.x, item.y - 6, '+18 MP', '#60a5fa', 0.9, 30);
            } else if (item.type === 'potion') {
                player.mp = Math.min(player.maxMp, player.mp + 50);
                spawnFloatingText(item.x, item.y - 6, '+50 MP', '#38bdf8', 0.9, 35);
            } else if (item.type === 'meat') {
                player.hp = Math.min(player.maxHp, player.hp + 60);
                spawnFloatingText(item.x, item.y - 6, '+60 HP', '#4ade80', 0.95, 35);
            } else if (item.type === 'gold') {
                player.gold += 30;
                spawnFloatingText(item.x, item.y - 6, '+30 G', '#fde047', 0.9, 30);
            } else if (item.type === 'weapon') {
                if (!player.ownedWeapons.includes(item.weaponId)) {
                    player.ownedWeapons.push(item.weaponId);
                    player.equippedWeaponId = item.weaponId;
                }
                const wName = getEquippedWeapon().name;
                audio.sfxLevelUp();
                runtimeState.flashScreen = 12;
                spawnFloatingText(item.x, item.y - 14, `GET: ${wName}!`, '#67e8f9', 1.1, 80);
            }
            audio.playTone(780, 0.08, 'sine', 0.06, 1100);
            runtimeState.pickups.splice(i, 1);
            continue;
        }
        if (item.life <= 0) runtimeState.pickups.splice(i, 1);
    }

    for (let i = runtimeState.soulOrbs.length - 1; i >= 0; i--) {
        const orb = runtimeState.soulOrbs[i];
        orb.timer++;
        const tx = player.x + player.w / 2;
        const ty = player.y + player.h / 2;
        const dx = tx - orb.x;
        const dy = ty - orb.y;
        const dist = Math.hypot(dx, dy);

        if (orb.timer > 18) {
            const spd = Math.min(7.5, 2.2 + orb.timer * 0.12);
            orb.x += (dx / dist) * spd;
            orb.y += (dy / dist) * spd;
        } else {
            orb.y -= 0.6;
        }

        if (runtimeState.frameCount % 2 === 0) {
            spawnParticles(orb.x, orb.y, orb.color, 1, 0.8);
        }

        if (dist < 14) {
            acquireSoul(orb.soulId);
            runtimeState.soulOrbs.splice(i, 1);
        }
    }
}

function updateParticlesAndTexts() {
    for (let i = runtimeState.particles.length - 1; i >= 0; i--) {
        const p = runtimeState.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        if (p.life <= 0) runtimeState.particles.splice(i, 1);
    }
    for (let i = runtimeState.floatingTexts.length - 1; i >= 0; i--) {
        const t = runtimeState.floatingTexts[i];
        t.y += t.vy;
        t.life--;
        if (t.life <= 0) runtimeState.floatingTexts.splice(i, 1);
    }
}

function updateCamera() {
    const currentRoom = runtimeState.currentRoom;
    const targetCamX = player.x + player.w / 2 - NATIVE_W / 2;
    runtimeState.cameraX += (targetCamX - runtimeState.cameraX) * 0.15;
    runtimeState.cameraX = Math.max(0, Math.min(currentRoom.width - NATIVE_W, runtimeState.cameraX));
}

function checkRoomTransitions() {
    const currentRoom = runtimeState.currentRoom;
    if (player.x <= 4 && currentRoom.exits.left) {
        const ex = currentRoom.exits.left;
        loadRoom(ex.toRoom, ex.spawnX, ex.spawnY);
    } else if (player.x + player.w >= currentRoom.width - 4 && currentRoom.exits.right) {
        const ex = currentRoom.exits.right;
        loadRoom(ex.toRoom, ex.spawnX, ex.spawnY);
    } else if (player.y <= 10 && currentRoom.exits.top) {
        const ex = currentRoom.exits.top;
        loadRoom(ex.toRoom, ex.spawnX, ex.spawnY);
    } else if (player.y + player.h >= currentRoom.height - 6 && currentRoom.exits.bottom) {
        const ex = currentRoom.exits.bottom;
        loadRoom(ex.toRoom, ex.spawnX, ex.spawnY);
    }
}
