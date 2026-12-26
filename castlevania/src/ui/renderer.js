import { NATIVE_W, NATIVE_H, STATE } from '../core/constants.js';
import { runtimeState } from '../core/state.js';
import { SOULS_DB } from '../data/souls.js';
import { ROOMS } from '../world/rooms.js';
import { player, getEquippedWeapon, getPlayerAttack, getPlayerDefense } from '../entities/player.js';
import { getSaveData, formatPlayTime, getMapCoveragePercent } from '../systems/save.js';

export function draw(ctx) {
    ctx.save();

    if (runtimeState.screenShake > 0) {
        ctx.translate(
            Math.round((Math.random() - 0.5) * runtimeState.screenShake),
            Math.round((Math.random() - 0.5) * runtimeState.screenShake)
        );
    }

    if (runtimeState.gameState === STATE.TITLE) {
        drawTitleScreen(ctx);
        ctx.restore();
        return;
    }

    const currentRoom = runtimeState.currentRoom;
    drawCastleBackground(ctx, currentRoom);

    ctx.save();
    ctx.translate(-Math.round(runtimeState.cameraX), 0);

    drawPlatforms(ctx, currentRoom);

    if (currentRoom.isSaveRoom) {
        drawSaveOctahedron(ctx, 240, 240);
    }

    drawCandles(ctx);
    drawPickupsAndSouls(ctx);
    drawEnemies(ctx);
    drawPlayer(ctx);
    drawProjectiles(ctx);
    drawParticlesAndTexts(ctx);

    if (currentRoom.hasWater) {
        ctx.fillStyle = 'rgba(14, 165, 233, 0.25)';
        ctx.fillRect(0, 268, currentRoom.width, 20);
        ctx.fillStyle = 'rgba(125, 211, 252, 0.45)';
        for (let wx = 0; wx < currentRoom.width; wx += 16) {
            const wy = 268 + Math.sin(runtimeState.frameCount * 0.1 + wx * 0.1) * 1.5;
            ctx.fillRect(wx, wy, 10, 2);
        }
    }

    ctx.restore();

    drawHUD(ctx, currentRoom);

    if (runtimeState.soulBannerTimer > 0) drawSoulAcquiredBanner(ctx);
    if (runtimeState.saveBannerTimer > 0) drawGameSavedBanner(ctx);
    if (runtimeState.flashScreen > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${runtimeState.flashScreen / 22})`;
        ctx.fillRect(0, 0, NATIVE_W, NATIVE_H);
    }

    if (runtimeState.gameState === STATE.MENU) drawSoulEquipMenu(ctx);
    else if (runtimeState.gameState === STATE.MAP) drawFullMap(ctx, currentRoom);
    else if (runtimeState.gameState === STATE.GAMEOVER) drawGameOverScreen(ctx);
    else if (runtimeState.gameState === STATE.VICTORY) drawVictoryScreen(ctx);

    ctx.restore();
}

function drawTitleScreen(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, NATIVE_H);
    grad.addColorStop(0, '#090514');
    grad.addColorStop(0.55, '#1e1136');
    grad.addColorStop(1, '#09090b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, NATIVE_W, NATIVE_H);

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(355, 86, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
    ctx.beginPath();
    ctx.arc(355, 86, 56, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f0a1e';
    ctx.fillRect(40, 140, 35, 180);
    ctx.beginPath(); ctx.moveTo(40, 140); ctx.lineTo(57, 95); ctx.lineTo(75, 140); ctx.fill();
    ctx.fillRect(95, 110, 50, 210);
    ctx.beginPath(); ctx.moveTo(95, 110); ctx.lineTo(120, 55); ctx.lineTo(145, 110); ctx.fill();
    ctx.fillRect(165, 165, 90, 155);
    ctx.fillRect(310, 130, 45, 190);
    ctx.beginPath(); ctx.moveTo(310, 130); ctx.lineTo(332, 78); ctx.lineTo(355, 130); ctx.fill();

    ctx.textAlign = 'center';
    ctx.font = 'bold 28px serif';
    ctx.fillStyle = '#450a0a';
    ctx.fillText('CASTLEVANIA', NATIVE_W / 2 + 2, 92);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('CASTLEVANIA', NATIVE_W / 2, 90);

    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = '#c084fc';
    ctx.fillText('~ NOCTURNE OF ECLIPSE ~', NATIVE_W / 2, 114);

    ctx.font = 'bold 18px sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('恶 魔 城 ： 月 影 轮 舞', NATIVE_W / 2, 144);

    const saveData = getSaveData();
    if (saveData) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(105, 160, 270, 34);
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 1;
        ctx.strokeRect(105, 160, 270, 34);
        ctx.font = '10px sans-serif';
        ctx.fillStyle = '#93c5fd';
        ctx.fillText(`存档记录: ${saveData.roomName}  |  LV.${saveData.player.level}`, NATIVE_W / 2, 174);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillText(`地图探索度: ${saveData.coverage}%  |  游戏时间: ${formatPlayTime(saveData.playTimeFrames || 0)}`, NATIVE_W / 2, 188);

        ctx.font = 'bold 13px monospace';
        const sel0 = runtimeState.titleMenuSelection === 0;
        ctx.fillStyle = sel0 ? '#fde047' : '#94a3b8';
        ctx.fillText(sel0 ? '▶ CONTINUE (读取存档) ◀' : 'CONTINUE (读取存档)', NATIVE_W / 2, 218);

        const sel1 = runtimeState.titleMenuSelection === 1;
        ctx.fillStyle = sel1 ? '#fde047' : '#94a3b8';
        ctx.fillText(sel1 ? '▶ NEW GAME (新游戏) ◀' : 'NEW GAME (新游戏)', NATIVE_W / 2, 240);
    } else if (Math.floor(runtimeState.frameCount / 25) % 2 === 0) {
        ctx.font = 'bold 14px monospace';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('▶ NEW GAME  [ ENTER / SPACE ] ◀', NATIVE_W / 2, 212);
    }

    ctx.font = '11px monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('12 ROOMS • 3 BOSSES • 8 WEAPONS • 12 TACTICAL SOULS', NATIVE_W / 2, 286);
    ctx.textAlign = 'left';
}

function drawCastleBackground(ctx, currentRoom) {
    const theme = currentRoom.bgTheme;
    const bgGrad = ctx.createLinearGradient(0, 0, 0, NATIVE_H);

    const palettes = {
        entrance: ['#0b1021', '#1c2440'],
        corridor: ['#240b18', '#3d1226'],
        chapel: ['#130c2e', '#26174a'],
        library: ['#1c140d', '#332418'],
        reservoir: ['#061e26', '#0c3645'],
        save: ['#0c192c', '#172554'],
        clocktower: ['#1a120b', '#2e1f14'],
        lab: ['#0b2117', '#133827'],
        arena: ['#260e0e', '#401717'],
        keep: ['#111827', '#1f2937'],
        throne: ['#24070e', '#0f0306']
    };
    const pal = palettes[theme] || palettes.entrance;
    bgGrad.addColorStop(0, pal[0]);
    bgGrad.addColorStop(1, pal[1]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, NATIVE_W, NATIVE_H);

    if (theme === 'entrance' || theme === 'throne' || theme === 'keep') {
        const moonX = 360 - runtimeState.cameraX * 0.1;
        ctx.fillStyle = theme === 'throne' ? '#ef4444' : '#fef9c3';
        ctx.beginPath();
        ctx.arc(moonX, 74, 30, 0, Math.PI * 2);
        ctx.fill();
    }

    const parallaxX = -(runtimeState.cameraX * 0.45) % 160;
    for (let x = parallaxX - 160; x < NATIVE_W + 160; x += 160) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.fillRect(x + 12, 32, 24, 256);

        if (theme === 'library') {
            ctx.fillStyle = 'rgba(69, 26, 3, 0.45)';
            ctx.fillRect(x + 48, 80, 96, 208);
            ctx.fillStyle = 'rgba(180, 83, 9, 0.35)';
            for (let sy = 96; sy < 280; sy += 28) {
                ctx.fillRect(x + 52, sy, 88, 4);
            }
        } else {
            ctx.fillStyle = theme === 'chapel' ? 'rgba(99, 102, 241, 0.28)' : 'rgba(30, 41, 59, 0.45)';
            ctx.beginPath();
            ctx.moveTo(x + 62, 190);
            ctx.lineTo(x + 62, 95);
            ctx.quadraticCurveTo(x + 90, 58, x + 118, 95);
            ctx.lineTo(x + 118, 190);
            ctx.closePath();
            ctx.fill();
        }

        if (theme === 'clocktower') {
            ctx.strokeStyle = 'rgba(217, 119, 6, 0.25)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(x + 90, 130, 36, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
}

function drawPlatforms(ctx, currentRoom) {
    for (const p of currentRoom.platforms) {
        if (p.type === 'solid') {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(p.x, p.y, p.w, p.h);
            ctx.fillStyle = '#334155';
            ctx.fillRect(p.x, p.y, p.w, 4);

            ctx.strokeStyle = '#0f172a';
            ctx.lineWidth = 1;
            for (let bx = p.x; bx < p.x + p.w; bx += 16) {
                ctx.strokeRect(bx, p.y + 4, 16, 14);
                ctx.strokeRect(bx + 8, p.y + 18, 16, 14);
            }
        } else {
            ctx.fillStyle = '#78350f';
            ctx.fillRect(p.x, p.y, p.w, p.h);
            ctx.fillStyle = '#d97706';
            ctx.fillRect(p.x, p.y, p.w, 3);
            ctx.fillStyle = '#451a03';
            for (let px = p.x + 8; px < p.x + p.w; px += 16) {
                ctx.fillRect(px, p.y, 2, p.h);
            }
        }
    }

    if (currentRoom.secretWall && !currentRoom.secretWall.broken) {
        const sw = currentRoom.secretWall;
        ctx.fillStyle = '#334155';
        ctx.fillRect(sw.x, sw.y, sw.w, sw.h);
        ctx.strokeStyle = '#0f172a';
        ctx.strokeRect(sw.x, sw.y, sw.w, sw.h);
        ctx.strokeStyle = '#94a3b8';
        ctx.beginPath();
        ctx.moveTo(sw.x + 6, sw.y + 20);
        ctx.lineTo(sw.x + 14, sw.y + 42);
        ctx.lineTo(sw.x + 8, sw.y + 68);
        ctx.stroke();
    }

    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    if (currentRoom.exits.left) ctx.fillRect(0, 224, 8, 64);
    if (currentRoom.exits.right) ctx.fillRect(currentRoom.width - 8, 224, 8, 64);
    if (currentRoom.exits.top) ctx.fillRect(currentRoom.id === 3 ? 156 : (currentRoom.id === 6 ? 736 : 72), 0, 48, 10);
}

function drawSaveOctahedron(ctx, cx, cy) {
    const angle = runtimeState.frameCount * 0.05;
    const w = Math.abs(Math.cos(angle)) * 14 + 4;
    const h = 22;

    ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
    ctx.beginPath();
    ctx.arc(cx, cy, 26 + Math.sin(runtimeState.frameCount * 0.1) * 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(cx, cy - h); ctx.lineTo(cx + w, cy); ctx.lineTo(cx - w, cy);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.moveTo(cx, cy + h); ctx.lineTo(cx + w, cy); ctx.lineTo(cx - w, cy);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = '#fca5a5';
    ctx.stroke();

    if (Math.hypot((player.x + 7) - cx, (player.y + 15) - cy) < 34) {
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('按 [↑] 或触碰保存进度', cx, cy - 30);
        ctx.textAlign = 'left';
    }
}

function drawCandles(ctx) {
    for (const c of runtimeState.activeCandles) {
        if (c.broken) continue;
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(c.x + 4, c.y + 10, 4, 10);
        ctx.fillRect(c.x + 2, c.y + 18, 8, 2);
        const flicker = Math.sin(runtimeState.frameCount * 0.3 + c.x) * 1.5;
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(c.x + 6 + flicker * 0.4, c.y + 6, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(c.x + 6 + flicker * 0.4, c.y + 7, 2, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawPickupsAndSouls(ctx) {
    for (const item of runtimeState.pickups) {
        if (item.type === 'heart') {
            ctx.fillStyle = '#f43f5e';
            ctx.fillRect(item.x + 1, item.y + 2, 8, 5);
            ctx.fillRect(item.x + 2, item.y + 1, 2, 7);
            ctx.fillRect(item.x + 6, item.y + 1, 2, 7);
            ctx.fillRect(item.x + 4, item.y + 7, 2, 2);
        } else if (item.type === 'potion') {
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(item.x + 2, item.y + 3, 6, 7);
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(item.x + 3, item.y + 1, 4, 2);
        } else if (item.type === 'meat') {
            ctx.fillStyle = '#b45309';
            ctx.fillRect(item.x + 2, item.y + 2, 8, 6);
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(item.x, item.y + 4, 12, 2);
        } else if (item.type === 'gold') {
            ctx.fillStyle = '#eab308';
            ctx.beginPath();
            ctx.arc(item.x + 5, item.y + 6, 4.5, 0, Math.PI * 2);
            ctx.fill();
        } else if (item.type === 'weapon') {
            ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
            ctx.beginPath();
            ctx.arc(item.x + 7, item.y + 7, 11 + Math.sin(runtimeState.frameCount * 0.2) * 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#67e8f9';
            ctx.fillRect(item.x + 6, item.y, 2, 12);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(item.x + 3, item.y + 9, 8, 2);
        }
    }

    for (const orb of runtimeState.soulOrbs) {
        const pulse = 6 + Math.sin(runtimeState.frameCount * 0.35) * 2.5;
        ctx.fillStyle = orb.color;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, pulse + 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, pulse * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(orb.x, orb.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawEnemies(ctx) {
    for (const e of runtimeState.activeEnemies) {
        if (e.hp <= 0) continue;
        ctx.save();
        if (e.hurtTimer > 0 && e.hurtTimer % 2 === 0) {
            ctx.filter = 'brightness(2.5)';
        }

        if (e.type === 'skeleton') {
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(e.x + 4, e.y + 2, 8, 8);
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(e.x + (e.facing === 1 ? 8 : 5), e.y + 5, 2, 2);
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(e.x + 5, e.y + 11, 6, 10);
            ctx.fillRect(e.x + 4, e.y + 21, 3, 11);
            ctx.fillRect(e.x + 9, e.y + 21, 3, 11);
        } else if (e.type === 'bat') {
            const wingY = Math.sin(runtimeState.frameCount * 0.45) * 5;
            ctx.fillStyle = '#581c87';
            ctx.fillRect(e.x + 6, e.y + 4, 6, 7);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(e.x + 7, e.y + 6, 1.5, 1.5);
            ctx.fillRect(e.x + 10, e.y + 6, 1.5, 1.5);
            ctx.fillStyle = '#3b0764';
            ctx.beginPath();
            ctx.moveTo(e.x + 6, e.y + 6); ctx.lineTo(e.x - 2, e.y + 2 + wingY); ctx.lineTo(e.x + 3, e.y + 11);
            ctx.moveTo(e.x + 12, e.y + 6); ctx.lineTo(e.x + 20, e.y + 2 + wingY); ctx.lineTo(e.x + 15, e.y + 11);
            ctx.fill();
        } else if (e.type === 'axe_armor' || e.type === 'final_guard') {
            const isGuard = e.type === 'final_guard';
            ctx.fillStyle = isGuard ? '#1e1b4b' : '#475569';
            ctx.fillRect(e.x + 3, e.y + 2, e.w - 6, e.h - 10);
            ctx.fillStyle = isGuard ? '#fde047' : '#94a3b8';
            ctx.fillRect(e.x + 5, e.y + 4, e.w - 10, 8);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(e.x + (e.facing === 1 ? e.w - 10 : 6), e.y + 7, 4, 2);
            ctx.fillStyle = '#cbd5e1';
            const wpnX = e.facing === 1 ? e.x + e.w - 2 : e.x - 6;
            ctx.fillRect(wpnX, e.y + 4, 5, e.h - 10);
        } else if (e.type === 'medusa') {
            ctx.fillStyle = '#15803d';
            ctx.beginPath();
            ctx.arc(e.x + 9, e.y + 9, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(e.x + 5, e.y + 7, 2, 2);
            ctx.fillRect(e.x + 11, e.y + 7, 2, 2);
        } else if (e.type === 'ghost') {
            ctx.fillStyle = 'rgba(147, 197, 253, 0.72)';
            ctx.beginPath();
            ctx.arc(e.x + 8, e.y + 9, 8, Math.PI, 0);
            ctx.lineTo(e.x + 16, e.y + 22);
            ctx.lineTo(e.x, e.y + 22);
            ctx.fill();
            ctx.fillStyle = '#1e3a8a';
            ctx.fillRect(e.x + 5, e.y + 8, 2, 3);
            ctx.fillRect(e.x + 10, e.y + 8, 2, 3);
        } else if (e.type === 'merman') {
            ctx.fillStyle = '#0d9488';
            ctx.fillRect(e.x + 3, e.y + 2, 12, 24);
            ctx.fillStyle = '#5eead4';
            ctx.fillRect(e.x + 5, e.y + 4, 8, 7);
            ctx.fillStyle = '#0f766e';
            ctx.fillRect(e.x + 4, e.y + 26, 4, 6);
            ctx.fillRect(e.x + 10, e.y + 26, 4, 6);
        } else if (e.type === 'flame_demon') {
            ctx.fillStyle = '#b91c1c';
            ctx.fillRect(e.x + 4, e.y + 4, 14, 26);
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.moveTo(e.x + 4, e.y + 10); ctx.lineTo(e.x - 6, e.y + 2); ctx.lineTo(e.x + 4, e.y + 20);
            ctx.moveTo(e.x + 18, e.y + 10); ctx.lineTo(e.x + 28, e.y + 2); ctx.lineTo(e.x + 18, e.y + 20);
            ctx.fill();
        } else if (e.type === 'boss_great_armor') {
            ctx.fillStyle = '#334155';
            ctx.fillRect(e.x + 4, e.y + 6, 34, 48);
            ctx.fillStyle = e.phase === 2 ? '#ef4444' : '#cbd5e1';
            ctx.fillRect(e.x + 10, e.y + 2, 22, 14);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(e.x + (e.facing === 1 ? 24 : 12), e.y + 8, 6, 3);
            ctx.fillStyle = '#e2e8f0';
            const sx = e.facing === 1 ? e.x + 36 : e.x - 14;
            ctx.fillRect(sx, e.y + 10, 14, 46);
        } else if (e.type === 'boss_death') {
            ctx.fillStyle = e.phase === 2 ? '#581c87' : '#3b0764';
            ctx.beginPath();
            ctx.moveTo(e.x + 18, e.y + 8);
            ctx.lineTo(e.x + 36, e.y + 54);
            ctx.lineTo(e.x + 18, e.y + 48 + Math.sin(runtimeState.frameCount * 0.15) * 4);
            ctx.lineTo(e.x, e.y + 54);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(e.x + 12, e.y + 6, 12, 12);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(e.x + 14, e.y + 10, 3, 2);
            ctx.fillRect(e.x + 19, e.y + 10, 3, 2);

            ctx.fillStyle = '#e2e8f0';
            ctx.beginPath();
            ctx.arc(e.x + (e.facing === 1 ? 28 : 8), e.y + 10, 14, Math.PI, Math.PI * 1.85);
            ctx.fill();
        } else if (e.type === 'boss_dracula') {
            if (e.phase === 1) {
                ctx.fillStyle = '#7f1d1d';
                ctx.fillRect(e.x + 2, e.y + 10, 28, 46);
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(e.x + 8, e.y + 12, 16, 44);
                ctx.fillStyle = '#fed7aa';
                ctx.fillRect(e.x + 10, e.y + 2, 12, 10);
                ctx.fillStyle = '#e2e8f0';
                ctx.fillRect(e.x + 9, e.y, 14, 4);
            } else {
                ctx.fillStyle = '#450a0a';
                ctx.fillRect(e.x - 4, e.y + 4, 40, 50);
                ctx.fillStyle = '#ef4444';
                ctx.fillRect(e.x + 8, e.y + 10, 5, 4);
                ctx.fillRect(e.x + 19, e.y + 10, 5, 4);
                ctx.fillStyle = '#dc2626';
                ctx.beginPath();
                ctx.moveTo(e.x, e.y + 14); ctx.lineTo(e.x - 22, e.y - 6); ctx.lineTo(e.x, e.y + 34);
                ctx.moveTo(e.x + 32, e.y + 14); ctx.lineTo(e.x + 54, e.y - 6); ctx.lineTo(e.x + 32, e.y + 34);
                ctx.fill();
            }
        }

        ctx.restore();
    }
}

function drawPlayer(ctx) {
    for (const img of player.afterimages) {
        ctx.fillStyle = img.color;
        ctx.fillRect(img.x + 2, img.y + 4, 10, img.crouching ? 16 : 26);
    }

    if (player.invulnTimer > 0 && Math.floor(player.invulnTimer / 3) % 2 === 0) {
        return;
    }

    const px = Math.round(player.x);
    const py = Math.round(player.y);
    const h = player.h;

    if (player.guardianActive) {
        const cx = px + player.w / 2;
        const cy = py + h / 2;
        if (player.equippedGuardian === 'bat_familiar') {
            const bx = cx - player.facing * 14;
            const by = py - 10 + Math.sin(runtimeState.frameCount * 0.25) * 3;
            ctx.fillStyle = '#7e22ce';
            ctx.fillRect(bx - 4, by - 3, 8, 6);
            ctx.fillStyle = '#f43f5e';
            ctx.fillRect(bx - 2, by - 1, 4, 2);
        } else if (player.equippedGuardian === 'bone_shield') {
            for (let i = 0; i < 3; i++) {
                const ang = runtimeState.frameCount * 0.13 + (i * Math.PI * 2 / 3);
                const fx = cx + Math.cos(ang) * 26;
                const fy = cy + Math.sin(ang) * 26;
                ctx.fillStyle = '#38bdf8';
                ctx.beginPath();
                ctx.arc(fx, fy, 5, 0, Math.PI * 2);
                ctx.fill();
            }
        } else if (player.equippedGuardian === 'devil_wings') {
            ctx.fillStyle = 'rgba(168, 85, 247, 0.75)';
            ctx.beginPath();
            ctx.moveTo(cx, cy - 4);
            ctx.lineTo(cx - 22, cy - 16 + Math.sin(runtimeState.frameCount * 0.3) * 4);
            ctx.lineTo(cx - 12, cy + 8);
            ctx.moveTo(cx, cy - 4);
            ctx.lineTo(cx + 22, cy - 16 + Math.sin(runtimeState.frameCount * 0.3) * 4);
            ctx.lineTo(cx + 12, cy + 8);
            ctx.fill();
        }
    }

    if (player.slideTimer > 0) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(px, py + 14, 22, 10);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(px + (player.facing === 1 ? 14 : -4), py + 20, 12, 6);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(px + (player.facing === 1 ? 2 : 14), py + 10, 8, 6);
        return;
    }

    ctx.fillStyle = '#0f172a';
    const legOffset = player.onGround && Math.abs(player.vx) > 0.1 ? (player.animFrame % 2 === 0 ? -2 : 2) : 0;
    ctx.fillRect(px + 3, py + h - 11, 3, 11 + legOffset * 0.4);
    ctx.fillRect(px + 8, py + h - 11, 3, 11 - legOffset * 0.4);

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(px + 2, py + 9, 10, h - 16);
    const coatFlap = player.facing === 1 ? -2 : 2;
    ctx.fillRect(px + 2 + coatFlap, py + h - 12, 10, 5);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(px + 5, py + 9, 4, 8);

    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(px + 4, py + 2, 6, 7);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(px + 3, py, 8, 4);
    ctx.fillRect(px + (player.facing === 1 ? 2 : 8), py + 2, 4, 5);

    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(px + (player.facing === 1 ? 8 : 5), py + 4, 1.5, 2);

    if (player.attackTimer > 0) {
        const wpn = getEquippedWeapon();
        const progress = 1 - (player.attackTimer / wpn.speed);
        const sx = player.facing === 1 ? px + player.w : px - wpn.rangeX;
        const sy = py + (player.crouching ? 6 : 8);

        ctx.fillStyle = wpn.color;
        ctx.fillRect(sx, sy + 4, wpn.rangeX, 3);

        ctx.strokeStyle = wpn.trail;
        ctx.lineWidth = 3;
        ctx.beginPath();
        if (player.facing === 1) {
            ctx.arc(px + 10, sy + 6, wpn.rangeX * 0.9, -0.7 + progress * 0.5, 0.5 + progress * 0.4);
        } else {
            ctx.arc(px + 4, sy + 6, wpn.rangeX * 0.9, Math.PI - 0.5 - progress * 0.4, Math.PI + 0.7 - progress * 0.5);
        }
        ctx.stroke();
    }
}

function drawProjectiles(ctx) {
    for (const bolt of runtimeState.lightningBolts) {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(bolt.x, 0);
        ctx.lineTo(bolt.x - 6, 120);
        ctx.lineTo(bolt.x + 6, 200);
        ctx.lineTo(bolt.x, 288);
        ctx.stroke();
    }

    for (const p of runtimeState.projectiles) {
        ctx.save();
        if (p.type === 'vacuum_wave') {
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(p.x + 9, p.y + 3, 9, -Math.PI * 0.4, Math.PI * 0.4);
            ctx.stroke();
            ctx.restore();
            continue;
        }
        if (p.type === 'beam') {
            ctx.fillStyle = '#a855f7';
            ctx.fillRect(p.x, p.y, p.w, p.h);
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(p.x, p.y + 2, p.w, 2);
            ctx.restore();
            continue;
        }

        ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
        ctx.rotate(p.rot || 0);
        if (p.type === 'bone') {
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(-5, -2, 10, 4);
            ctx.fillRect(-6, -3, 3, 6);
            ctx.fillRect(3, -3, 3, 6);
        } else if (p.type === 'fireball') {
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.arc(0, 0, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(0, 0, 3, 0, Math.PI * 2);
            ctx.fill();
        } else if (p.type === 'axe') {
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(0, 0, 9, 0, Math.PI * 2);
            ctx.fill();
        } else if (p.type === 'homing_scythe') {
            ctx.fillStyle = '#c084fc';
            ctx.beginPath();
            ctx.arc(0, 0, 8, 0, Math.PI * 1.4);
            ctx.fill();
        } else if (p.type === 'sonic') {
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, 5, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
    }

    for (const ep of runtimeState.enemyProjectiles) {
        ctx.save();
        if (ep.type === 'laser') {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.75)';
            ctx.fillRect(ep.x, ep.y, ep.w, ep.h);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(ep.x + 6, ep.y, ep.w - 12, ep.h);
            ctx.restore();
            continue;
        }
        ctx.translate(ep.x + ep.w / 2, ep.y + ep.h / 2);
        ctx.rotate(ep.rot || 0);
        ctx.fillStyle = ep.type === 'bone' ? '#e2e8f0' : (ep.type === 'shockwave' ? '#f59e0b' : '#f43f5e');
        ctx.fillRect(-ep.w / 2, -ep.h / 2, ep.w, ep.h);
        ctx.restore();
    }
}

function drawParticlesAndTexts(ctx) {
    for (const p of runtimeState.particles) {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
    }

    ctx.textAlign = 'center';
    for (const t of runtimeState.floatingTexts) {
        ctx.font = `bold ${Math.round(11 * t.scale)}px monospace`;
        ctx.fillStyle = '#000000';
        ctx.fillText(t.text, t.x + 1, t.y + 1);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
    }
    ctx.textAlign = 'left';
}

function drawHUD(ctx, currentRoom) {
    ctx.fillStyle = 'rgba(10, 15, 30, 0.84)';
    ctx.fillRect(8, 8, 174, 42);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    ctx.strokeRect(8, 8, 174, 42);

    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(11, 11, 26, 26);
    ctx.strokeStyle = '#94a3b8';
    ctx.strokeRect(11, 11, 26, 26);
    ctx.fillStyle = '#fed7aa';
    ctx.fillRect(18, 19, 12, 13);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(16, 14, 16, 7);
    ctx.fillRect(15, 18, 4, 10);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(25, 23, 2, 3);

    const hpRatio = Math.max(0, player.hp / player.maxHp);
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(42, 13, 86, 8);
    const hpGrad = ctx.createLinearGradient(42, 13, 128, 13);
    hpGrad.addColorStop(0, '#dc2626');
    hpGrad.addColorStop(1, '#f87171');
    ctx.fillStyle = hpGrad;
    ctx.fillRect(42, 13, Math.round(86 * hpRatio), 8);
    ctx.strokeStyle = '#fca5a5';
    ctx.strokeRect(42, 13, 86, 8);

    ctx.font = 'bold 9px monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`HP ${player.hp}/${player.maxHp}`, 131, 20);

    const mpRatio = Math.max(0, player.mp / player.maxMp);
    ctx.fillStyle = '#172554';
    ctx.fillRect(42, 24, 86, 7);
    const mpGrad = ctx.createLinearGradient(42, 24, 128, 24);
    mpGrad.addColorStop(0, '#2563eb');
    mpGrad.addColorStop(1, '#60a5fa');
    ctx.fillStyle = mpGrad;
    ctx.fillRect(42, 24, Math.round(86 * mpRatio), 7);
    ctx.strokeStyle = '#93c5fd';
    ctx.strokeRect(42, 24, 86, 7);

    ctx.fillStyle = '#bfdbfe';
    ctx.fillText(`MP ${Math.floor(player.mp)}`, 131, 31);

    ctx.fillStyle = '#fde047';
    ctx.font = '9px sans-serif';
    ctx.fillText(`LV.${player.level}  ${currentRoom.name}`, 12, 46);

    const boss = runtimeState.activeEnemies.find(e => e.isBoss && e.hp > 0);
    if (boss) {
        const bw = 290;
        const bx = (NATIVE_W - bw) / 2;
        const by = NATIVE_H - 22;
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        ctx.fillRect(bx - 4, by - 13, bw + 8, 26);
        ctx.font = 'bold 9px sans-serif';
        ctx.fillStyle = '#fca5a5';
        ctx.fillText(boss.name, bx, by - 3);

        ctx.fillStyle = '#450a0a';
        ctx.fillRect(bx, by, bw, 8);
        ctx.fillStyle = '#e11d48';
        ctx.fillRect(bx, by, Math.round(bw * (boss.hp / boss.maxHp)), 8);
        ctx.strokeStyle = '#fda4af';
        ctx.strokeRect(bx, by, bw, 8);
    }

    drawMinimap(ctx, NATIVE_W - 76, 8, currentRoom);
}

function drawMinimap(ctx, mx, my, currentRoom) {
    const cellW = 13;
    const cellH = 8;
    ctx.fillStyle = 'rgba(10, 15, 30, 0.85)';
    ctx.fillRect(mx - 4, my - 4, 72, 48);
    ctx.strokeStyle = '#64748b';
    ctx.strokeRect(mx - 4, my - 4, 72, 48);

    for (const r of ROOMS) {
        if (!r.explored) continue;
        const rx = mx + r.gx * cellW;
        const ry = my + r.gy * cellH;
        ctx.fillStyle = r.isSaveRoom ? '#dc2626' : (r.isBossRoom ? '#7e22ce' : '#1d4ed8');
        ctx.fillRect(rx, ry, cellW - 1, cellH - 1);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(rx, ry, cellW - 1, cellH - 1);
    }

    const curX = mx + currentRoom.gx * cellW + cellW / 2 - 2;
    const curY = my + currentRoom.gy * cellH + cellH / 2 - 2;
    if (Math.floor(runtimeState.frameCount / 12) % 2 === 0) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(curX, curY, 4, 4);
    }
}

function drawSoulAcquiredBanner(ctx) {
    const by = 68;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(60, by, NATIVE_W - 120, 38);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(60, by, NATIVE_W - 120, 38);

    ctx.textAlign = 'center';
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = '#fde047';
    ctx.fillText('★ SOUL ACQUIRED! ★', NATIVE_W / 2, by + 15);
    ctx.font = 'bold 11px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(runtimeState.soulBannerName, NATIVE_W / 2, by + 30);
    ctx.textAlign = 'left';
}

function drawGameSavedBanner(ctx) {
    const by = runtimeState.soulBannerTimer > 0 ? 114 : 74;
    ctx.fillStyle = 'rgba(12, 22, 48, 0.94)';
    ctx.fillRect(54, by, NATIVE_W - 108, 44);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(54, by, NATIVE_W - 108, 44);
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(57, by + 3, NATIVE_W - 114, 38);

    ctx.textAlign = 'center';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('◆ GAME SAVED! 进度已保存 ◆', NATIVE_W / 2, by + 18);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(runtimeState.saveBannerInfo, NATIVE_W / 2, by + 34);
    ctx.textAlign = 'left';
}

function drawSoulEquipMenu(ctx) {
    ctx.fillStyle = 'rgba(9, 13, 28, 0.95)';
    ctx.fillRect(14, 14, NATIVE_W - 28, NATIVE_H - 28);
    ctx.strokeStyle = '#a5b4fc';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, NATIVE_W - 28, NATIVE_H - 28);

    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('TACTICAL SOUL & EQUIPMENT  (装备与魂魄)', 24, 34);

    const statX = 24;
    ctx.fillStyle = 'rgba(30, 41, 59, 0.75)';
    ctx.fillRect(statX, 46, 134, 198);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(statX, 46, 134, 198);

    ctx.font = '10px monospace';
    const stats = [
        ['LEVEL', `${player.level}`, '#fde047'],
        ['EXP', `${player.exp}/${player.nextExp}`, '#cbd5e1'],
        ['HP', `${player.hp}/${player.maxHp}`, '#f87171'],
        ['MP', `${Math.floor(player.mp)}/${player.maxMp}`, '#60a5fa'],
        ['ATK', `${getPlayerAttack()}`, '#fbbf24'],
        ['DEF', `${getPlayerDefense()}`, '#34d399'],
        ['STR', `${player.str}`, '#e2e8f0'],
        ['CON', `${player.con}`, '#e2e8f0'],
        ['INT', `${player.int}`, '#e2e8f0'],
        ['GOLD', `${player.gold} G`, '#fde047'],
        ['SOULS', `${player.ownedSouls.length}/13`, '#c084fc']
    ];
    stats.forEach((st, idx) => {
        const sy = 62 + idx * 16;
        ctx.fillStyle = '#94a3b8';
        ctx.fillText(st[0], statX + 8, sy);
        ctx.fillStyle = st[2];
        ctx.fillText(st[1], statX + 56, sy);
    });

    const slotX = 166;
    const wpn = getEquippedWeapon();
    const bSoul = SOULS_DB[player.equippedBullet] || { name: '无', desc: '' };
    const gSoul = SOULS_DB[player.equippedGuardian] || { name: '无', desc: '' };
    const eSoul = SOULS_DB[player.equippedEnchant] || { name: '无', desc: '' };

    const rows = [
        { label: `WEAPON (${player.ownedWeapons.length}/8)`, val: wpn.name, desc: wpn.desc, color: '#38bdf8' },
        { label: 'BULLET 红魂 [U / ↑+J]', val: bSoul.name, desc: bSoul.desc, color: '#ef4444' },
        { label: 'GUARDIAN 蓝魂 [长按 I]', val: gSoul.name, desc: gSoul.desc, color: '#3b82f6' },
        { label: 'ENCHANT 黄魂 [常驻被动]', val: eSoul.name, desc: eSoul.desc, color: '#eab308' }
    ];

    rows.forEach((r, idx) => {
        const ry = 46 + idx * 48;
        const selected = runtimeState.menuRow === idx;

        ctx.fillStyle = selected ? 'rgba(79, 70, 229, 0.48)' : 'rgba(30, 41, 59, 0.65)';
        ctx.fillRect(slotX, ry, 288, 40);
        ctx.strokeStyle = selected ? '#fde047' : '#475569';
        ctx.lineWidth = selected ? 1.5 : 1;
        ctx.strokeRect(slotX, ry, 288, 40);

        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(slotX + 12, ry + 20, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = 'bold 10px sans-serif';
        ctx.fillStyle = r.color;
        ctx.fillText(r.label, slotX + 24, ry + 15);

        ctx.font = 'bold 11px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(selected ? `◀ ${r.val} ▶` : r.val, slotX + 24, ry + 31);
    });

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(24, NATIVE_H - 66, NATIVE_W - 48, 42);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(24, NATIVE_H - 66, NATIVE_W - 48, 42);

    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText(rows[runtimeState.menuRow].desc, 30, NATIVE_H - 49);

    const saveInfo = getSaveData();
    const saveText = saveInfo ? `存档: ${saveInfo.roomName}(LV.${saveInfo.player.level}) [Del清空重开]` : '暂无本地存档';
    ctx.font = '9px sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`[↑↓]槽位 [←→]切换 [Enter]返回  |  ${saveText}`, 30, NATIVE_H - 32);
}

function drawFullMap(ctx, currentRoom) {
    ctx.fillStyle = 'rgba(9, 13, 28, 0.95)';
    ctx.fillRect(20, 20, NATIVE_W - 40, NATIVE_H - 40);
    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, NATIVE_W - 40, NATIVE_H - 40);

    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('CASTLE MAP  (恶魔城全区域地图)', 36, 44);

    const exploredCount = ROOMS.filter(r => r.explored).length;
    const rate = getMapCoveragePercent();
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`MAP COVERAGE: ${rate}% (${exploredCount}/${ROOMS.length})`, 265, 44);

    const baseX = 48;
    const baseY = 64;
    const cw = 76;
    const ch = 36;

    for (const r of ROOMS) {
        if (!r.explored) continue;
        const rx = baseX + r.gx * cw;
        const ry = baseY + r.gy * ch;

        ctx.fillStyle = r.isSaveRoom ? '#dc2626' : (r.isBossRoom ? '#7e22ce' : '#1d4ed8');
        ctx.fillRect(rx, ry, cw - 2, ch - 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(rx, ry, cw - 2, ch - 2);

        ctx.font = '9px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(r.name, rx + 4, ry + 14);

        if (r.id === currentRoom.id) {
            ctx.fillStyle = '#fde047';
            ctx.fillText('● 当前位置', rx + 4, ry + 28);
        }
    }

    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText('图例：■ 蓝色: 普通区域   ■ 红色: 祈祷存档室   ■ 紫色: Boss大厅   [M / Esc] 关闭', 36, NATIVE_H - 32);
}

function drawGameOverScreen(ctx) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.86)';
    ctx.fillRect(0, 0, NATIVE_W, NATIVE_H);

    ctx.textAlign = 'center';
    ctx.font = 'bold 30px serif';
    ctx.fillStyle = '#dc2626';
    ctx.fillText('GAME OVER', NATIVE_W / 2, 114);

    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('月影吞噬了你的灵魂……', NATIVE_W / 2, 144);

    const saveData = getSaveData();
    if (saveData) {
        ctx.font = '10px sans-serif';
        ctx.fillStyle = '#93c5fd';
        ctx.fillText(`最近存档点: ${saveData.roomName}  (LV.${saveData.player.level} • 探索度 ${saveData.coverage}%)`, NATIVE_W / 2, 168);

        ctx.font = 'bold 12px monospace';
        const sel0 = runtimeState.gameOverSelection === 0;
        ctx.fillStyle = sel0 ? '#fde047' : '#94a3b8';
        ctx.fillText(sel0 ? '▶ LOAD SAVE (从最近存档点复活) ◀' : 'LOAD SAVE (从最近存档点复活)', NATIVE_W / 2, 200);

        const sel1 = runtimeState.gameOverSelection === 1;
        ctx.fillStyle = sel1 ? '#fde047' : '#94a3b8';
        ctx.fillText(sel1 ? '▶ NEW GAME (重新开始新游戏) ◀' : 'NEW GAME (重新开始新游戏)', NATIVE_W / 2, 224);
    } else if (Math.floor(runtimeState.frameCount / 25) % 2 === 0) {
        ctx.font = 'bold 12px monospace';
        ctx.fillStyle = '#fde047';
        ctx.fillText('PRESS [ENTER / SPACE] TO TRY AGAIN', NATIVE_W / 2, 208);
    }
    ctx.textAlign = 'left';
}

function drawVictoryScreen(ctx) {
    ctx.fillStyle = 'rgba(12, 10, 29, 0.92)';
    ctx.fillRect(0, 0, NATIVE_W, NATIVE_H);

    ctx.textAlign = 'center';
    ctx.font = 'bold 26px serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('CONGRATULATIONS!', NATIVE_W / 2, 95);

    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('你击败了混沌伯爵，彻底净化了恶魔城月影！', NATIVE_W / 2, 130);

    const exploredCount = ROOMS.filter(r => r.explored).length;
    const rate = getMapCoveragePercent();
    ctx.font = '11px monospace';
    ctx.fillStyle = '#93c5fd';
    ctx.fillText(`LEVEL: ${player.level}  •  MAP: ${rate}%  •  WEAPONS: ${player.ownedWeapons.length}/8  •  SOULS: ${player.ownedSouls.length}/13`, NATIVE_W / 2, 168);

    if (Math.floor(runtimeState.frameCount / 25) % 2 === 0) {
        ctx.font = 'bold 12px monospace';
        ctx.fillStyle = '#4ade80';
        ctx.fillText('PRESS [ENTER / SPACE] TO PLAY AGAIN', NATIVE_W / 2, 224);
    }
    ctx.textAlign = 'left';
}
