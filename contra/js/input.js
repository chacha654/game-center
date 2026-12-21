// input.js - 键盘、圆形八向摇杆（#dpadPad）与移动端虚拟触控按键状态管理

import { audio } from './audio.js';

export class InputManager {
  constructor() {
    this.keys = {};
    this.keysJustPressed = {};

    this._touchKeyMap = new Map(); // touch.identifier -> Set(keyCode)
    this._activeBtns = new Set();  // 当前处于按下/高亮状态的 .touch-key 元素

    // 圆形 8 向操作盘状态
    this._dpadPad = document.getElementById('dpadPad');
    this._dpadKnob = document.getElementById('dpadKnob');
    this._dpadTouchId = null;
    this._dpadKeys = new Set();
    this._dpadMouseDown = false;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onTouchStart = this._onTouchStart.bind(this);
    this._onTouchMove = this._onTouchMove.bind(this);
    this._onTouchEnd = this._onTouchEnd.bind(this);

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this._bindTouchButtons();
    this._bindDpadEvents();
  }

  _onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!this.keys[e.code]) {
      this.keysJustPressed[e.code] = true;
    }
    this.keys[e.code] = true;
    audio.init();
  }

  _onKeyUp(e) {
    this.keys[e.code] = false;
  }

  _getTouchButton(el) {
    return el && el.closest ? el.closest('.touch-key') : null;
  }

  _isInsideDpad(el) {
    return !!(this._dpadPad && el && el.closest && el.closest('#dpadPad'));
  }

  _getKeyCodesFromButton(btn) {
    if (!btn) return [];
    const multi = btn.getAttribute('data-keys');
    if (multi) {
      return multi.split(',').map(s => s.trim()).filter(Boolean);
    }
    const single = btn.getAttribute('data-key');
    return single ? [single] : [];
  }

  _setActiveButtons(nextBtns) {
    for (const btn of this._activeBtns) {
      if (!nextBtns.has(btn)) {
        btn.classList.remove('is-active');
      }
    }
    for (const btn of nextBtns) {
      btn.classList.add('is-active');
    }
    this._activeBtns = nextBtns;
  }

  _setCodeState(code, down) {
    if (down) {
      if (!this.keys[code]) {
        this.keysJustPressed[code] = true;
      }
      this.keys[code] = true;
    } else {
      const stillInDpad = this._dpadKeys.has(code);
      let stillHeldByOtherTouch = false;
      for (const codes of this._touchKeyMap.values()) {
        if (codes.has(code)) {
          stillHeldByOtherTouch = true;
          break;
        }
      }
      if (!stillInDpad && !stillHeldByOtherTouch) {
        this.keys[code] = false;
      }
    }
  }

  _angleTo8WayCodes(dx, dy, deadZone = 16) {
    const dist = Math.hypot(dx, dy);
    if (dist < deadZone) return [];

    // atan2 弧度转 0~360（0=右, 90=下, 180=左, 270=上）
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (deg < 0) deg += 360;

    // 以 22.5° 为边界划分 8 个扇区
    const sector = Math.floor(((deg + 22.5) % 360) / 45);
    const table = [
      ['ArrowRight'],
      ['ArrowDown', 'ArrowRight'],
      ['ArrowDown'],
      ['ArrowDown', 'ArrowLeft'],
      ['ArrowLeft'],
      ['ArrowUp', 'ArrowLeft'],
      ['ArrowUp'],
      ['ArrowUp', 'ArrowRight']
    ];
    return table[sector];
  }

  _updateDpadFromPoint(clientX, clientY) {
    if (!this._dpadPad) return;
    const rect = this._dpadPad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxOffset = rect.width * 0.28;

    const rawDx = clientX - cx;
    const rawDy = clientY - cy;
    const dist = Math.hypot(rawDx, rawDy);
    const clampedDist = Math.min(dist, maxOffset);
    const angle = Math.atan2(rawDy, rawDx);

    const knobX = dist > 0.001 ? Math.cos(angle) * clampedDist : 0;
    const knobY = dist > 0.001 ? Math.sin(angle) * clampedDist : 0;

    if (this._dpadKnob) {
      this._dpadKnob.style.transform = `translate(${knobX.toFixed(1)}px, ${knobY.toFixed(1)}px)`;
    }

    const nextCodes = new Set(this._angleTo8WayCodes(rawDx, rawDy, rect.width * 0.11));
    this._dpadPad.classList.toggle('is-active', nextCodes.size > 0);

    const prevKeys = this._dpadKeys;
    this._dpadKeys = nextCodes;

    for (const code of prevKeys) {
      if (!nextCodes.has(code)) {
        this._setCodeState(code, false);
      }
    }
    for (const code of nextCodes) {
      this._setCodeState(code, true);
    }
  }

  _resetDpad() {
    const prevKeys = this._dpadKeys;
    this._dpadKeys = new Set();
    this._dpadTouchId = null;
    this._dpadMouseDown = false;

    for (const code of prevKeys) {
      this._setCodeState(code, false);
    }
    if (this._dpadPad) {
      this._dpadPad.classList.remove('is-active');
    }
    if (this._dpadKnob) {
      this._dpadKnob.style.transform = 'translate(0px, 0px)';
    }
  }

  _syncTouches(e) {
    const nextMap = new Map();
    const allNextCodes = new Set();
    const nextActiveBtns = new Set();

    let dpadTouchStillPresent = false;
    let dpadTouchObj = null;

    for (let i = 0; i < e.touches.length; i++) {
      const t = e.touches[i];

      if (this._dpadTouchId === t.identifier) {
        dpadTouchStillPresent = true;
        dpadTouchObj = t;
        continue;
      }

      const targetEl = document.elementFromPoint(t.clientX, t.clientY);

      // 若之前没有摇杆触点，且该手指落在圆盘内，则绑定为摇杆触点
      if (this._dpadTouchId === null && this._isInsideDpad(targetEl)) {
        this._dpadTouchId = t.identifier;
        dpadTouchStillPresent = true;
        dpadTouchObj = t;
        continue;
      }

      const btn = this._getTouchButton(targetEl);
      if (btn) {
        nextActiveBtns.add(btn);
      }
      const codes = this._getKeyCodesFromButton(btn);
      const codeSet = new Set(codes);
      nextMap.set(t.identifier, codeSet);
      for (const c of codeSet) {
        allNextCodes.add(c);
      }
    }

    if (dpadTouchStillPresent && dpadTouchObj) {
      this._updateDpadFromPoint(dpadTouchObj.clientX, dpadTouchObj.clientY);
    } else if (this._dpadTouchId !== null) {
      this._resetDpad();
    }

    const prevCodes = new Set();
    for (const codes of this._touchKeyMap.values()) {
      for (const c of codes) {
        prevCodes.add(c);
      }
    }

    this._touchKeyMap = nextMap;
    this._setActiveButtons(nextActiveBtns);

    for (const c of prevCodes) {
      if (!allNextCodes.has(c)) {
        this._setCodeState(c, false);
      }
    }
    for (const c of allNextCodes) {
      this._setCodeState(c, true);
    }
  }

  _onTouchStart(e) {
    const target = e.target;
    if (this._getTouchButton(target) || this._isInsideDpad(target)) {
      e.preventDefault();
      audio.init();
      this._syncTouches(e);
    }
  }

  _onTouchMove(e) {
    if (this._touchKeyMap.size > 0 || this._dpadTouchId !== null || this._isInsideDpad(e.target)) {
      e.preventDefault();
      this._syncTouches(e);
    }
  }

  _onTouchEnd(e) {
    if (this._touchKeyMap.size > 0 || this._dpadTouchId !== null || this._isInsideDpad(e.target)) {
      e.preventDefault();
      this._syncTouches(e);
    }
  }

  _bindDpadEvents() {
    if (!this._dpadPad) return;

    const onMouseDown = (e) => {
      e.preventDefault();
      audio.init();
      this._dpadMouseDown = true;
      this._updateDpadFromPoint(e.clientX, e.clientY);
    };
    const onMouseMove = (e) => {
      if (!this._dpadMouseDown) return;
      this._updateDpadFromPoint(e.clientX, e.clientY);
    };
    const onMouseUp = () => {
      if (!this._dpadMouseDown) return;
      this._resetDpad();
    };

    this._dpadPad.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }

  _bindTouchButtons() {
    document.addEventListener('touchstart', this._onTouchStart, { passive: false });
    document.addEventListener('touchmove', this._onTouchMove, { passive: false });
    document.addEventListener('touchend', this._onTouchEnd, { passive: false });
    document.addEventListener('touchcancel', this._onTouchEnd, { passive: false });

    document.querySelectorAll('.touch-key').forEach(btn => {
      const codes = this._getKeyCodesFromButton(btn);
      if (!codes.length) return;

      const mouseDown = (e) => {
        e.preventDefault();
        audio.init();
        this._activeBtns.add(btn);
        btn.classList.add('is-active');
        codes.forEach(code => this._setCodeState(code, true));
      };
      const mouseUp = () => {
        this._activeBtns.delete(btn);
        btn.classList.remove('is-active');
        codes.forEach(code => this._setCodeState(code, false));
      };

      btn.addEventListener('mousedown', mouseDown);
      btn.addEventListener('mouseup', mouseUp);
      btn.addEventListener('mouseleave', mouseUp);
    });
  }

  isDown(code) {
    return !!this.keys[code];
  }

  wasPressed(code) {
    return !!this.keysJustPressed[code];
  }

  clearJustPressed() {
    for (const k in this.keysJustPressed) {
      delete this.keysJustPressed[k];
    }
  }
}