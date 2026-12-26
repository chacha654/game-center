import { STATE } from './constants.js';

export const runtimeState = {
    gameState: STATE.TITLE,
    frameCount: 0,
    lastTime: 0,
    accumulator: 0,
    screenShake: 0,
    hitStop: 0,
    flashScreen: 0,

    cameraX: 0,
    currentRoom: null,

    activeEnemies: [],
    activeCandles: [],
    projectiles: [],
    enemyProjectiles: [],
    pickups: [],
    soulOrbs: [],
    particles: [],
    floatingTexts: [],
    lightningBolts: [],

    soulBannerTimer: 0,
    soulBannerName: '',

    playTimeFrames: 0,
    saveBannerTimer: 0,
    saveBannerInfo: '',
    titleMenuSelection: 0,
    gameOverSelection: 0,
    menuRow: 0
};

export function resetRuntimeEntities() {
    runtimeState.projectiles = [];
    runtimeState.enemyProjectiles = [];
    runtimeState.pickups = [];
    runtimeState.soulOrbs = [];
    runtimeState.particles = [];
    runtimeState.floatingTexts = [];
    runtimeState.lightningBolts = [];
}
