import { CONFIG } from './config.js';

/**
 * 键盘、战区跟手滑动、底部触控轨道及多指虚拟按键输入控制器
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
    autoFire: false, // 虚拟开火键切换的“自动射击”开关
    pointerActive: false,
    pointerTargetX: null,
    pressedKey: null,
  };

  // 记录所有活跃触控点，支持左手滑船/按方向键、右手同时开火的多指操作
  // pointerId -> { mode: 'ui' | 'move' | 'fire' | 'arena', key?: string, rect?: Object, x: number, y: number }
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

  /**
   * 汇总所有当前按下的触控点，同步导出状态
   */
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

    // 优先响应底部触控轨道滑动目标，其次响应战区内触控目标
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

    // 1. 顶部通用功能按钮（任何状态下均可点击）
    if (hitRect(pt, uiRects.topPad)) { bindUiPointer(e.pointerId, 'topPad', uiRects.topPad, pt); return; }
    if (hitRect(pt, uiRects.topMute)) { bindUiPointer(e.pointerId, 'topMute', uiRects.topMute, pt); return; }
    if (hitRect(pt, uiRects.topPause)) { bindUiPointer(e.pointerId, 'topPause', uiRects.topPause, pt); return; }

    // 2. 弹窗 / 菜单状态下的按钮交互
    if (status === 'MENU') {
      if (hitRect(pt, uiRects.diffCasual)) { bindUiPointer(e.pointerId, 'diffCasual', uiRects.diffCasual, pt); return; }
      if (hitRect(pt, uiRects.diffHard)) { bindUiPointer(e.pointerId, 'diffHard', uiRects.diffHard, pt); return; }
      if (hitRect(pt, uiRects.startBtn)) { bindUiPointer(e.pointerId, 'startBtn', uiRects.startBtn, pt); return; }
      return;
    }
    if (status === 'PAUSED') {
      if (hitRect(pt, uiRects.resumeBtn)) { bindUiPointer(e.pointerId, 'resumeBtn', uiRects.resumeBtn, pt); return; }
      if (hitRect(pt, uiRects.restartPauseBtn)) { bindUiPointer(e.pointerId, 'restartPauseBtn', uiRects.restartPauseBtn, pt); return; }
      return;
    }
    if (status === 'GAMEOVER') {
      if (hitRect(pt, uiRects.restartBtn)) { bindUiPointer(e.pointerId, 'restartBtn', uiRects.restartBtn, pt); return; }
      return;
    }

    if (status !== 'PLAYING') return;

    // 3. 游戏中：若已开启虚拟按键图标，优先检测虚拟按键点按
    if (getPadVisible()) {
      if (hitRect(pt, uiRects.padLeft)) { bindUiPointer(e.pointerId, 'padLeft', uiRects.padLeft, pt); return; }
      if (hitRect(pt, uiRects.padRight)) { bindUiPointer(e.pointerId, 'padRight', uiRects.padRight, pt); return; }
      if (hitRect(pt, uiRects.padFire)) { bindUiPointer(e.pointerId, 'padFire', uiRects.padFire, pt); return; }
    }

    // 4. 虚线下方独立控制栏触控（防手指遮挡飞船）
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

    // 5. 战区内部直接触控跟手（保留原有操作习惯）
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

    // 若手指原本按在方向键上，但向外大幅滑动，则无缝转为底部滑动控船模式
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
        // 虚拟开火键：点按一次切换自动射击状态，再点按一次取消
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