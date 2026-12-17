import { COLS, ROWS, TRAP_TYPES, setDifficultyLevel } from './config.js';
import { gameState, input, view } from './state.js';
import { sfx } from './sound.js';
import {
    registerCombatUI,
    resetGame,
    update,
    startNextWave,
    fireSniperBolt,
    fireVolleySupport,
    tryPlaceTrap,
    trySellTrap,
    getTrapAt
} from './combat.js';
import { render } from './renderer.js';
import {
    showToast,
    selectTool,
    renderHotbar,
    updateHUD,
    renderUpgradeModal,
    openGameOver
} from './ui.js';
import { LEVEL_MAPS, isTrapDisabledForCurrentLevel } from './map.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const wrapper = document.getElementById('game-wrapper');

function resizeCanvas() {
    let rect = wrapper.getBoundingClientRect();
    const isMobile = window.innerWidth <= 768;
    const pad = isMobile ? 6 : 16;
    let maxW = rect.width - pad;
    let maxH = rect.height - pad;
    const minTile = isMobile ? 12 : 22;
    view.tileSize = Math.max(minTile, Math.floor(Math.min(maxW / COLS, maxH / ROWS)));
    canvas.width = COLS * view.tileSize;
    canvas.height = ROWS * view.tileSize;
}

function bindEvents() {
    window.addEventListener('resize', resizeCanvas);

    const levelSelect = document.getElementById('level-select');
    LEVEL_MAPS.forEach((level, index) => {
        const option = document.createElement('option');
        option.value = String(index);
        option.textContent = `${index + 1}. ${level.name}`;
        levelSelect.appendChild(option);
    });
    levelSelect.value = String(gameState.levelIndex);
    levelSelect.addEventListener('change', () => {
        gameState.levelIndex = Number(levelSelect.value);
        resetGame();
        resizeCanvas();
        showToast(`🗺️ 已切换到「${LEVEL_MAPS[gameState.levelIndex].name}」`, 'success');
    });

    window.addEventListener('keydown', e => {
        input.keys[e.code] = true;

        if (e.code === 'Space') {
            e.preventDefault();
            fireVolleySupport();
        } else if (e.code === 'KeyG') {
            startNextWave();
        } else if (e.code === 'KeyQ' || e.code === 'Escape') {
            selectTool('combat');
        } else if (e.code === 'KeyX') {
            selectTool('sell');
        } else if (e.key >= '1' && e.key <= '6') {
            const trapArr = Object.values(TRAP_TYPES);
            const idx = parseInt(e.key, 10) - 1;
            if (trapArr[idx]) selectTool(trapArr[idx].id);
        }
    });

    window.addEventListener('keyup', e => {
        input.keys[e.code] = false;
    });

    canvas.addEventListener('mouseenter', () => {
        input.mouseInCanvas = true;
    });

    canvas.addEventListener('mouseleave', () => {
        input.mouseInCanvas = false;
        input.mouseDown = false;
    });

    canvas.addEventListener('mousemove', e => {
        let rect = canvas.getBoundingClientRect();
        input.mouseInCanvas = true;
        input.mouseX = e.clientX - rect.left;
        input.mouseY = e.clientY - rect.top;
        gameState.hoverTile = {
            c: Math.floor(input.mouseX / view.tileSize),
            r: Math.floor(input.mouseY / view.tileSize)
        };
    });

    canvas.addEventListener('mousedown', e => {
        sfx.init();
        const rect = canvas.getBoundingClientRect();
        input.mouseInCanvas = true;
        input.mouseX = e.clientX - rect.left;
        input.mouseY = e.clientY - rect.top;
        const c = Math.floor(input.mouseX / view.tileSize);
        const r = Math.floor(input.mouseY / view.tileSize);

        if (e.button === 0) {
            input.mouseDown = true;
            if (gameState.selectedTool === 'combat') {
                fireSniperBolt();
            } else if (gameState.selectedTool === 'sell') {
                trySellTrap(c, r);
            } else {
                tryPlaceTrap(gameState.selectedTool, c, r);
            }
        } else if (e.button === 2) {
            if (gameState.selectedTool !== 'combat') {
                if (getTrapAt(c, r)) {
                    trySellTrap(c, r);
                } else {
                    selectTool('combat');
                }
            } else {
                fireVolleySupport();
            }
        }
    });

    window.addEventListener('mouseup', e => {
        if (e.button === 0) input.mouseDown = false;
    });

    canvas.addEventListener('contextmenu', e => e.preventDefault());

    canvas.addEventListener('touchstart', e => {
        e.preventDefault();
        sfx.init();
        const touch = e.touches[0];
        const rect = canvas.getBoundingClientRect();
        input.mouseInCanvas = true;
        input.mouseDown = true;
        input.mouseX = touch.clientX - rect.left;
        input.mouseY = touch.clientY - rect.top;
        const c = Math.floor(input.mouseX / view.tileSize);
        const r = Math.floor(input.mouseY / view.tileSize);
        gameState.hoverTile = { c, r };

        if (gameState.selectedTool === 'combat') {
            fireSniperBolt();
        } else if (gameState.selectedTool === 'sell') {
            trySellTrap(c, r);
        } else {
            tryPlaceTrap(gameState.selectedTool, c, r);
        }
    }, { passive: false });

    canvas.addEventListener('touchmove', e => {
        e.preventDefault();
        const touch = e.touches[0];
        const rect = canvas.getBoundingClientRect();
        input.mouseX = touch.clientX - rect.left;
        input.mouseY = touch.clientY - rect.top;
        gameState.hoverTile = {
            c: Math.floor(input.mouseX / view.tileSize),
            r: Math.floor(input.mouseY / view.tileSize)
        };
    }, { passive: false });

    canvas.addEventListener('touchend', () => {
        input.mouseDown = false;
    });

    const difficultySelect = document.getElementById('difficulty-level');
    difficultySelect.addEventListener('change', () => {
        setDifficultyLevel(difficultySelect.value);
        if (isTrapDisabledForCurrentLevel(gameState.selectedTool)) {
            selectTool('combat');
        }
        updateHUD();
    });
    document.getElementById('btn-start-wave').addEventListener('click', startNextWave);
    document.getElementById('tool-combat').addEventListener('click', () => selectTool('combat'));
    document.getElementById('tool-sell').addEventListener('click', () => selectTool('sell'));

    document.getElementById('btn-mute').addEventListener('click', e => {
        const muted = sfx.toggleMute();
        e.currentTarget.textContent = muted ? '🔇' : '🔊';
    });

    document.getElementById('btn-upgrade-modal').addEventListener('click', () => {
        renderUpgradeModal();
        document.getElementById('modal-upgrade').classList.remove('hidden');
    });

    document.getElementById('btn-help-modal').addEventListener('click', () => {
        document.getElementById('modal-help').classList.remove('hidden');
    });

    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', e => {
            e.target.closest('.modal-backdrop').classList.add('hidden');
        });
    });

    document.getElementById('btn-restart').addEventListener('click', () => {
        document.getElementById('modal-gameover').classList.add('hidden');
        resetGame();
    });

    document.getElementById('btn-endless').addEventListener('click', () => {
        document.getElementById('modal-gameover').classList.add('hidden');
        gameState.endless = true;
        gameState.wave += 1;
        gameState.phase = 'BUILD';
        showToast('♾️ 已进入无尽兽潮模式！', 'warning');
        updateHUD();
    });

    document.getElementById('btn-mobile-volley').addEventListener('click', fireVolleySupport);
}

let lastTime = 0;
function gameLoop(timestamp) {
    const dt = Math.min(0.05, (timestamp - lastTime) / 1000);
    lastTime = timestamp;

    update(dt);
    render(ctx, canvas);
    requestAnimationFrame(gameLoop);
}

window.addEventListener('DOMContentLoaded', () => {
    registerCombatUI({
        updateHUD,
        showToast,
        selectTool,
        openGameOver
    });
    renderHotbar(selectTool);
    bindEvents();
    setDifficultyLevel(document.getElementById('difficulty-level').value);
    resetGame();
    resizeCanvas();
    lastTime = performance.now();
    requestAnimationFrame(gameLoop);
});