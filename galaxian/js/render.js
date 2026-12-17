import { CANVAS_W, CANVAS_H, SpriteCache } from './config.js';

class GalaxianRenderer {
        render() {
            const ctx = this.ctx;
            ctx.imageSmoothingEnabled = false;

            // 1. 纯黑宇宙深空背景
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

            // 2. 闪烁三层深空星点
            const nowSec = performance.now() / 1000;
            for (const s of this.stars) {
                const blink = Math.sin(nowSec * 6 + s.blinkOffset);
                if (blink > -0.55) {
                    ctx.fillStyle = s.color;
                    ctx.fillRect(Math.floor(s.x), Math.floor(s.y), s.size, s.size);
                }
            }

            // 3. 顶部经典街机 HUD 状态栏 (1UP / HIGH SCORE / 生命战机图标 / 关卡旗帜)
            this.renderHUD(ctx);

            // 4. 分状态画面绘制
            if (this.state === 'TITLE') {
                this.renderTitleScreen(ctx, nowSec);
                return;
            }

            // 5. 绘制编队与俯冲敌机
            for (const enemy of this.enemies) {
                if (!enemy.alive) continue;
                const spriteKey = `${enemy.type}_${this.formation.animFrame}`;
                const sprite = SpriteCache[spriteKey];
                if (!sprite) continue;

                ctx.save();
                ctx.translate(Math.round(enemy.x), Math.round(enemy.y));
                ctx.rotate(enemy.angle);
                ctx.drawImage(sprite, -sprite.width / 2, -sprite.height / 2);
                ctx.restore();
            }

            // 6. 绘制玩家战机 Galaxip (含单发装填状态视觉还原)
            if (this.player.alive) {
                const blinkHide = this.player.invulnTimer > 0 && Math.floor(nowSec * 16) % 2 === 0;
                if (!blinkHide) {
                    const shipSprite = SpriteCache.playerBody;
                    const px = Math.round(this.player.x - shipSprite.width / 2);
                    const py = Math.round(this.player.y - shipSprite.height / 2);
                    ctx.drawImage(shipSprite, px, py);

                    // 经典细节：只有当屏幕中没有玩家子弹时，机头顶部才显示装填好的红色导弹头！
                    if (this.playerBullet === null) {
                        const tipSprite = SpriteCache.playerTipLoaded;
                        ctx.drawImage(
                            tipSprite,
                            Math.round(this.player.x - tipSprite.width / 2),
                            py - tipSprite.height + 2
                        );
                    }
                }
            }

            // 7. 绘制玩家子弹与敌方激光弹
            if (this.playerBullet) {
                ctx.fillStyle = '#FFD700';
                ctx.fillRect(
                    Math.round(this.playerBullet.x - 2),
                    Math.round(this.playerBullet.y - 10),
                    4,
                    18
                );
                ctx.fillStyle = '#FF2442';
                ctx.fillRect(
                    Math.round(this.playerBullet.x - 2),
                    Math.round(this.playerBullet.y - 14),
                    4,
                    5
                );
            }

            for (const b of this.enemyBullets) {
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(Math.round(b.x - 2), Math.round(b.y - 7), 4, 14);
                ctx.fillStyle = '#00F0FF';
                ctx.fillRect(Math.round(b.x - 2), Math.round(b.y + 3), 4, 5);
            }

            // 8. 绘制像素爆炸粒子与得分浮动数字
            for (const p of this.particles) {
                ctx.fillStyle = p.color;
                ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
            }

            ctx.font = '14px "Press Start 2P", monospace';
            ctx.textAlign = 'center';
            for (const ft of this.floatingTexts) {
                ctx.fillStyle = ft.color;
                ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
            }

            // 9. 关卡开场提示 / 暂停 / GAME OVER 覆盖提示
            if (this.state === 'STAGE_INTRO') {
                ctx.fillStyle = '#00F0FF';
                ctx.font = '24px "Press Start 2P", monospace';
                ctx.textAlign = 'center';
                ctx.fillText(`PLAYER 1`, CANVAS_W / 2, CANVAS_H / 2 + 20);
                ctx.fillStyle = '#FFD700';
                ctx.fillText(`STAGE ${this.stage}`, CANVAS_W / 2, CANVAS_H / 2 + 64);
            } else if (this.state === 'PLAYER_DEAD' && this.lives > 0) {
                ctx.fillStyle = '#FF2442';
                ctx.font = '22px "Press Start 2P", monospace';
                ctx.textAlign = 'center';
                ctx.fillText('READY', CANVAS_W / 2, CANVAS_H / 2 + 40);
            } else if (this.state === 'GAME_OVER') {
                this.renderGameOverOverlay(ctx, nowSec);
            }

            if (this.paused) {
                ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
                ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
                ctx.fillStyle = '#FFD700';
                ctx.font = '32px "Press Start 2P", monospace';
                ctx.textAlign = 'center';
                ctx.fillText('PAUSED', CANVAS_W / 2, CANVAS_H / 2);
            }
        }

