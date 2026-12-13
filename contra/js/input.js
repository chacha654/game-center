// input.js - 键盘与移动端虚拟触控按键状态管理（支持手指滑动换键与按住高亮）

import { audio } from './audio.js';

export class InputManager {
  constructor() {
    this.keys = {};
    this.keysJustPressed = {};
    this._touchKeyMap = new Map(); // touch.identifier -> Set(keyCode)
    this._activeBtns = new Set();  // 当前处于按下/高亮状态的 .touch-key 元素

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onTouchStart = this._onTouchStart.bind(this);
    this._onTouchMove = this._onTouchMove.bind(this);
    this._onTouchEnd = this._onTouchEnd.bind(this);

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this._bindTouchButtons();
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
      let stillHeldByOtherTouch = false;
      for (const codes of this._touchKeyMap.values()) {
        if (codes.has(code)) {
          stillHeldByOtherTouch = true;
          break;
        }
      }
      if (!stillHeldByOtherTouch) {
        this.keys[code] = false;
      }
    }
  }

  _syncTouches(e) {
    const nextMap = new Map();
    const allNextCodes = new Set();
    const nextActiveBtns = new Set();

    for (let i = 0; i < e.touches.length; i++) {
      const t = e.touches[i];
      const targetEl = document.elementFromPoint(t.clientX, t.clientY);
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
    if (this._getTouchButton(e.target)) {
      e.preventDefault();
      audio.init();
      this._syncTouches(e);
    }
  }

  _onTouchMove(e) {
    if (this._touchKeyMap.size > 0 || this._getTouchButton(e.target)) {
      e.preventDefault();
      this._syncTouches(e);
    }
  }

  _onTouchEnd(e) {
    if (this._touchKeyMap.size > 0 || this._getTouchButton(e.target)) {
      e.preventDefault();
      this._syncTouches(e);
    }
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