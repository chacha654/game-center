import { STATE } from './constants.js';
import { runtimeState } from './state.js';

const keys = {};
const justPressed = {};

export function initInput(audio) {
    window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
            e.preventDefault();
        }
        if (!keys[e.code]) {
            justPressed[e.code] = true;
        }
        keys[e.code] = true;
        audio.init();
    });

    window.addEventListener('keyup', (e) => {
        keys[e.code] = false;
    });

    document.querySelectorAll('.v-btn').forEach(btn => {
        const code = btn.getAttribute('data-key');
        if (!code) return;
        const press = (e) => {
            e.preventDefault();
            audio.init();
            if (!keys[code]) justPressed[code] = true;
            keys[code] = true;
            btn.classList.add('pressed');
        };
        const release = (e) => {
            e.preventDefault();
            keys[code] = false;
            btn.classList.remove('pressed');
        };
        btn.addEventListener('touchstart', press, { passive: false });
        btn.addEventListener('touchend', release, { passive: false });
        btn.addEventListener('mousedown', press);
        btn.addEventListener('mouseup', release);
        btn.addEventListener('mouseleave', release);
    });

    document.getElementById('btn-audio').addEventListener('click', () => audio.toggle());
    document.getElementById('btn-menu').addEventListener('click', () => {
        if (runtimeState.gameState === STATE.PLAYING) {
            runtimeState.gameState = STATE.MENU;
            audio.sfxMenuSelect();
        } else if (runtimeState.gameState === STATE.MENU) {
            runtimeState.gameState = STATE.PLAYING;
            audio.sfxMenuSelect();
        }
    });
    document.getElementById('btn-map').addEventListener('click', () => {
        if (runtimeState.gameState === STATE.PLAYING) {
            runtimeState.gameState = STATE.MAP;
            audio.sfxMenuSelect();
        } else if (runtimeState.gameState === STATE.MAP) {
            runtimeState.gameState = STATE.PLAYING;
            audio.sfxMenuSelect();
        }
    });
    document.getElementById('btn-pad').addEventListener('click', () => {
        document.getElementById('touch-controls').classList.toggle('force-show');
    });
}

export function clearJustPressed() {
    for (const k in justPressed) {
        justPressed[k] = false;
    }
}

export function isKeyDown(codes) {
    return codes.some(c => keys[c]);
}

export function isKeyJustPressed(codes) {
    return codes.some(c => justPressed[c]);
}
