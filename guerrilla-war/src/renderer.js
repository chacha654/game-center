import { LOGIC_W, LOGIC_H, HUD_H, LEVEL_LENGTH, WEAPONS } from './constants.js';
import { PixelArt } from './pixelArt.js';

export class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.resize();
    }

    resize() {
        const maxH = window.innerHeight - 135;
        const maxW = window.innerWidth - 36;
        const scale = Math.max(1, Math.min(maxW / LOGIC_W, maxH / LOGIC_H));
        this.canvas.width = LOGIC_W;
        this.canvas.height = LOGIC_H;
        this.canvas.style.width = `${Math.floor(LOGIC_W * scale)}px`;
        this.canvas.style.height = `${Math.floor(LOGIC_H * scale)}px`;
        this.ctx.imageSmoothingEnabled = false;
    }

    draw(game) {
        const ctx = this.ctx;
        ctx.save();

        if (game.screenShake > 0) {
            const sx = (Math.random() - 0.5) * game.screenShake;
            const sy = (Math.random() - 0.5) * game.screenShake;
            ctx.translate(Math.round(sx), Math.round(sy));
        }

        if (game.state === 'TITLE') {
            this.drawTitleScreen(game);
            ctx.restore();
            return;
        }

        this.drawTerrain(game);

        // 障碍物
        for (const ob of game.obstacles) {
            const sy = game.worldToScreenY(ob.y + ob.h);
            if (sy > LOGIC_H + 30 || sy + ob.h < HUD_H - 30) continue;

            if (ob.type === 'WATER') {
                ctx.fillStyle = '#1e5aa8';
                ctx.fillRect(ob.x, sy, ob.w, ob.h);
                ctx.fillStyle = '#5ca4ff';
                const wave = Math.floor(Date.now() / 220) % 8;
                for (let wx = ob.x + wave; wx < ob.x + ob.w - 6; wx += 12) {
                    ctx.fillRect(wx, sy + 7, 6, 2);
                    ctx.fillRect(wx + 3, sy + 18, 6, 2);
                }
            } else if (ob.type === 'CRATE') {
                ctx.fillStyle = '#a86b2d';
                ctx.fillRect(ob.x, sy, ob.w, ob.h);
                ctx.strokeStyle = '#4a2c0f';
                ctx.lineWidth = 2;
                ctx.strokeRect(ob.x + 1, sy + 1, ob.w - 2, ob.h - 2);
                ctx.beginPath();
                ctx.moveTo(ob.x, sy);
                ctx.lineTo(ob.x + ob.w, sy + ob.h);
                ctx.stroke();
            } else if (ob.type === 'SANDBAG') {
                ctx.fillStyle = '#c2a878';
                ctx.fillRect(ob.x, sy, ob.w, ob.h);
                ctx.strokeStyle = '#5c4b2e';
                ctx.strokeRect(ob.x, sy, ob.w, ob.h);
                ctx.beginPath();
                ctx.moveTo(ob.x + ob.w / 2, sy);
                ctx.lineTo(ob.x + ob.w / 2, sy + ob.h);
                ctx.stroke();
            } else if (ob.type === 'WALL') {
                ctx.fillStyle = '#8c3b2b';
                ctx.fillRect(ob.x, sy, ob.w, ob.h);
                ctx.fillStyle = '#c45b45';
                ctx.fillRect(ob.x + 2, sy + 2, ob.w - 4, 4);
            }
        }

        // 人质
        for (const h of game.hostages) {
            if (!h.alive) continue;
            const sy = game.worldToScreenY(h.y);
            if (sy < HUD_H - 20 || sy > LOGIC_H + 20) continue;
            PixelArt.drawHostage(ctx, h.x, sy, h.rescued, h.animFrame);
        }

        // 道具
        for (const pw of game.powerups) {
            const sy = game.worldToScreenY(pw.y);
            if (sy < HUD_H - 20 || sy > LOGIC_H + 20) continue;
            PixelArt.drawPowerup(ctx, pw.x, sy, pw.type);
        }

        // 碉堡
        for (const bk of game.bunkers) {
            const sy = game.worldToScreenY(bk.y);
            if (sy < HUD_H - 30 || sy > LOGIC_H + 30) continue;
            PixelArt.drawBunker(ctx, bk.x, sy, bk.hp, bk.maxHp);
        }

        // 空闲坦克
        for (const t of game.tanks) {
            if (t.hp <= 0 || t.occupied) continue;
            const sy = game.worldToScreenY(t.y);
            if (sy < HUD_H - 30 || sy > LOGIC_H + 30) continue;
            PixelArt.drawTank(ctx, t.x, sy, t.dir, t.turretDir, t.hp, t.maxHp, false, t.animFrame);
        }

        // 敌兵
        for (const e of game.enemies) {
            const sy = game.worldToScreenY(e.y);
            if (sy < HUD_H - 20 || sy > LOGIC_H + 20) continue;
            PixelArt.drawSoldier(ctx, e.x, sy, e.dir, e.animFrame, false, e.type);
        }

        // BOSS
        if (game.boss && game.boss.hp > 0) {
            const sy = game.worldToScreenY(game.boss.y);
            PixelArt.drawBoss(ctx, game.boss.x, sy, game.boss.hp, game.boss.maxHp, game.boss.animFrame);
        }

        // 玩家
        const p = game.player;
        const pScreenY = game.worldToScreenY(p.y);
        if (p.inTank) {
            const t = p.inTank;
            PixelArt.drawTank(ctx, t.x, pScreenY, t.dir, t.turretDir, t.hp, t.maxHp, true, t.animFrame);
        } else {
            PixelArt.drawSoldier(ctx, p.x, pScreenY, p.dir, p.animFrame, true, p.weapon, p.invulnTimer > 0);
        }

        // 子弹
        for (const b of game.bullets) {
            const sy = game.worldToScreenY(b.y);
            if (b.type === 'F') {
                ctx.fillStyle = Math.random() > 0.5 ? '#ffaa22' : '#ff4411';
                ctx.beginPath();
                ctx.arc(b.x, sy, 4.5, 0, Math.PI * 2);
                ctx.fill();
            } else if (b.type === 'L' || b.type === 'TANK_SHELL') {
                ctx.fillStyle = '#ffdd44';
                ctx.fillRect(b.x - 3, sy - 3, 6, 6);
                ctx.fillStyle = '#ff4422';
                ctx.fillRect(b.x - 1.5, sy - 1.5, 3, 3);
            } else if (b.fromPlayer) {
                ctx.fillStyle = b.type === 'S' ? '#ff7777' : '#fff799';
                ctx.fillRect(b.x - 2, sy - 2, 4, 4);
            } else {
                ctx.fillStyle = Math.floor(game.frame / 3) % 2 === 0 ? '#ff3333' : '#ffffff';
                ctx.beginPath();
                ctx.arc(b.x, sy, 2.8, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // 手雷
        for (const g of game.grenades) {
            const curX = g.startX + (g.targetX - g.startX) * g.progress;
            const curY = g.startY + (g.targetY - g.startY) * g.progress;
            const arcHeight = Math.sin(g.progress * Math.PI) * 28;
            const sy = game.worldToScreenY(curY);

            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.fillRect(curX - 2, sy, 4, 2);

            ctx.fillStyle = '#222';
            ctx.fillRect(curX - 2.5, sy - arcHeight - 2.5, 5, 5);
            ctx.fillStyle = '#77dd55';
            ctx.fillRect(curX - 1.5, sy - arcHeight - 1.5, 3, 3);
        }

        // 爆炸与粒子
        for (const ex of game.explosions) {
            const sy = game.worldToScreenY(ex.y);
            const ratio = 1 - ex.timer / ex.maxTimer;
            const r = ex.radius * (0.4 + ratio * 0.7);
            ctx.fillStyle = ex.timer % 4 < 2 ? '#ffdd44' : '#ff4411';
            ctx.beginPath();
            ctx.arc(ex.x, sy, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(ex.x, sy, r * 0.45, 0, Math.PI * 2);
            ctx.fill();
        }

        for (const pt of game.particles) {
            const sy = game.worldToScreenY(pt.y);
            ctx.fillStyle = pt.color;
            ctx.fillRect(pt.x - 1, sy - 1, 2, 2);
        }

        // 飘字
        ctx.font = '6px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        for (const ft of game.floatingTexts) {
            const sy = game.worldToScreenY(ft.y);
            ctx.fillStyle = '#000';
            ctx.fillText(ft.text, ft.x + 1, sy + 1);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, sy);
        }

        this.drawHUD(game);

        if (game.state !== 'PLAYING') {
            this.drawOverlay(game);
        }

        ctx.restore();
    }

    drawTerrain(game) {
        const ctx = this.ctx;
        ctx.fillStyle = game.stage === 1 ? '#295423' : '#4a3c2c';
        ctx.fillRect(0, HUD_H, LOGIC_W, LOGIC_H - HUD_H);

        ctx.fillStyle = game.stage === 1 ? '#5e4b32' : '#362b1f';
        ctx.fillRect(LOGIC_W / 2 - 44, HUD_H, 88, LOGIC_H - HUD_H);

        const tileSize = 40;
        const startRow = Math.floor(game.cameraY / tileSize);
        const endRow = startRow + Math.ceil(LOGIC_H / tileSize) + 2;

        for (let r = startRow; r <= endRow; r++) {
            const sy = game.worldToScreenY(r * tileSize);
            ctx.fillStyle = game.stage === 1 ? '#1c3d18' : '#2e2419';
            const leftX = 18 + ((r * 37) % 70);
            const rightX = LOGIC_W - 28 - ((r * 53) % 70);
            ctx.fillRect(leftX, sy, 8, 4);
            ctx.fillRect(leftX + 2, sy - 2, 4, 2);
            ctx.fillRect(rightX, sy + 12, 8, 4);

            ctx.fillStyle = '#756044';
            ctx.fillRect(LOGIC_W / 2 - 46, sy + 6, 3, 3);
            ctx.fillRect(LOGIC_W / 2 + 43, sy + 20, 3, 3);
        }
    }

    drawHUD(game) {
        const ctx = this.ctx;
        ctx.fillStyle = '#09090b';
        ctx.fillRect(0, 0, LOGIC_W, HUD_H);
        ctx.fillStyle = '#7c1914';
        ctx.fillRect(0, HUD_H - 2, LOGIC_W, 2);

        ctx.font = '7px "Press Start 2P", monospace';
        ctx.textAlign = 'left';

        ctx.fillStyle = '#e62219';
        ctx.fillText('1UP', 8, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(String(game.score).padStart(6, '0'), 8, 24);

        ctx.fillStyle = '#e5b84b';
        ctx.fillText('HI-SCORE', 74, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(String(game.highScore).padStart(6, '0'), 74, 24);

        ctx.fillStyle = '#55aaff';
        ctx.fillText(`P:${game.lives}`, 154, 12);
        ctx.fillStyle = '#55dd55';
        ctx.fillText(`G:${String(game.player.grenades).padStart(2, '0')}`, 154, 24);

        const w = WEAPONS[game.player.weapon];
        ctx.fillStyle = w.color;
        ctx.fillText(`WPN:${w.code}`, 202, 12);
        ctx.fillStyle = '#ffdd44';
        ctx.fillText(`POW:${game.rescuedTotal}`, 202, 24);

        ctx.fillStyle = '#aaa';
        ctx.fillText(`STG-${game.stage}`, 266, 12);
        const progress = Math.min(1, game.cameraY / (LEVEL_LENGTH - LOGIC_H));
        ctx.fillStyle = '#222';
        ctx.fillRect(266, 17, 46, 6);
        ctx.fillStyle = '#38b838';
        ctx.fillRect(266, 17, 46 * progress, 6);

        if (game.boss && game.boss.hp > 0) {
            ctx.fillStyle = 'rgba(0,0,0,0.75)';
            ctx.fillRect(40, HUD_H + 6, LOGIC_W - 80, 12);
            ctx.fillStyle = '#e62219';
            const bw = (LOGIC_W - 84) * (game.boss.hp / game.boss.maxHp);
            ctx.fillRect(42, HUD_H + 8, bw, 8);
            ctx.fillStyle = '#fff';
            ctx.font = '6px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('FORTRESS BOSS', LOGIC_W / 2, HUD_H + 15);
        }

        if (game.player.inTank) {
            const t = game.player.inTank;
            ctx.fillStyle = 'rgba(0,0,0,0.75)';
            ctx.fillRect(8, LOGIC_H - 16, 110, 10);
            ctx.fillStyle = '#49b841';
            ctx.fillRect(10, LOGIC_H - 14, 106 * (t.hp / t.maxHp), 6);
            ctx.fillStyle = '#fff';
            ctx.font = '6px "Press Start 2P", monospace';
            ctx.textAlign = 'left';
            ctx.fillText('TANK ARMOR', 12, LOGIC_H - 8);
        }
    }

    drawTitleScreen(game) {
        const ctx = this.ctx;
        ctx.fillStyle = '#120c0c';
        ctx.fillRect(0, 0, LOGIC_W, LOGIC_H);

        ctx.fillStyle = '#1f361b';
        ctx.fillRect(0, 250, LOGIC_W, 170);
        ctx.fillStyle = '#142411';
        ctx.fillRect(0, 290, LOGIC_W, 130);

        ctx.fillStyle = '#e5b84b';
        ctx.font = '8px "Press Start 2P", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('1987 ARCADE / FC TRIBUTE', LOGIC_W / 2, 46);

        ctx.font = '24px "Press Start 2P", monospace';
        ctx.fillStyle = '#4a0d0a';
        ctx.fillText('GUERRILLA', LOGIC_W / 2 + 3, 101);
        ctx.fillText('WAR', LOGIC_W / 2 + 3, 133);

        ctx.fillStyle = '#e62219';
        ctx.fillText('GUERRILLA', LOGIC_W / 2, 98);
        ctx.fillStyle = '#f4d06f';
        ctx.fillText('WAR', LOGIC_W / 2, 130);

        ctx.fillStyle = '#ffffff';
        ctx.font = '11px "Press Start 2P", monospace';
        ctx.fillText('杀 戮 战 场', LOGIC_W / 2, 158);

        const t = Date.now() / 120;
        PixelArt.drawTank(ctx, 88, 225, 2, 2, 35, 35, true, t);
        PixelArt.drawSoldier(ctx, 160, 225, 4, t, true, 'M');
        PixelArt.drawHostage(ctx, 232, 225, true, t);

        if (Math.floor(Date.now() / 400) % 2 === 0) {
            ctx.fillStyle = '#ffdd44';
            ctx.font = '10px "Press Start 2P", monospace';
            ctx.fillText('PRESS ENTER / CLICK START', LOGIC_W / 2, 285);
        }

        ctx.fillStyle = '#b8e0b4';
        ctx.font = '6.5px "Press Start 2P", monospace';
        ctx.fillText('[S]散弹 [M]机枪 [F]火焰 [L]火箭', LOGIC_W / 2, 325);
        ctx.fillText('靠近坦克按[SPACE]驾驶碾压敌兵!', LOGIC_W / 2, 344);
        ctx.fillText('营救人质+1000分 误伤扣500分!', LOGIC_W / 2, 363);

        ctx.fillStyle = '#888';
        ctx.fillText(`TOP SCORE: ${String(game.highScore).padStart(6, '0')}`, LOGIC_W / 2, 396);
    }

    drawOverlay(game) {
        const ctx = this.ctx;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
        ctx.fillRect(20, 110, LOGIC_W - 40, 200);
        ctx.strokeStyle = '#e5b84b';
        ctx.lineWidth = 2;
        ctx.strokeRect(20, 110, LOGIC_W - 40, 200);

        ctx.textAlign = 'center';
        if (game.state === 'PAUSED') {
            ctx.fillStyle = '#ffdd44';
            ctx.font = '14px "Press Start 2P", monospace';
            ctx.fillText('PAUSED', LOGIC_W / 2, 195);
            ctx.fillStyle = '#fff';
            ctx.font = '8px "Press Start 2P", monospace';
            ctx.fillText('PRESS [P] TO RESUME', LOGIC_W / 2, 225);
        } else if (game.state === 'STAGE_CLEAR') {
            ctx.fillStyle = '#55ff55';
            ctx.font = '12px "Press Start 2P", monospace';
            ctx.fillText(`STAGE ${game.stage} CLEAR!`, LOGIC_W / 2, 150);

            ctx.fillStyle = '#fff';
            ctx.font = '8px "Press Start 2P", monospace';
            ctx.fillText(`ENEMIES KILLED: ${game.stageKills}`, LOGIC_W / 2, 185);
            ctx.fillText(`HOSTAGES SAVED: ${game.stageRescued}`, LOGIC_W / 2, 208);
            ctx.fillStyle = '#ffdd44';
            ctx.fillText(`RESCUE BONUS: +${game.stageRescued * 500}`, LOGIC_W / 2, 232);

            if (Math.floor(Date.now() / 350) % 2 === 0) {
                ctx.fillText('PRESS ENTER NEXT STAGE', LOGIC_W / 2, 275);
            }
        } else if (game.state === 'GAME_OVER') {
            ctx.fillStyle = '#e62219';
            ctx.font = '16px "Press Start 2P", monospace';
            ctx.fillText('GAME OVER', LOGIC_W / 2, 165);

            ctx.fillStyle = '#fff';
            ctx.font = '8px "Press Start 2P", monospace';
            ctx.fillText(`FINAL SCORE: ${game.score}`, LOGIC_W / 2, 202);
            ctx.fillText(`HOSTAGES SAVED: ${game.rescuedTotal}`, LOGIC_W / 2, 224);

            if (Math.floor(Date.now() / 350) % 2 === 0) {
                ctx.fillStyle = '#ffdd44';
                ctx.fillText('PRESS ENTER TO RETRY', LOGIC_W / 2, 270);
            }
        } else if (game.state === 'VICTORY') {
            ctx.fillStyle = '#ffdd44';
            ctx.font = '13px "Press Start 2P", monospace';
            ctx.fillText('MISSION COMPLETE!', LOGIC_W / 2, 150);

            ctx.fillStyle = '#55ff88';
            ctx.font = '8px "Press Start 2P", monospace';
            ctx.fillText('REVOLUTION VICTORIOUS!', LOGIC_W / 2, 178);

            ctx.fillStyle = '#fff';
            ctx.fillText(`TOTAL SCORE: ${game.score}`, LOGIC_W / 2, 208);
            ctx.fillText(`TOTAL RESCUED: ${game.rescuedTotal}`, LOGIC_W / 2, 230);

            if (Math.floor(Date.now() / 350) % 2 === 0) {
                ctx.fillStyle = '#ffdd44';
                ctx.fillText('PRESS ENTER PLAY AGAIN', LOGIC_W / 2, 275);
            }
        }
    }
}
