/**
 * ============================================================================
 * GALAGA - 萌系结算面板与朋友圈战报海报生成模块 (ES Module)
 * ============================================================================
 */
import { drawCuteCharacter, drawStarShape } from './renderer.js';

export class ShareResultModal {
    constructor(onRestart, onBackToTitle) {
        this.onRestart = onRestart;
        this.onBackToTitle = onBackToTitle;
        this.posterDataUrl = '';
        this.modal = document.getElementById('galaga-result-modal');
        this.imgEl = document.getElementById('galaga-poster-img');
        this.bindEvents();
    }

    bindEvents() {
        document.getElementById('btn-galaga-restart')?.addEventListener('click', () => {
            this.hide();
            if (typeof this.onRestart === 'function') this.onRestart();
        });

        document.getElementById('btn-galaga-save')?.addEventListener('click', () => {
            this.saveOrSharePoster();
        });

        document.getElementById('btn-galaga-close')?.addEventListener('click', () => {
            this.hide();
            if (typeof this.onBackToTitle === 'function') this.onBackToTitle();
        });
    }

    /**
     * 战机全部阵亡时调用（仅展示结算面板，不提前截战场图）
     */
    show({ score, highScore, stage, kills, isNewRecord }) {
        this.lastResult = { score, highScore, stage, kills, isNewRecord };

        document.getElementById('res-final-score').textContent = score.toLocaleString();
        document.getElementById('res-high-score').textContent = highScore.toLocaleString();
        document.getElementById('res-stage').textContent = `STAGE ${stage}`;
        document.getElementById('res-kills').textContent = `${kills} 只`;

        const badgeEl = document.getElementById('res-record-badge');
        if (badgeEl) {
            badgeEl.style.display = isNewRecord ? 'inline-block' : 'none';
        }

        this.modal?.classList.remove('hidden');
    }

