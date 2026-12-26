import { STEP } from './core/constants.js';
import { runtimeState } from './core/state.js';
import { initInput } from './core/input.js';
import { audio } from './audio/chiptune.js';
import { getSaveData } from './systems/save.js';
import { update, loadRoom } from './systems/engine.js';
import { draw } from './ui/renderer.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

initInput(audio);

function gameLoop(timestamp) {
    if (!runtimeState.lastTime) runtimeState.lastTime = timestamp;
    const delta = Math.min(timestamp - runtimeState.lastTime, 100);
    runtimeState.lastTime = timestamp;
    runtimeState.accumulator += delta;

    while (runtimeState.accumulator >= STEP) {
        update();
        runtimeState.accumulator -= STEP;
    }

    draw(ctx);
    requestAnimationFrame(gameLoop);
}

window.addEventListener('DOMContentLoaded', () => {
    runtimeState.titleMenuSelection = getSaveData() ? 0 : 1;
    loadRoom(0, 64, 240);
    requestAnimationFrame(gameLoop);
});
