import { STATE } from '../core/constants.js';
import { runtimeState } from '../core/state.js';
import { audio } from '../audio/chiptune.js';
import { WEAPONS_DB } from '../data/weapons.js';
import { SOULS_DB } from '../data/souls.js';
import { player, getEquippedWeapon, getPlayerAttack, getPlayerDefense } from '../entities/player.js';
import { getSaveData } from './save.js';

export function rectOverlap(a, b) {
    return a.x < b.x + b.w &&
           a.x + a.w > b.x &&
           a.y < b.y + b.h &&
           a.y + a.h > b.y;
}

export function spawnParticles(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = Math.random() * speed;
        runtimeState.particles.push({
            x, y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 0.5,
            color,
            size: Math.random() > 0.5 ? 2 : 3,
            life: 14 + Math.floor(Math.random() * 14)
        });
    }
}

export function spawnFloatingText(x, y, text, color, scale = 1, life = 40) {
    runtimeState.floatingTexts.push({
        x, y, text, color, scale, life, vy: -0.45
    });
}

export function spawnPickup(x, y, type) {
    runtimeState.pickups.push({
        x, y, w: 10, h: 10,
        type, vy: -2.2, life: 540
    });
}

export function spawnSecretReward(sw) {
    if (sw.rewardType === 'weapon' && !player.ownedWeapons.includes(sw.rewardId)) {
        runtimeState.pickups.push({
            x: sw.rewardX, y: sw.rewardY, w: 14, h: 14,
            type: 'weapon', weaponId: sw.rewardId,
            vy: 0, life: 99999
        });
    }
}

export function acquireSoul(soulId) {
    const soul = SOULS_DB[soulId];
    if (!soul) return;
    if (!player.ownedSouls.includes(soulId)) {
        player.ownedSouls.push(soulId);
        if (soul.type === 'BULLET') player.equippedBullet = soulId;
        else if (soul.type === 'GUARDIAN') player.equippedGuardian = soulId;
        else if (soul.type === 'ENCHANT') player.equippedEnchant = soulId;
    }
    runtimeState.soulBannerName = `${soul.name} [${soul.type}]`;
    runtimeState.soulBannerTimer = 130;
    runtimeState.flashScreen = 14;
    audio.sfxSoulAcquire();
}

export function gainExp(amount) {
    const bonus = player.equippedEnchant === 'greed_soul' ? 1.25 : 1.0;
    player.exp += Math.round(amount * bonus);
    while (player.exp >= player.nextExp) {
        player.exp -= player.nextExp;
        player.level++;
        player.nextExp = Math.round(player.nextExp * 1.35);
        player.maxHp += 18;
        player.hp = player.maxHp;
        player.maxMp += 12;
        player.mp = player.maxMp;
        player.str += 2;
        player.con += 2;
        player.int += 2;
        player.lck += 1;
        audio.sfxLevelUp();
        runtimeState.flashScreen = 12;
        spawnFloatingText(player.x + 7, player.y - 16, 'LEVEL UP!', '#fde047', 1.2, 65);
    }
}

export function performWeaponAttack() {
    const currentRoom = runtimeState.currentRoom;
    const wpn = getEquippedWeapon();
    player.attackTimer = wpn.speed;
    player.attackCooldown = wpn.speed + (wpn.special === 'vacuum' ? 1 : 3);

    if (wpn.special === 'vacuum') {
        audio.sfxVacuumBlade();
        for (let i = -1; i <= 1; i++) {
            runtimeState.projectiles.push({
                type: 'vacuum_wave',
                x: player.x + (player.facing === 1 ? player.w : -16),
                y: player.y + 8 + i * 7,
                w: 18, h: 6,
                vx: player.facing * 6.5,
                vy: 0,
                dmg: Math.floor(getPlayerAttack() * 0.45),
                life: 16,
                pierce: true
            });
        }
    } else if (wpn.special === 'thunder') {
        audio.sfxThunder();
        const strikeX = player.x + (player.facing === 1 ? 36 : -36);
        runtimeState.lightningBolts.push({ x: strikeX, life: 12 });
        spawnParticles(strikeX, player.y + 10, '#fef08a', 14, 3);
    } else if (wpn.special === 'fire') {
        audio.sfxSlash();
        const fx = player.x + (player.facing === 1 ? player.w + 18 : -24);
        spawnParticles(fx, player.y + 12, '#f97316', 14, 2.8);
    } else {
        audio.sfxSlash();
    }

    const hitbox = {
        x: player.facing === 1 ? player.x + player.w : player.x - wpn.rangeX,
        y: player.y + (player.crouching ? 2 : 4),
        w: wpn.rangeX,
        h: wpn.rangeY
    };

    if (currentRoom.secretWall && !currentRoom.secretWall.broken) {
        if (rectOverlap(hitbox, currentRoom.secretWall)) {
            currentRoom.secretWall.broken = true;
            audio.sfxWallBreak();
            runtimeState.screenShake = 10;
            spawnParticles(currentRoom.secretWall.x + 12, currentRoom.secretWall.y + 48, '#94a3b8', 24, 3.5);
            spawnFloatingText(currentRoom.secretWall.x, currentRoom.secretWall.y - 10, 'SECRET ROOM FOUND!', '#fde047', 1.1, 75);
            spawnSecretReward(currentRoom.secretWall);
        }
    }

    for (const c of runtimeState.activeCandles) {
        if (!c.broken && rectOverlap(hitbox, c)) {
            c.broken = true;
            audio.sfxHit();
            spawnParticles(c.x + 6, c.y + 8, '#fbbf24', 10, 2);
            spawnPickup(c.x + 2, c.y + 4, c.drop);
        }
    }

    const dmg = getPlayerAttack();
    for (const e of runtimeState.activeEnemies) {
        if (e.hp > 0 && rectOverlap(hitbox, e)) {
            damageEnemy(e, dmg, player.facing * 2.0);
        }
    }
}

