import { ContraGame } from "./ContraGame.js";

function bindGameEvents(game) {
    const stageBadge = document.getElementById('stage-name-badge');
    const btnPause = document.getElementById('btn-pause');
    const btnRestart = document.getElementById('btn-restart');
    const btnWeaponCycle = document.getElementById('btn-weapon-cycle');
    const btnSound = document.getElementById('btn-sound');
    const modal = document.getElementById('json-modal');
    const textarea = document.getElementById('json-textarea');
    const statusEl = document.getElementById('json-status');

    game.ui = {
        onStageNameChange(name) {
            if (stageBadge) stageBadge.textContent = name;
        },
        onPauseChange(paused) {
            if (!btnPause) return;
            btnPause.textContent = paused ? '继续 (P)' : '暂停 (P)';
            btnPause.classList.toggle('active-toggle', paused);
        }
    };

    bindTouchControls(game);

    if (stageBadge) {
        stageBadge.textContent = game.level.name || 'CUSTOM STAGE';
    }

    window.addEventListener('keydown', (e) => {
        game.audio.init();
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
            e.preventDefault();
        }

        const isTyping = document.activeElement && document.activeElement.tagName === 'TEXTAREA';

        if (e.code === 'KeyR' && !isTyping) {
            game.resetPlaySession();
            return;
        }
        if ((e.code === 'KeyP' || e.code === 'Escape') && !isTyping) {
            if (!modal || !modal.classList.contains('open')) {
                game.togglePause();
            }
            return;
        }

        if (!game.keys[e.code]) {
            if (e.code === 'KeyK' || e.code === 'KeyX' || e.code === 'Space') {
                if (game.gameOver || game.stageClear) {
                    game.resetPlaySession();
                } else {
                    game.player.jumpBufferTimer = 0.14;
                }
            }
        }
        game.keys[e.code] = true;
    });

    window.addEventListener('keyup', (e) => {
        game.keys[e.code] = false;
    });

    btnPause?.addEventListener('click', () => {
        game.audio.init();
        game.togglePause();
    });

    btnRestart?.addEventListener('click', () => {
        game.audio.init();
        game.resetPlaySession();
    });

    btnWeaponCycle?.addEventListener('click', () => {
        game.audio.init();
        game.cycleWeapon();
    });

    btnSound?.addEventListener('click', () => {
        game.audio.init();
        const enabled = game.toggleSound();
        btnSound.textContent = enabled ? '音效: 开' : '音效: 关';
        btnSound.classList.toggle('active-toggle', enabled);
    });

    document.getElementById('btn-load-json')?.addEventListener('click', () => {
        if (statusEl) statusEl.textContent = '';
        modal?.classList.add('open');
    });

    document.getElementById('btn-close-modal')?.addEventListener('click', () => {
        modal?.classList.remove('open');
    });

    document.getElementById('btn-restore-default')?.addEventListener('click', () => {
        game.restoreDefaultLevel();
        if (statusEl) statusEl.textContent = '已恢复默认750列关卡！';
        setTimeout(() => modal?.classList.remove('open'), 500);
    });

    document.getElementById('btn-apply-json')?.addEventListener('click', () => {
        try {
            const parsed = JSON.parse(textarea?.value || '');
            if (!parsed || !Array.isArray(parsed.grid) || !Array.isArray(parsed.spawns)) {
                throw new Error('Invalid');
            }
            game.setLevelData(parsed);
            if (statusEl) statusEl.textContent = '关卡加载成功！';
            setTimeout(() => modal?.classList.remove('open'), 500);
        } catch (err) {
            if (statusEl) statusEl.textContent = 'JSON 格式错误，请检查！';
        }
    });
}

window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas');
    const game = new ContraGame(canvas);
    bindGameEvents(game);

    let lastTime = performance.now();
    function loop(now) {
        const dt = Math.min(0.033, (now - lastTime) / 1000);
        lastTime = now;

        game.update(dt);
        game.renderer.render();

        requestAnimationFrame(loop);
    }

    requestAnimationFrame(loop);
});

function bindTouchControls(game) {
    const container = document.getElementById('touch-controls');
    if (!container) return;

    const buttons = Array.from(container.querySelectorAll('[data-key]'));
    const btnByKey = new Map(buttons.map(btn => [btn.dataset.key, btn]));
    const activeKeysFromTouch = new Set();

    function pressKey(code) {
        game.audio.init();
        const wasDown = !!game.keys[code];

        if (!wasDown && code === 'Space') {
            if (game.gameOver || game.stageClear) {
                game.resetPlaySession();
            } else {
                game.player.jumpBufferTimer = 0.14;
            }
        }

        game.keys[code] = true;
        activeKeysFromTouch.add(code);
        const el = btnByKey.get(code);
        if (el) el.classList.add('active');
    }

    function releaseKey(code) {
        game.keys[code] = false;
        activeKeysFromTouch.delete(code);
        const el = btnByKey.get(code);
        if (el) el.classList.remove('active');
    }

    function syncTouches(e) {
        if (e.cancelable) e.preventDefault();
        game.audio.init();

        const nextKeys = new Set();
        for (const touch of e.touches) {
            const target = document.elementFromPoint(touch.clientX, touch.clientY);
            const btn = target ? target.closest('[data-key]') : null;
            if (btn && btn.dataset.key) {
                nextKeys.add(btn.dataset.key);
            }
        }

        // 先释放不再被任何手指按住的虚拟键
        for (const code of Array.from(activeKeysFromTouch)) {
            if (!nextKeys.has(code)) {
                releaseKey(code);
            }
        }

        // 再按下当前触碰到的虚拟键
        for (const code of nextKeys) {
            pressKey(code);
        }
    }

    container.addEventListener('touchstart', syncTouches, { passive: false });
    container.addEventListener('touchmove', syncTouches, { passive: false });
    container.addEventListener('touchend', syncTouches, { passive: false });
    container.addEventListener('touchcancel', syncTouches, { passive: false });

    // 兼容部分桌面触屏或模拟器鼠标按住测试
    for (const btn of buttons) {
        const code = btn.dataset.key;
        btn.addEventListener('mousedown', (e) => {
            e.preventDefault();
            pressKey(code);
        });
    }
    window.addEventListener('mouseup', () => {
        for (const code of Array.from(activeKeysFromTouch)) {
            releaseKey(code);
        }
    });
}