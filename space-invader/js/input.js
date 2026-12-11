import { CONFIG } from './config.js';

export function createInputController({
  canvas,
  getStatus,
  getPadVisible,
  getUiRects,
  onAction,
  onInteract,
  onClearEnemies,
  onTogglePause,
}) {
  const state = {
    left: false,
    right: false,
    fire: false,
    autoFire: false,
    pointerActive: false,
    pointerTargetX: null,
    pressedKey: null,
  };

  const activePointers = new Map();

  function clientToLogic(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(CONFIG.LOGIC_WIDTH, ((clientX - rect.left) / rect.width) * CONFIG.LOGIC_WIDTH)),
      y: Math.max(0, Math.min(CONFIG.LOGIC_HEIGHT, ((clientY - rect.top) / rect.height) * CONFIG.LOGIC_HEIGHT)),
    };
  }

  function hitRect(pt, r) {
    if (!r) return false;
    return pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
  }

  function syncInputFromPointers() {
    let leftBtn = false;
    let rightBtn = false;
    let fireBtn = false;
    let movePointerX = null;
    let arenaPointerX = null;
    let latestPressedKey = null;

    for (const p of activePointers.values()) {
      if (p.mode === 'ui') {
        latestPressedKey = p.key;
        if (p.key === 'padLeft') leftBtn = true;
        else if (p.key === 'padRight') rightBtn = true;
      } else if (p.mode === 'move') {
        movePointerX = p.x;
      } else if (p.mode === 'fire') {
        fireBtn = true;
        latestPressedKey = 'padFire';
      } else if (p.mode === 'arena') {
        arenaPointerX = p.x;
      }
    }

    state.left = leftBtn;
    state.right = rightBtn;
    state.fire = fireBtn;
    state.pressedKey = latestPressedKey;

    if (movePointerX !== null) {
      state.pointerActive = true;
      state.pointerTargetX = movePointerX;
    } else if (arenaPointerX !== null) {
      state.pointerActive = true;
      state.pointerTargetX = arenaPointerX;
    } else {
      state.pointerActive = false;
      state.pointerTargetX = null;
    }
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
    if (e.key === 'k' || e.key === 'K') {
      if (onInteract) onInteract();
      if (onClearEnemies) onClearEnemies();
    }
  }

  function onKeyUp(e) {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') state.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.right = false;
    if (e.key === ' ' || e.key === 'z' || e.key === 'Z') state.fire = false;
  }

  function bindUiPointer(pointerId, key, rect, pt) {
    activePointers.set(pointerId, { mode: 'ui', key, rect, x: pt.x, y: pt.y });
    syncInputFromPointers();
  }

  function onPointerDown(e) {
    if (onInteract) onInteract();
    const pt = clientToLogic(e.clientX, e.clientY);
    const status = getStatus();
    const uiRects = getUiRects();

    if (hitRect(pt, uiRects.topPad)) { bindUiPointer(e.pointerId, 'topPad', uiRects.topPad, pt); return; }
    if (hitRect(pt, uiRects.topMute)) { bindUiPointer(e.pointerId, 'topMute', uiRects.topMute, pt); return; }
    if (hitRect(pt, uiRects.topPause)) { bindUiPointer(e.pointerId, 'topPause', uiRects.topPause, pt); return; }

    if (status === 'MENU') {
      if (hitRect(pt, uiRects.startBtn)) { bindUiPointer(e.pointerId, 'startBtn', uiRects.startBtn, pt); return; }
      return;
    }
    if (status === 'PAUSED') {
      if (hitRect(pt, uiRects.resumeBtn)) { bindUiPointer(e.pointerId, 'resumeBtn', uiRects.resumeBtn, pt); return; }
      if (hitRect(pt, uiRects.restartPauseBtn)) { bindUiPointer(e.pointerId, 'restartPauseBtn', uiRects.restartPauseBtn, pt); return; }
      return;
    }
    if (status === 'LEVEL_CLEAR') {
      if (hitRect(pt, uiRects.nextLevelBtn)) { bindUiPointer(e.pointerId, 'nextLevelBtn', uiRects.nextLevelBtn, pt); return; }
      return;
    }
    if (status === 'GAMEOVER') {
      if (hitRect(pt, uiRects.restartBtn)) { bindUiPointer(e.pointerId, 'restartBtn', uiRects.restartBtn, pt); return; }
      return;
    }

    if (status !== 'PLAYING') return;

    if (getPadVisible()) {
      if (hitRect(pt, uiRects.padLeft)) { bindUiPointer(e.pointerId, 'padLeft', uiRects.padLeft, pt); return; }
      if (hitRect(pt, uiRects.padRight)) { bindUiPointer(e.pointerId, 'padRight', uiRects.padRight, pt); return; }
      if (hitRect(pt, uiRects.padFire)) { bindUiPointer(e.pointerId, 'padFire', uiRects.padFire, pt); return; }
    }

    const controlBar = CONFIG.CONTROL_BAR;
    if (controlBar) {
      if (hitRect(pt, controlBar.FIRE_ZONE)) {
        activePointers.set(e.pointerId, { mode: 'fire', x: pt.x, y: pt.y });
        syncInputFromPointers();
        return;
      }
      if (hitRect(pt, controlBar.MOVE_ZONE)) {
        activePointers.set(e.pointerId, { mode: 'move', x: pt.x, y: pt.y });
        syncInputFromPointers();
        return;
      }
    }

    const playfieldH = CONFIG.PLAYFIELD_HEIGHT ?? CONFIG.LOGIC_HEIGHT;
    if (pt.y <= playfieldH) {
      activePointers.set(e.pointerId, { mode: 'arena', x: pt.x, y: pt.y });
      syncInputFromPointers();
    }
  }

  function onPointerMove(e) {
    const p = activePointers.get(e.pointerId);
    if (!p) return;

    const pt = clientToLogic(e.clientX, e.clientY);
    p.x = pt.x;
    p.y = pt.y;

    if (p.mode === 'ui' && (p.key === 'padLeft' || p.key === 'padRight') && !hitRect(pt, p.rect)) {
      p.mode = 'move';
      p.key = undefined;
    }

    syncInputFromPointers();
  }

  function onPointerRelease(e) {
    const p = activePointers.get(e.pointerId);
    if (!p) return;

    activePointers.delete(e.pointerId);

    if (p.mode === 'ui') {
      const pt = clientToLogic(e.clientX, e.clientY);
      const inside = hitRect(pt, p.rect);

      if (p.key === 'padFire') {
        if (inside) {
          state.autoFire = !state.autoFire;
        }
      } else if (p.key !== 'padLeft' && p.key !== 'padRight') {
        if (inside && onAction) {
          onAction(p.key);
        }
      }
    }

    syncInputFromPointers();
  }

  function onWindowBlur() {
    activePointers.clear();
    state.left = false;
    state.right = false;
    state.fire = false;
    state.pointerActive = false;
    state.pointerTargetX = null;
    state.pressedKey = null;
    state.autoFire = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onWindowBlur);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerRelease);
  window.addEventListener('pointercancel', onPointerRelease);

  return {
    state,
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerRelease);
      window.removeEventListener('pointercancel', onPointerRelease);
    },
  };
}