    /**
     * 绘制与结算面板一致的高清战绩卡片 (540 x 620，纯原生 Canvas 2D，无游戏画面套图)
     */
    buildPanelSnapshot({ score, highScore, stage, kills, isNewRecord }) {
        const poster = document.createElement('canvas');
        const ctx = poster.getContext('2d');
        const W = 540;
        const H = 620;
        poster.width = W;
        poster.height = H;

        // 1. 结算面板深蓝星空渐变背景
        const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
        bgGrad.addColorStop(0, '#070B34');
        bgGrad.addColorStop(0.55, '#12175E');
        bgGrad.addColorStop(1, '#1E2470');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        // 装饰星星
        const decoStars = [
            { x: 48, y: 52, r: 8, c: '#FFD12E' },
            { x: 492, y: 58, r: 9, c: '#FF6B8B' },
            { x: 46, y: 310, r: 7, c: '#54B4F8' },
            { x: 494, y: 320, r: 8, c: '#26DE81' },
            { x: 64, y: 565, r: 7, c: '#C084FC' },
            { x: 476, y: 565, r: 8, c: '#FFD12E' }
        ];
        decoStars.forEach(s => drawStarShape(ctx, s.x, s.y, s.r, s.r * 0.44, s.c));

        // 2. 双层圆角霓虹面板边框
        ctx.strokeStyle = '#54B4F8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(18, 18, W - 36, H - 36, 20);
        ctx.stroke();

        ctx.strokeStyle = '#FF6B8B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(26, 26, W - 52, H - 52, 15);
        ctx.stroke();

        // 3. 顶部标题与角色徽章
        drawCuteCharacter(ctx, 'player', 88, 86, 1.35, -0.18, 0);
        drawCuteCharacter(ctx, 'bossGreen', W - 88, 86, 1.35, 0.18, 0);

        ctx.textAlign = 'center';
        ctx.font = 'bold 34px "Press Start 2P", monospace, sans-serif';
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.strokeText('GALAGA', W / 2, 82);
        ctx.fillStyle = '#2563EB';
        ctx.fillText('GALAGA', W / 2, 82);

        ctx.font = 'bold 19px sans-serif';
        ctx.fillStyle = '#FFD12E';
        ctx.fillText('★ 萌系大蜜蜂 · 作战结算 ★', W / 2, 118);

        // 4. 最终得分主卡片
        const scoreBoxX = 44;
        const scoreBoxY = 148;
        const scoreBoxW = W - 88;
        const scoreBoxH = 152;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.strokeStyle = 'rgba(156, 235, 255, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(scoreBoxX, scoreBoxY, scoreBoxW, scoreBoxH, 16);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#9CEBFF';
        ctx.font = 'bold 18px sans-serif';
        ctx.fillText('FINAL SCORE / 最终得分', W / 2, scoreBoxY + 42);

        ctx.font = 'bold 48px "Press Start 2P", monospace, sans-serif';
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#1E293B';
        ctx.strokeText(score.toLocaleString(), W / 2, scoreBoxY + 108);
        ctx.fillStyle = '#FFD12E';
        ctx.fillText(score.toLocaleString(), W / 2, scoreBoxY + 108);

        if (isNewRecord) {
            ctx.save();
            ctx.translate(W - 108, scoreBoxY + 18);
            ctx.rotate(0.12);
            ctx.fillStyle = '#FF4D79';
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.roundRect(-62, -15, 124, 30, 8);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#FFE66D';
            ctx.font = 'bold 14px sans-serif';
            ctx.fillText('NEW RECORD!', 0, 5);
            ctx.restore();
        }

        // 5. 三项核心战绩行（到达关卡 / 击毁敌虫 / 历史最高）
        const rows = [
            { label: '到达关卡', val: `STAGE ${stage}`, icon: 'butterfly' },
            { label: '击毁敌虫', val: `${kills} 只`, icon: 'bee' },
            { label: '历史最高', val: highScore.toLocaleString(), icon: 'bossBlue' }
        ];

        const rowX = 44;
        const rowW = W - 88;
        const rowH = 62;
        const rowGap = 14;
        const rowStartY = 322;

        rows.forEach((row, idx) => {
            const ry = rowStartY + idx * (rowH + rowGap);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.strokeStyle = 'rgba(156, 235, 255, 0.35)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(rowX, ry, rowW, rowH, 12);
            ctx.fill();
            ctx.stroke();

            drawCuteCharacter(ctx, row.icon, rowX + 34, ry + rowH / 2, 0.85, 0, 0);

            ctx.textAlign = 'left';
            ctx.fillStyle = '#CBD5E1';
            ctx.font = 'bold 18px sans-serif';
            ctx.fillText(row.label, rowX + 66, ry + 38);

            ctx.textAlign = 'right';
            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 22px monospace, sans-serif';
            ctx.fillText(row.val, rowX + rowW - 22, ry + 39);
        });

        // 6. 底部标语栏
        ctx.fillStyle = 'rgba(255, 107, 139, 0.22)';
        ctx.beginPath();
        ctx.roundRect(44, 546, W - 88, 44, 12);
        ctx.fill();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFE66D';
        ctx.font = 'bold 17px sans-serif';
        ctx.fillText('🐝 萌系大蜜蜂出击！快来挑战我的最高分 🚀', W / 2, 574);

        return poster.toDataURL('image/png');
    }

    async saveOrSharePoster() {
        if (!this.lastResult) return;

        // 按下保存/截图按钮时才生成结算面板截图
        const dataUrl = this.buildPanelSnapshot(this.lastResult);

        try {
            const res = await fetch(dataUrl);
            const blob = await res.blob();
            const file = new File([blob], `GALAGA_结算_${Date.now()}.png`, { type: 'image/png' });

            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                await navigator.share({
                    title: 'GALAGA 萌系大蜜蜂战绩',
                    text: '我在《萌系大蜜蜂》打出了新战绩，快来挑战！',
                    files: [file]
                });
                return;
            }
        } catch (err) {
            // 取消分享或不支持时降级为下载
        }

        const a = document.createElement('a');
        a.download = `GALAGA_结算_${Date.now()}.png`;
        a.href = dataUrl;
        a.click();
    }

    isVisible() {
        return Boolean(this.modal && !this.modal.classList.contains('hidden'));
    }
    hide() {
        this.modal?.classList.add('hidden');
    }
}