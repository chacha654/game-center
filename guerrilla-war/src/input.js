import { LOGIC_W, LOGIC_H } from './constants.js';

export function bindInputs(game, renderer, audio) {
    const handleActionState = () => {
        if (game.state === 'TITLE') {
            game.startGame();
            return true;
        }
        if (game.state === 'GAME_OVER' || game.state === 'VICTORY') {
            game.restartGame();
            return true;
        }
        if (game.state === 'STAGE_CLEAR') {
            game.nextStage();
            return true;
        }
        return false;
    };

    window.addEventListener('keydown', (e) => {
        game.keys[e.code] = true;

        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
            e.preventDefault();
        }

        if (e.code === 'Enter') {
            handleActionState();
        }

        if (e.code === 'KeyP') {
            game.togglePause();
        }

        if ((e.code === 'Space' || e.code === 'KeyU') && game.state === 'PLAYING') {
            game.toggleTank();
        }
    });

    window.addEventListener('keyup', (e) => {
        game.keys[e.code] = false;
    });

    const canvas = renderer.canvas;
    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        game.mouse.x = (e.clientX - rect.left) * (LOGIC_W / rect.width);
        game.mouse.y = (e.clientY - rect.top) * (LOGIC_H / rect.height);
    });

    canvas.addEventListener('mousedown', (e) => {
        audio.init();
        if (handleActionState()) return;
        if (e.button === 0) game.mouse.down = true;
        if (e.button === 2 && game.state === 'PLAYING') game.throwGrenade();
    });

    window.addEventListener('mouseup', () => {
        game.mouse.down = false;
    });

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // 顶部控制按钮
    const btnCrt = document.getElementById('btnCrt');
    const crtContainer = document.getElementById('crtContainer');
    btnCrt?.addEventListener('click', () => {
        crtContainer.classList.toggle('crt-scanlines');
        const on = crtContainer.classList.contains('crt-scanlines');
        btnCrt.textContent = on ? 'CRT:ON' : 'CRT:OFF';
        btnCrt.classList.toggle('active', on);
    });

    const btnSound = document.getElementById('btnSound');
    btnSound?.addEventListener('click', () => {
        const on = audio.toggle();
        btnSound.textContent = on ? 'BGM:ON' : 'BGM:OFF';
        btnSound.classList.toggle('active', on);
    });

    const btnAimMode = document.getElementById('btnAimMode');
    btnAimMode?.addEventListener('click', () => {
        game.aimMode = game.aimMode === 'MOVE' ? 'MOUSE' : 'MOVE';
        btnAimMode.textContent = `AIM:${game.aimMode}`;
        btnAimMode.classList.toggle('active', game.aimMode === 'MOUSE');
    });

    // 移动端虚拟手柄
    document.querySelectorAll('[data-key]').forEach((btn) => {
        const code = btn.getAttribute('data-key');
        const press = (ev) => {
            ev.preventDefault();
            audio.init();
            if (handleActionState()) return;
            game.keys[code] = true;
            btn.classList.add('pressed');
            if (code === 'Space' && game.state === 'PLAYING') game.toggleTank();
        };
        const release = (ev) => {
            ev.preventDefault();
            game.keys[code] = false;
            btn.classList.remove('pressed');
        };
        btn.addEventListener('touchstart', press, { passive: false });
        btn.addEventListener('touchend', release, { passive: false });
        btn.addEventListener('mousedown', press);
        btn.addEventListener('mouseup', release);
        btn.addEventListener('mouseleave', release);
    });
}
