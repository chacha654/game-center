import { CONFIG } from './config.js';

/**
 * 键盘、触控滑动与虚拟按键输入控制器
 */
export function createInputController({
  canvas,
  getStatus,
  getPadVisible,
  getUiRects,
  onAction,
  onInteract,
  onTogglePause,
}) {
  const state = {
    left: false,
    right: false,
    fire: false,
    pointerActive: false,
    pointerTargetX: null,
    pressedKey: null,
  };

  function clientToLogic(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(CONFIG.LOGIC_WIDTH, ((clientX - rect.left) / rect.width) * CONFIG.LOGIC_WIDTH)),
      y: Math.max(0, Math.min(CONFIG.LOGIC_HEIGHT, ((clientY - rect.top) / rect.height) * CONFIG.LOGIC_HEIGHT)),
    };
  }

  function hitRect(pt, r) {
    return pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
  }

  function onKeyDown(e) {
    if (['ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) e.preventDefault();
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.right = true;
    if (e.key === ' ' || e.key === 'z' || e.key === 'Z') {
      if (onInteract) onInteract();
      state.fire = true;
    }
    if (e.key === 'p' || e.key === 'P') {
      if (onTogglePause) onTogglePause();
    }
  }

  function onKeyUp(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.right = false;
    if (e.key === ' ' || e.key === 'z' || e.key === 'Z') state.fire = false;
  }

  function onPointerDown(e) {
    if (onInteract) onInteract();
    const pt = clientToLogic(e.clientX, e.clientY);
    const status = getStatus();
    const uiRects = getUiRects();

    if (hitRect(pt, uiRects.topPad)) { state.pressedKey = 'topPad'; return; }
    if (hitRect(pt, uiRects.topMute)) { state.pressedKey = 'topMute'; return; }
    if (hitRect(pt, uiRects.topPause)) { state.pressedKey = 'topPause'; return; }

    if (status === 'MENU') {
      if (hitRect(pt, uiRects.diffCasual)) { state.pressedKey = 'diffCasual'; return; }
      if (hitRect(pt, uiRects.diffHard)) { state.pressedKey = 'diffHard'; return; }
      if (hitRect(pt, uiRects.startBtn)) { state.pressedKey = 'startBtn'; return; }
      return;
    }
    if (status === 'PAUSED') {
      if (hitRect(pt, uiRects.resumeBtn)) { state.pressedKey = 'resumeBtn'; return; }
      if (hitRect(pt, uiRects.restartPauseBtn)) { state.pressedKey = 'restartPauseBtn'; return; }
      return;
    }
    if (status === 'GAMEOVER') {
      if (hitRect(pt, uiRects.restartBtn)) { state.pressedKey = 'restartBtn'; return; }
      return;
    }

    if (status === 'PLAYING' && getPadVisible()) {
      if (hitRect(pt, uiRects.padLeft)) { state.pressedKey = 'padLeft'; state.left = true; return; }
      if (hitRect(pt, uiRects.padRight)) { state.pressedKey = 'padRight'; state.right = true; return; }
      if (hitRect(pt, uiRects.padFire)) { state.pressedKey = 'padFire'; state.fire = true; return; }
    }

    if (status === 'PLAYING') {
      state.pointerActive = true;
      state.pointerTargetX = pt.x;
    }
  }

  function onPointerMove(e) {
    if (!state.pointerActive || getStatus() !== 'PLAYING') return;
    state.pointerTargetX = clientToLogic(e.clientX, e.clientY).x;
  }

  function onPointerRelease() {
    if (state.pressedKey) {
      const k = state.pressedKey;
      state.pressedKey = null;
      if (k === 'padLeft') state.left = false;
      else if (k === 'padRight') state.right = false;
      else if (k === 'padFire') state.fire = false;
      else if (onAction) onAction(k);
    }
    state.pointerActive = false;
    state.pointerTargetX = null;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerRelease);
  window.addEventListener('pointercancel', onPointerRelease);

  return {
    state,
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerRelease);
      window.removeEventListener('pointercancel', onPointerRelease);
    },
  };
}