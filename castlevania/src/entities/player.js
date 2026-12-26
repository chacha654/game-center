import { WEAPONS_DB } from '../data/weapons.js';
import { SOULS_DB } from '../data/souls.js';

export const player = {
    x: 64,
    y: 220,
    w: 14,
    h: 30,
    vx: 0,
    vy: 0,
    facing: 1,
    onGround: false,
    crouching: false,
    jumpsUsed: 0,
    maxJumps: 2,

    dropThroughTimer: 0,
    slideTimer: 0,
    attackTimer: 0,
    attackCooldown: 0,
    dashTimer: 0,
    invulnTimer: 0,
    soulCastTimer: 0,
    guardianActive: false,
    animFrame: 0,
    animTimer: 0,
    _touchedSavePoint: false,

    afterimages: [],

    level: 1,
    exp: 0,
    nextExp: 45,
    hp: 150,
    maxHp: 150,
    mp: 100,
    maxMp: 100,
    str: 12,
    con: 10,
    int: 12,
    lck: 10,
    gold: 0,

    ownedWeapons: ['short_sword', 'rapier'],
    equippedWeaponId: 'short_sword',

    ownedSouls: ['skeleton', 'bat_familiar', 'double_jump'],
    equippedBullet: 'skeleton',
    equippedGuardian: 'bat_familiar',
    equippedEnchant: 'double_jump'
};

export function getEquippedWeapon() {
    return WEAPONS_DB[player.equippedWeaponId] || WEAPONS_DB.short_sword;
}

export function getPlayerAttack() {
    const wpn = getEquippedWeapon();
    let baseAtk = player.str + wpn.atk;
    if (player.equippedEnchant === 'skeleton_str') {
        baseAtk = Math.floor(baseAtk * 1.25);
    }
    return baseAtk;
}

export function getPlayerDefense() {
    let def = player.con;
    if (player.equippedEnchant === 'great_armor_def') {
        def = Math.floor(def * 1.3) + 4;
    }
    return def;
}

export function getSoulInfo(soulId) {
    return SOULS_DB[soulId];
}
