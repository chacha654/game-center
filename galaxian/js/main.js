import { buildSpriteCache } from './config.js';
import { GalaxianGame } from './game.js';

function initGame() {
    buildSpriteCache();

    const canvas = document.getElementById('gameCanvas');
    const game = new GalaxianGame(canvas);

    const btnSound = document.getElementById('btn-sound');
    btnSound.addEventListener('click', () => {
        game.sound.init();
        const muted = game.sound.toggleMute();
        btnSound.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON';
        btnSound.classList.toggle('active', !muted);
    });

    const btnCrt = document.getElementById('btn-crt');
    const crtOverlay = document.getElementById('crtOverlay');
    btnCrt.addEventListener('click', () => {
        const hidden = crtOverlay.classList.toggle('hidden');
        btnCrt.textContent = hidden ? 'CRT: OFF' : 'CRT: ON';
        btnCrt.classList.toggle('active', !hidden);
    });

    const btnMouse = document.getElementById('btn-mouse');
    btnMouse.addEventListener('click', () => {
        game.mouseEnabled = !game.mouseEnabled;
        btnMouse.textContent = game.mouseEnabled ? 'MOUSE: ON' : 'MOUSE: OFF';
        btnMouse.classList.toggle('active', game.mouseEnabled);
    });

    document.getElementById('btn-pause').addEventListener('click', () => game.togglePause());

    let lastTime = performance.now();
    function gameLoop(now) {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        game.update(dt);
        game.render();
        requestAnimationFrame(gameLoop);
    }
    requestAnimationFrame(gameLoop);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGame, { once: true });
} else {
    initGame();
}
