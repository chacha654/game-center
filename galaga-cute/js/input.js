/**
 * ============================================================================
 * GALAGA - 输入控制模块 (键盘、虚拟街机按键、画布直触滑动与顶栏按钮)
 * ============================================================================
 */

export function setupInput({
    canvas,
    W,
    keys,
    touchState,
    audio,
    game
}) {
    function fireOrStart() {
        if (game.isTitleOrGameOver()) {
            game.startNewGame();
            return;
        }
        if (!game.isPaused()) {
            game.firePlayerWeapon();
        }
    }

    // 键盘事件
    window.addEventListener('keydown', (e) => {
        if (['ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) {
            e.preventDefault();
        }

        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
            keys.left = true;
        }
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
            keys.right = true;
        }
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'z' || e.key === 'Z') {
            if (game.isTitleOrGameOver()) {
                game.startNewGame();
                return;
            }
            if (!keys.fire && !game.isPaused()) {
                game.firePlayerWeapon();
            }
            keys.fire = true;
        }
        if (e.key === 'p' || e.key === 'P') {
            game.togglePause();
        }
        if (e.key === '[') {
            game.jumpToStage?.(Math.max(1, (game.getStage?.() || 1) - 1));
        }
        if (e.key === ']') {
            game.jumpToStage?.((game.getStage?.() || 1) + 1);
        }
    });

    window.addEventListener('keyup', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'z' || e.key === 'Z') keys.fire = false;
    });

    // 虚拟按键绑定
    function bindArcadeButton(el, onDown, onUp) {
        if (!el) return;
        const startHandler = (e) => {
            e.preventDefault();
            el.classList.add('pressed');
            onDown();
        };
        const endHandler = (e) => {
            e.preventDefault();
            el.classList.remove('pressed');
            if (onUp) onUp();
        };
        el.addEventListener('touchstart', startHandler, { passive: false });
        el.addEventListener('touchend', endHandler, { passive: false });
        el.addEventListener('touchcancel', endHandler, { passive: false });
        el.addEventListener('mousedown', startHandler);
        el.addEventListener('mouseup', endHandler);
        el.addEventListener('mouseleave', endHandler);
    }

    bindArcadeButton(
        document.getElementById('btn-left'),
        () => { keys.left = true; },
        () => { keys.left = false; }
    );

    bindArcadeButton(
        document.getElementById('btn-right'),
        () => { keys.right = true; },
        () => { keys.right = false; }
    );

    bindArcadeButton(
        document.getElementById('btn-fire'),
        fireOrStart,
        null
    );

    // 画布直触滑动移动 + 自动连射
    function clientToCanvasX(clientX) {
        const rect = canvas.getBoundingClientRect();
        return ((clientX - rect.left) / rect.width) * W;
    }

    canvas.addEventListener('pointerdown', (e) => {
        if (game.isTitleOrGameOver()) {
            game.startNewGame();
            return;
        }
        if (!touchState.enabled || game.isPaused()) return;

        e.preventDefault();
        canvas.setPointerCapture(e.pointerId);
        touchState.active = true;
        touchState.pointerId = e.pointerId;
        touchState.lastCanvasX = clientToCanvasX(e.clientX);
        touchState.fireCooldown = 0;
    });

    canvas.addEventListener('pointermove', (e) => {
        if (!touchState.enabled || !touchState.active || e.pointerId !== touchState.pointerId) return;
        if (game.isPaused()) return;

        e.preventDefault();
        const currentX = clientToCanvasX(e.clientX);
        const deltaX = currentX - touchState.lastCanvasX;
        touchState.lastCanvasX = currentX;

        game.movePlayerByDelta(deltaX * 1.15);
    });

    function releaseCanvasTouch(e) {
        if (e.pointerId === touchState.pointerId) {
            touchState.active = false;
            touchState.pointerId = null;
        }
    }
    canvas.addEventListener('pointerup', releaseCanvasTouch);
    canvas.addEventListener('pointercancel', releaseCanvasTouch);

    // 顶部控制栏按钮
    const btnTouchMode = document.getElementById('btn-touch-mode');
    if (btnTouchMode) {
        btnTouchMode.addEventListener('click', () => {
            touchState.enabled = !touchState.enabled;
            touchState.active = false;
            btnTouchMode.textContent = touchState.enabled ? 'TOUCH:ON' : 'PAD:ON';
            btnTouchMode.classList.toggle('active', touchState.enabled);
        });
    }

    const btnSound = document.getElementById('btn-sound');
    if (btnSound) {
        btnSound.addEventListener('click', () => {
            const isOn = audio.toggleMute();
            btnSound.textContent = isOn ? 'SFX:ON' : 'SFX:OFF';
            btnSound.classList.toggle('active', isOn);
        });
    }

    const btnPause = document.getElementById('btn-pause');
    if (btnPause) {
        btnPause.addEventListener('click', () => {
            game.togglePause();
        });
    }

    // ==================== 手柄轮询 (Gamepad API) ====================
    const padState = {
        prevFire: false,
        prevStart: false,
        fireCooldown: 0
    };

    function pollGamepad() {
        if (!navigator.getGamepads) return;
        const gamepads = navigator.getGamepads();
        let pad = null;
        for (let i = 0; i < gamepads.length; i++) {
            if (gamepads[i] && gamepads[i].connected) {
                pad = gamepads[i];
                break;
            }
        }

        if (!pad) {
            keys.padLeft = false;
            keys.padRight = false;
            padState.prevFire = false;
            padState.prevStart = false;
            return;
        }

        // Start 键 (9)：标题/结束界面开始新游戏；对局中暂停 / 继续
        const startPressed = Boolean(pad.buttons[9]?.pressed);
        if (startPressed && !padState.prevStart) {
            if (game.isTitleOrGameOver()) {
                game.startNewGame();
            } else {
                game.togglePause();
            }
        }
        padState.prevStart = startPressed;

        // 左摇杆 X 轴 + 十字键左右 (14, 15)
        const axisX = pad.axes[0] || 0;
        const deadzone = 0.25;
        keys.padLeft = axisX < -deadzone || Boolean(pad.buttons[14]?.pressed);
        keys.padRight = axisX > deadzone || Boolean(pad.buttons[15]?.pressed);

        // 射击键：A(0) / B(1) / X(2) / Y(3) / R1(5) / R2(7)
        const firePressed = Boolean(
            pad.buttons[0]?.pressed ||
            pad.buttons[1]?.pressed ||
            pad.buttons[2]?.pressed ||
            pad.buttons[3]?.pressed ||
            pad.buttons[5]?.pressed ||
            pad.buttons[7]?.pressed
        );

        if (firePressed) {
            if (!padState.prevFire) {
                fireOrStart();
                padState.fireCooldown = 7;
            } else if (!game.isTitleOrGameOver() && !game.isPaused()) {
                if (padState.fireCooldown > 0) {
                    padState.fireCooldown--;
                } else {
                    game.firePlayerWeapon();
                    padState.fireCooldown = 7;
                }
            }
        } else {
            padState.fireCooldown = 0;
        }
        padState.prevFire = firePressed;
    }

    return { pollGamepad };
}