export function castBulletSoul() {
    const soul = SOULS_DB[player.equippedBullet];
    if (!soul) return;
    if (player.mp < soul.mpCost) {
        spawnFloatingText(player.x, player.y - 10, 'NO MP!', '#60a5fa', 0.9, 30);
        return;
    }

    player.mp -= soul.mpCost;
    player.soulCastTimer = 16;
    audio.sfxFireball();

    const startX = player.x + (player.facing === 1 ? player.w + 2 : -8);
    const startY = player.y + 10;

    if (soul.id === 'skeleton') {
        runtimeState.projectiles.push({
            type: 'bone', x: startX, y: startY, w: 10, h: 10,
            vx: player.facing * 3.2, vy: -3.6, gravity: 0.18,
            dmg: Math.floor(15 + player.int * 1.1), rot: 0, life: 90
        });
    } else if (soul.id === 'hellfire') {
        for (let i = -1; i <= 1; i++) {
            runtimeState.projectiles.push({
                type: 'fireball', x: startX, y: startY + i * 6, w: 12, h: 12,
                vx: player.facing * 4.2, vy: i * 0.95, gravity: 0,
                dmg: Math.floor(22 + player.int * 1.3), rot: 0, life: 95
            });
        }
    } else if (soul.id === 'axe_armor') {
        runtimeState.projectiles.push({
            type: 'axe', x: startX, y: startY - 4, w: 18, h: 18,
            vx: player.facing * 4.5, vy: 0, accelX: -player.facing * 0.11, gravity: 0,
            dmg: Math.floor(24 + player.int * 1.4), rot: 0, life: 110, pierce: true
        });
    } else if (soul.id === 'medusa_beam') {
        runtimeState.projectiles.push({
            type: 'beam', x: startX, y: startY + 2, w: 28, h: 6,
            vx: player.facing * 7.2, vy: 0, gravity: 0,
            dmg: Math.floor(26 + player.int * 1.4), rot: 0, life: 70, pierce: true
        });
    } else if (soul.id === 'death_scythe') {
        for (let i = -1; i <= 1; i += 2) {
            runtimeState.projectiles.push({
                type: 'homing_scythe', x: startX, y: startY + i * 12, w: 16, h: 16,
                vx: player.facing * 3.0, vy: i * 1.2, gravity: 0,
                dmg: Math.floor(28 + player.int * 1.5), rot: 0, life: 120, pierce: true
            });
        }
    }
}

export function updateGuardianEffect(soulId) {
    const cx = player.x + player.w / 2;
    const cy = player.y + player.h / 2;

    if (soulId === 'bat_familiar') {
        if (runtimeState.frameCount % 22 === 0 && runtimeState.activeEnemies.length > 0) {
            const target = runtimeState.activeEnemies[0];
            const ang = Math.atan2((target.y + target.h / 2) - (cy - 18), (target.x + target.w / 2) - cx);
            runtimeState.projectiles.push({
                type: 'sonic', x: cx, y: cy - 18, w: 10, h: 10,
                vx: Math.cos(ang) * 4.5, vy: Math.sin(ang) * 4.5,
                dmg: Math.max(8, Math.floor(player.int * 0.9)), life: 70
            });
            audio.playTone(980, 0.05, 'sine', 0.03, 1450);
        }
    } else if (soulId === 'bone_shield') {
        for (let i = 0; i < 3; i++) {
            const ang = runtimeState.frameCount * 0.13 + (i * Math.PI * 2 / 3);
            const fx = cx + Math.cos(ang) * 26;
            const fy = cy + Math.sin(ang) * 26;
            const fBox = { x: fx - 6, y: fy - 6, w: 12, h: 12 };

            for (let j = runtimeState.enemyProjectiles.length - 1; j >= 0; j--) {
                if (rectOverlap(fBox, runtimeState.enemyProjectiles[j])) {
                    spawnParticles(fx, fy, '#38bdf8', 5, 1.5);
                    runtimeState.enemyProjectiles.splice(j, 1);
                }
            }
            if (runtimeState.frameCount % 10 === 0) {
                for (const e of runtimeState.activeEnemies) {
                    if (e.hp > 0 && rectOverlap(fBox, e)) {
                        damageEnemy(e, Math.max(7, Math.floor(player.int * 0.8)), 0);
                    }
                }
            }
        }
    }
}

