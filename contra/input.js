// input.js - 键盘与移动端虚拟触控按键状态管理

import { audio } from './audio.js';

export class InputManager {
  constructor() {
    this.keys = {};
    this.keysJustPressed = {};

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);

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

  _bindTouchButtons() {
    document.querySelectorAll('.touch-key').forEach(btn => {
      const code = btn.getAttribute('data-key');
      const press = (e) => {
        e.preventDefault();
        audio.init();
        if (!this.keys[code]) this.keysJustPressed[code] = true;
        this.keys[code] = true;
      };
      const release = (e) => {
        e.preventDefault();
        this.keys[code] = false;
      };
      btn.addEventListener('touchstart', press, { passive: false });
      btn.addEventListener('touchend', release, { passive: false });
      btn.addEventListener('mousedown', press);
      btn.addEventListener('mouseup', release);
      btn.addEventListener('mouseleave', release);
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