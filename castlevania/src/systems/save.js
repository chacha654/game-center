import { SAVE_STORAGE_KEY } from '../core/constants.js';
import { runtimeState } from '../core/state.js';
import { player } from '../entities/player.js';
import { ROOMS } from '../world/rooms.js';

export function formatPlayTime(frames) {
    const totalSec = Math.floor(frames / 60);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getMapCoveragePercent() {
    const exploredCount = ROOMS.filter(r => r.explored).length;
    return Math.round((exploredCount / ROOMS.length) * 100);
}

export function getSaveData() {
    try {
        const raw = localStorage.getItem(SAVE_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.roomId === 'number' && parsed.player) {
            return parsed;
        }
    } catch (e) {}
    return null;
}

export function saveGameToStorage() {
    const currentRoom = runtimeState.currentRoom;
    const data = {
        version: 1,
        timestamp: Date.now(),
        roomId: currentRoom.id,
        roomName: currentRoom.name,
        spawnX: Math.round(player.x),
        spawnY: Math.round(player.y),
        playTimeFrames: runtimeState.playTimeFrames,
        coverage: getMapCoveragePercent(),
        player: {
            level: player.level,
            exp: player.exp,
            nextExp: player.nextExp,
            maxHp: player.maxHp,
            maxMp: player.maxMp,
            str: player.str,
            con: player.con,
            int: player.int,
            lck: player.lck,
            gold: player.gold,
            ownedWeapons: [...player.ownedWeapons],
            equippedWeaponId: player.equippedWeaponId,
            ownedSouls: [...player.ownedSouls],
            equippedBullet: player.equippedBullet,
            equippedGuardian: player.equippedGuardian,
            equippedEnchant: player.equippedEnchant
        },
        roomsState: ROOMS.map(r => ({
            id: r.id,
            explored: !!r.explored,
            bossDefeated: !!r.bossDefeated,
            secretBroken: r.secretWall ? !!r.secretWall.broken : false
        }))
    };
    try {
        localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
        runtimeState.saveBannerTimer = 140;
        runtimeState.saveBannerInfo = `${currentRoom.name}  •  LV.${player.level}  •  探索度 ${data.coverage}%`;
        return true;
    } catch (e) {
        return false;
    }
}

export function loadGameFromStorage(loadRoomFn) {
    const data = getSaveData();
    if (!data) return false;

    runtimeState.playTimeFrames = data.playTimeFrames || 0;
    const p = data.player;
    player.level = p.level || 1;
    player.exp = p.exp || 0;
    player.nextExp = p.nextExp || 45;
    player.maxHp = p.maxHp || 150;
    player.hp = player.maxHp;
    player.maxMp = p.maxMp || 100;
    player.mp = player.maxMp;
    player.str = p.str || 12;
    player.con = p.con || 10;
    player.int = p.int || 12;
    player.lck = p.lck || 10;
    player.gold = p.gold || 0;
    player.ownedWeapons = Array.isArray(p.ownedWeapons) && p.ownedWeapons.length ? [...p.ownedWeapons] : ['short_sword'];
    player.equippedWeaponId = p.equippedWeaponId || player.ownedWeapons[0];
    player.ownedSouls = Array.isArray(p.ownedSouls) ? [...p.ownedSouls] : ['skeleton', 'bat_familiar', 'double_jump'];
    player.equippedBullet = p.equippedBullet || 'skeleton';
    player.equippedGuardian = p.equippedGuardian || 'bat_familiar';
    player.equippedEnchant = p.equippedEnchant || 'double_jump';
    player.invulnTimer = 0;

    if (Array.isArray(data.roomsState)) {
        data.roomsState.forEach(rs => {
            const room = ROOMS.find(r => r.id === rs.id);
            if (room) {
                room.explored = !!rs.explored;
                if (room.isBossRoom) room.bossDefeated = !!rs.bossDefeated;
                if (room.secretWall) room.secretWall.broken = !!rs.secretBroken;
            }
        });
    }

    loadRoomFn(data.roomId, data.spawnX || 240, data.spawnY || 248);
    return true;
}

export function clearSaveStorage() {
    try {
        localStorage.removeItem(SAVE_STORAGE_KEY);
    } catch (e) {}
}