export function damageEnemy(enemy, rawDmg, knockbackX) {
    if (enemy.hurtTimer > 0) return;
    const wpn = getEquippedWeapon();
    const hurtCd = wpn.special === 'vacuum' ? 4 : 9;
    const dmg = Math.max(1, rawDmg + Math.floor(Math.random() * 4 - 1));
    enemy.hp -= dmg;
    enemy.hurtTimer = hurtCd;
    if (!enemy.isBoss) {
        enemy.vx = knockbackX;
    }

    audio.sfxHit();
    if (wpn.special !== 'vacuum') runtimeState.hitStop = 2;
    spawnFloatingText(enemy.x + enemy.w / 2, enemy.y - 4, `${dmg}`, '#ffffff', 1, 35);
    spawnParticles(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, '#f87171', 6, 2);

    if (enemy.hp <= 0) {
        onEnemyDefeated(enemy);
    }
}

function onEnemyDefeated(enemy) {
    const currentRoom = runtimeState.currentRoom;
    spawnParticles(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, '#fb923c', 22, 3.5);
    gainExp(enemy.exp);

    if (enemy.isBoss) {
        currentRoom.bossDefeated = true;
        runtimeState.screenShake = 22;
        audio.stopBGM();
        if (enemy.soulId) {
            runtimeState.soulOrbs.push({
                x: enemy.x + enemy.w / 2,
                y: enemy.y + enemy.h / 2,
                soulId: enemy.soulId,
                color: SOULS_DB[enemy.soulId].color,
                timer: 0
            });
        }
        if (enemy.isFinalBoss) {
            setTimeout(() => {
                runtimeState.gameState = STATE.VICTORY;
                audio.sfxLevelUp();
            }, 1800);
        } else {
            setTimeout(() => audio.startBGM(false), 1200);
        }
        return;
    }

    const baseSoulRate = player.equippedEnchant === 'greed_soul' ? 0.22 : 0.125;
    if (enemy.soulId && Math.random() < baseSoulRate) {
        runtimeState.soulOrbs.push({
            x: enemy.x + enemy.w / 2,
            y: enemy.y + enemy.h / 2,
            soulId: enemy.soulId,
            color: SOULS_DB[enemy.soulId].color,
            timer: 0
        });
    } else if (enemy.weaponDrop && !player.ownedWeapons.includes(enemy.weaponDrop) && Math.random() < 0.10) {
        runtimeState.pickups.push({
            x: enemy.x + 4, y: enemy.y + 8, w: 14, h: 14,
            type: 'weapon', weaponId: enemy.weaponDrop,
            vy: -2.6, life: 600
        });
    } else {
        const roll = Math.random();
        if (roll < 0.45) spawnPickup(enemy.x + 4, enemy.y + 8, 'heart');
        else if (roll < 0.75) spawnPickup(enemy.x + 4, enemy.y + 8, 'gold');
        else if (roll < 0.88) spawnPickup(enemy.x + 4, enemy.y + 8, 'meat');
    }
}

export function takeDamage(rawDmg) {
    if (player.invulnTimer > 0) return;
    const def = getPlayerDefense();
    const dmg = Math.max(1, rawDmg - Math.floor(def * 0.55));
    player.hp = Math.max(0, player.hp - dmg);

    const knockMult = player.equippedEnchant === 'great_armor_def' ? 0.5 : 1.0;
    player.invulnTimer = player.equippedEnchant === 'great_armor_def' ? 65 : 50;
    player.vy = -2.8 * knockMult;
    player.vx = -player.facing * 2.2 * knockMult;

    audio.sfxHurt();
    runtimeState.screenShake = 7;
    spawnFloatingText(player.x + 7, player.y - 6, `-${dmg}`, '#ef4444', 1.1, 45);
    spawnParticles(player.x + 7, player.y + 15, '#ef4444', 10, 2.5);

    if (player.hp <= 0) {
        audio.stopBGM();
        runtimeState.gameOverSelection = getSaveData() ? 0 : 1;
        runtimeState.gameState = STATE.GAMEOVER;
    }
}