        // 渲染顶部经典街机信息栏
        renderHUD(ctx) {
            ctx.font = '18px "Press Start 2P", monospace';

            // 1UP 分数 (左上)
            ctx.textAlign = 'left';
            ctx.fillStyle = '#FF2442';
            ctx.fillText('1UP', 48, 32);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(String(this.score).padStart(6, '0'), 48, 58);

            // HIGH SCORE 最高分 (中上)
            ctx.textAlign = 'center';
            ctx.fillStyle = '#FF2442';
            ctx.fillText('HIGH SCORE', CANVAS_W / 2, 32);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillText(String(this.highScore).padStart(6, '0'), CANVAS_W / 2, 58);

            // 右上角：剩余战机生命图标 + 关卡旗帜指示器
            if (this.state !== 'TITLE') {
                // 绘制剩余备用战机图标
                const miniShip = SpriteCache.playerBody;
                const displayLives = Math.max(0, this.lives - 1);
                for (let i = 0; i < displayLives; i++) {
                    ctx.drawImage(
                        miniShip,
                        CANVAS_W - 290 - i * 34,
                        22,
                        26,
                        26
                    );
                }

                // 绘制关卡旗帜 (10关为1面大红旗，1关为1面小旗)
                const largeFlags = Math.floor(this.stage / 10);
                const smallFlags = this.stage % 10;
                let flagX = CANVAS_W - 56;
                for (let i = 0; i < largeFlags; i++) {
                    const lf = SpriteCache.flagLarge;
                    ctx.drawImage(lf, flagX - lf.width, 24);
                    flagX -= (lf.width + 8);
                }
                for (let i = 0; i < smallFlags; i++) {
                    const sf = SpriteCache.flagSmall;
                    ctx.drawImage(sf, flagX - sf.width, 27);
                    flagX -= (sf.width + 6);
                }
            }
        }

