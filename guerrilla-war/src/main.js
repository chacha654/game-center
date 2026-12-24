import { RetroAudio } from './audio.js';
import { GuerrillaGame } from './game.js';
import { Renderer } from './renderer.js';
import { bindInputs } from './input.js';

let game = null;

const audio = new RetroAudio(() => game && game.state === 'PLAYING');
game = new GuerrillaGame(audio);

const canvas = document.getElementById('gameCanvas');
const renderer = new Renderer(canvas);

window.addEventListener('resize', () => renderer.resize());
bindInputs(game, renderer, audio);

function loop() {
    game.update();
    renderer.draw(game);
    requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
