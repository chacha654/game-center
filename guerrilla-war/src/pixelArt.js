import { DIR_VECTORS } from './constants.js';

// 8-BIT 像素精灵绘图引擎
export const PixelArt = {
    drawSoldier(ctx, x, y, dir, frame, isPlayer, weaponCode = 'N', invuln = false) {
        if (invuln && Math.floor(Date.now() / 60) % 2 === 0) return;
        const px = Math.round(x);
        const py = Math.round(y);

        ctx.save();
        ctx.translate(px, py);

        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(-6, 5, 12, 4);

        const legOffset = Math.sin(frame * 0.35) * 2.5;
        ctx.fillStyle = isPlayer ? '#1f3a60' : '#2d3b1e';
        ctx.fillRect(-4, 2 + legOffset, 3, 5);
        ctx.fillRect(1, 2 - legOffset, 3, 5);

        ctx.fillStyle = '#111';
        ctx.fillRect(-4, 6 + legOffset, 3, 2);
        ctx.fillRect(1, 6 - legOffset, 3, 2);

        ctx.fillStyle = isPlayer ? '#3b7dd8' : (weaponCode === 'GRENADIER' ? '#c83228' : '#4a7a34');
        ctx.fillRect(-5, -4, 10, 7);

        ctx.fillStyle = isPlayer ? '#e5b84b' : '#26381b';
        ctx.fillRect(-5, -1, 10, 2);

        ctx.fillStyle = '#f2b880';
        ctx.fillRect(-4, -10, 8, 6);

        if (isPlayer) {
            ctx.fillStyle = '#3b2210';
            ctx.fillRect(-4, -11, 8, 3);
            ctx.fillStyle = '#e62219';
            ctx.fillRect(-4, -9, 8, 2);
            const bandWave = Math.sin(frame * 0.4) * 1.5;
            ctx.fillRect(-7, -9 + bandWave, 3, 2);
        } else {
            ctx.fillStyle = weaponCode === 'GRENADIER' ? '#8f1d14' : '#355924';
            ctx.fillRect(-5, -11, 10, 4);
        }

        const dv = DIR_VECTORS[dir];
        if (dv.y >= -0.3) {
            ctx.fillStyle = '#111';
            const ex = Math.round(dv.x * 2);
            ctx.fillRect(ex - 2, -7, 1, 2);
            ctx.fillRect(ex + 1, -7, 1, 2);
        }

        const gx = Math.round(dv.x * 8);
        const gy = Math.round(dv.y * 8) - 1;
        ctx.beginPath();
        ctx.moveTo(0, -1);
        ctx.lineTo(gx, gy);
        ctx.lineWidth = weaponCode === 'L' ? 3 : 2;
        ctx.strokeStyle = weaponCode === 'F' ? '#d9531e' : (weaponCode === 'L' ? '#5c6b3c' : '#1e1e1e');
        ctx.stroke();

        ctx.restore();
    },

    drawTank(ctx, x, y, dir, turretDir, hp, maxHp, isOccupied, frame) {
        const px = Math.round(x);
        const py = Math.round(y);
        ctx.save();
        ctx.translate(px, py);

        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(-15, -13, 30, 28);

        const angle = (dir * 45) * Math.PI / 180;
        ctx.save();
        ctx.rotate(angle);

        ctx.fillStyle = '#222426';
        ctx.fillRect(-14, -15, 6, 30);
        ctx.fillRect(8, -15, 6, 30);

        ctx.fillStyle = '#555a60';
        const trackShift = Math.floor(frame) % 4;
        for (let ty = -14 + trackShift; ty < 14; ty += 4) {
            ctx.fillRect(-14, ty, 6, 1);
            ctx.fillRect(8, ty, 6, 1);
        }

        ctx.fillStyle = isOccupied ? '#386b32' : '#586356';
        ctx.fillRect(-9, -13, 18, 26);
        ctx.strokeStyle = '#1b2e19';
        ctx.lineWidth = 1;
        ctx.strokeRect(-9, -13, 18, 26);

        ctx.fillStyle = isOccupied ? '#569c4e' : '#738071';
        ctx.fillRect(-7, -11, 14, 6);
        ctx.fillStyle = '#1c241b';
        ctx.fillRect(-5, 6, 10, 4);

        ctx.restore();

        const tAngle = (turretDir * 45) * Math.PI / 180;
        ctx.save();
        ctx.rotate(tAngle);
        ctx.fillStyle = '#1e241d';
        ctx.fillRect(-2, -22, 4, 15);
        ctx.fillStyle = '#4e594d';
        ctx.fillRect(-3, -23, 6, 3);
        ctx.fillStyle = isOccupied ? '#498741' : '#687566';
        ctx.fillRect(-7, -7, 14, 14);
        ctx.strokeStyle = '#141f13';
        ctx.strokeRect(-7, -7, 14, 14);
        ctx.fillStyle = isOccupied ? '#e5b84b' : '#3a4239';
        ctx.fillRect(-3, -3, 6, 6);
        ctx.restore();

        if (!isOccupied && Math.floor(Date.now() / 300) % 2 === 0) {
            ctx.fillStyle = '#ffdd44';
            ctx.font = '6px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('TANK', 0, -18);
        }

        ctx.restore();
    },

    drawHostage(ctx, x, y, rescued, frame) {
        const px = Math.round(x);
        const py = Math.round(y);
        ctx.save();
        ctx.translate(px, py);

        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(-5, 5, 10, 3);

        if (!rescued) {
            const struggle = Math.sin(frame * 0.25) * 1;
            ctx.fillStyle = '#e8e8e8';
            ctx.fillRect(-4 + struggle, -3, 8, 8);
            ctx.fillStyle = '#c48b3f';
            ctx.fillRect(-5 + struggle, 0, 10, 2);
            ctx.fillStyle = '#f2b880';
            ctx.fillRect(-3 + struggle, -8, 6, 5);
            if (Math.floor(Date.now() / 250) % 2 === 0) {
                ctx.fillStyle = '#ff4444';
                ctx.fillRect(-1, -15, 2, 4);
                ctx.fillRect(-1, -10, 2, 1);
            }
        } else {
            const run = Math.sin(frame * 0.45) * 2;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-4, -3, 8, 7);
            ctx.fillStyle = '#f2b880';
            ctx.fillRect(-6, -8 + run * 0.5, 2, 6);
            ctx.fillRect(4, -8 - run * 0.5, 2, 6);
            ctx.fillRect(-3, -8, 6, 5);
            ctx.fillStyle = '#335588';
            ctx.fillRect(-3, 4 + run, 2, 4);
            ctx.fillRect(1, 4 - run, 2, 4);
        }

        ctx.restore();
    },

    drawPowerup(ctx, x, y, type) {
        const px = Math.round(x);
        const py = Math.round(y + Math.sin(Date.now() / 160) * 2);
        ctx.save();
        ctx.translate(px, py);

        const flash = Math.floor(Date.now() / 120) % 2 === 0;
        ctx.fillStyle = flash ? '#e5b84b' : '#b81d13';
        ctx.fillRect(-8, -8, 16, 16);
        ctx.fillStyle = '#18181c';
        ctx.fillRect(-6, -6, 12, 12);

        const colors = {
            S: '#ff5555',
            M: '#55aaff',
            F: '#ff9922',
            L: '#ffdd44',
            G: '#55dd55',
            '1UP': '#ff66ff'
        };
        ctx.fillStyle = colors[type] || '#fff';
        ctx.font = type === '1UP' ? '5px "Press Start 2P", monospace' : '8px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(type, 0, 1);

        ctx.restore();
    },

    drawBunker(ctx, x, y, hp, maxHp) {
        const px = Math.round(x);
        const py = Math.round(y);
        ctx.save();
        ctx.translate(px, py);

        ctx.fillStyle = '#8c734b';
        ctx.fillRect(-16, -12, 32, 26);
        ctx.strokeStyle = '#3d301c';
        ctx.strokeRect(-16, -12, 32, 26);

        ctx.fillStyle = '#6b7075';
        ctx.fillRect(-12, -10, 24, 20);
        ctx.fillStyle = '#474b4f';
        ctx.fillRect(-10, -8, 20, 16);

        ctx.fillStyle = '#111';
        ctx.fillRect(-8, 2, 16, 4);
        ctx.fillStyle = '#222';
        ctx.fillRect(-2, 4, 4, 8);

        if (hp < maxHp) {
            ctx.fillStyle = '#000';
            ctx.fillRect(-12, -16, 24, 3);
            ctx.fillStyle = '#e62219';
            ctx.fillRect(-12, -16, 24 * Math.max(0, hp / maxHp), 3);
        }
        ctx.restore();
    },

    drawBoss(ctx, x, y, hp, maxHp, frame) {
        const px = Math.round(x);
        const py = Math.round(y);
        ctx.save();
        ctx.translate(px, py);

        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(-62, -32, 124, 72);

        ctx.fillStyle = '#1c1d1f';
        ctx.fillRect(-60, -34, 16, 68);
        ctx.fillRect(44, -34, 16, 68);
        ctx.fillStyle = '#555';
        const tOff = Math.floor(frame) % 6;
        for (let i = -32 + tOff; i < 32; i += 6) {
            ctx.fillRect(-60, i, 16, 2);
            ctx.fillRect(44, i, 16, 2);
        }

        ctx.fillStyle = '#7d1b15';
        ctx.fillRect(-44, -30, 88, 60);
        ctx.strokeStyle = '#290705';
        ctx.lineWidth = 2;
        ctx.strokeRect(-44, -30, 88, 60);

        ctx.fillStyle = '#a82820';
        ctx.fillRect(-38, -24, 76, 48);
        ctx.fillStyle = '#e5b84b';
        ctx.fillRect(-40, -6, 80, 4);

        ctx.fillStyle = '#36393d';
        ctx.fillRect(-32, 8, 14, 14);
        ctx.fillRect(18, 8, 14, 14);
        ctx.fillStyle = '#111';
        ctx.fillRect(-27, 20, 4, 12);
        ctx.fillRect(23, 20, 4, 12);

        const hitFlash = Math.floor(frame) % 10 < 5;
        ctx.fillStyle = hitFlash ? '#ff5533' : '#b8251c';
        ctx.fillRect(-14, -14, 28, 28);
        ctx.strokeStyle = '#ffdd44';
        ctx.strokeRect(-14, -14, 28, 28);

        ctx.fillStyle = '#1e1e22';
        ctx.fillRect(-5, 10, 10, 28);
        ctx.fillStyle = '#555';
        ctx.fillRect(-7, 34, 14, 5);

        ctx.restore();
    }
};