        // 渲染经典街机开场界面 (Logo + 敌机分值表 + 操作提示)
        renderTitleScreen(ctx, nowSec) {
            ctx.textAlign = 'center';

            // 主标题 GALAXIAN
            ctx.fillStyle = '#FF2442';
            ctx.font = '56px "Press Start 2P", monospace';
            ctx.fillText('GALAXIAN', CANVAS_W / 2, 175);

            ctx.fillStyle = '#00F0FF';
            ctx.font = '16px "Press Start 2P", monospace';
            ctx.fillText('WE ARE THE GALAXIANS', CANVAS_W / 2, 225);
            ctx.fillStyle = '#FFD700';
            ctx.fillText('MISSION: DESTROY ALIENS', CANVAS_W / 2, 255);

            // 经典分值对照表 (SCORE ADVANCE TABLE)
            const tableTop = 315;
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '16px "Press Start 2P", monospace';
            ctx.fillText('--- SCORE ADVANCE TABLE ---', CANVAS_W / 2, tableTop);

            ctx.fillStyle = '#8FA3D9';
            ctx.font = '13px "Press Start 2P", monospace';
            ctx.fillText('CONVOY       CHARGING', CANVAS_W / 2 + 85, tableTop + 38);

            const animIdx = Math.floor(nowSec * 3) % 2;
            const castRows = [
                { sprite: SpriteCache[`flagship_${animIdx}`], label: 'FLAGSHIP', convoy: '60 PTS', dive: '150-800 PTS', color: '#FFD700' },
                { sprite: SpriteCache[`red_${animIdx}`],      label: 'ESCORT  ', convoy: '40 PTS', dive: '80 PTS',      color: '#FF2442' },
                { sprite: SpriteCache[`purple_${animIdx}`],   label: 'RAIDER  ', convoy: '30 PTS', dive: '60 PTS',      color: '#D946EF' },
                { sprite: SpriteCache[`blue_${animIdx}`],     label: 'DRONE   ', convoy: '30 PTS', dive: '60 PTS',      color: '#00F0FF' }
            ];

            castRows.forEach((row, idx) => {
                const y = tableTop + 82 + idx * 54;
                ctx.drawImage(row.sprite, CANVAS_W / 2 - 260, y - 22);
                ctx.textAlign = 'left';
                ctx.fillStyle = row.color;
                ctx.font = '15px "Press Start 2P", monospace';
                ctx.fillText(row.label, CANVAS_W / 2 - 190, y);

                ctx.fillStyle = '#FFFFFF';
                ctx.fillText(row.convoy, CANVAS_W / 2 - 20, y);
                ctx.fillStyle = '#FFD700';
                ctx.fillText(row.dive, CANVAS_W / 2 + 125, y);
            });

            // 奖命说明与单发机制提示
            ctx.textAlign = 'center';
            ctx.fillStyle = '#39FF14';
            ctx.font = '13px "Press Start 2P", monospace';
            ctx.fillText('BONUS GALAXIP AT 10,000 PTS', CANVAS_W / 2, 625);

            // 闪烁开始提示
            if (Math.floor(nowSec * 2.5) % 2 === 0) {
                ctx.fillStyle = '#FFFFFF';
                ctx.font = '20px "Press Start 2P", monospace';
                const startPrompt = this.isTouchDevice ? 'TAP SCREEN TO START' : 'PRESS SPACE OR CLICK TO START';
                ctx.fillText(startPrompt, CANVAS_W / 2, 695);
            }

            ctx.fillStyle = '#8FA3D9';
            ctx.font = '12px "Press Start 2P", monospace';
            ctx.fillText('1 PLAYER  //  SINGLE-SHOT LASER SYSTEM', CANVAS_W / 2, 745);
        }

        // 渲染游戏结束界面
        renderGameOverOverlay(ctx, nowSec) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
            ctx.fillRect(0, 80, CANVAS_W, CANVAS_H - 80);

            ctx.textAlign = 'center';
            ctx.fillStyle = '#FF2442';
            ctx.font = '44px "Press Start 2P", monospace';
            ctx.fillText('GAME OVER', CANVAS_W / 2, 310);

            ctx.fillStyle = '#FFFFFF';
            ctx.font = '20px "Press Start 2P", monospace';
            ctx.fillText(`FINAL SCORE: ${this.score}`, CANVAS_W / 2, 390);

            ctx.fillStyle = '#00F0FF';
            ctx.fillText(`STAGE REACHED: ${this.stage}`, CANVAS_W / 2, 440);

            if (this.score > 0 && this.score >= this.highScore) {
                ctx.fillStyle = '#FFD700';
                ctx.font = '18px "Press Start 2P", monospace';
                ctx.fillText('NEW HIGH SCORE RECORD!', CANVAS_W / 2, 495);
            }

            if (Math.floor(nowSec * 2.5) % 2 === 0) {
                ctx.fillStyle = '#39FF14';
                ctx.font = '18px "Press Start 2P", monospace';
                const replayPrompt = this.isTouchDevice ? 'TAP SCREEN TO PLAY AGAIN' : 'PRESS SPACE OR CLICK TO PLAY AGAIN';
                ctx.fillText(replayPrompt, CANVAS_W / 2, 585);
            }
        }

}

export function installRenderMethods(GameClass) {
    for (const name of Object.getOwnPropertyNames(GalaxianRenderer.prototype)) {
        if (name !== 'constructor') {
            Object.defineProperty(GameClass.prototype, name, Object.getOwnPropertyDescriptor(GalaxianRenderer.prototype, name));
        }
    }
}
