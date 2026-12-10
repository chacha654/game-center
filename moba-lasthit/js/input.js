import { sound } from "./audio.js";

const TOP_H = 96;
const ARENA_SIZE = 640;

export class InputController {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.keys = {};
    this.isPointerDown = false;
    this.activePointerId = null;
    this._bindEvents();
  }

  // 屏幕坐标 -> 640x840 逻辑画布坐标（同时兼容浏览器 getBoundingClientRect 与微信小游戏全屏画布）
  getLogicalCoords(clientX, clientY) {
    if (typeof this.canvas.getBoundingClientRect === "function") {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * this.canvas.width,
        y: ((clientY - rect.top) / rect.height) * this.canvas.height
      };
    }
    // 微信小游戏主屏 canvas（windowWidth / windowHeight）
    const sys = typeof wx !== "undefined" ? wx.getSystemInfoSync() : { windowWidth: this.canvas.width, windowHeight: this.canvas.height };
    return {
      x: (clientX / sys.windowWidth) * this.canvas.width,
      y: (clientY / sys.windowHeight) * this.canvas.height
    };
  }

  getMoveVector() {
    let moveX = 0;
    let moveY = 0;
    if (this.keys["KeyW"] || this.keys["ArrowUp"]) moveY -= 1;
    if (this.keys["KeyS"] || this.keys["ArrowDown"]) moveY += 1;
    if (this.keys["KeyA"] || this.keys["ArrowLeft"]) moveX -= 1;
    if (this.keys["KeyD"] || this.keys["ArrowRight"]) moveX += 1;

    if (moveX !== 0 || moveY !== 0) {
      const len = Math.hypot(moveX, moveY);
      return { x: moveX / len, y: moveY / len };
    }
    return { x: 0, y: 0 };
  }

  _handleStart(clientX, clientY, pointerId = null) {
    sound.ensureContext();
    const pos = this.getLogicalCoords(clientX, clientY);

    // 1. 优先检测是否点中 Canvas 上的顶部按钮 / 底部技能槽 / 弹窗卡牌
    const handledUi = this.callbacks.onUiTap?.(pos.x, pos.y);
    if (handledUi) return;

    // 2. 判断是否点在中间 640x640 战场区域内 (y: 96 ~ 736)
    if (pos.y < TOP_H || pos.y > TOP_H + ARENA_SIZE) return;
    const arenaX = pos.x;
    const arenaY = pos.y - TOP_H;

    // 点中怪物则直接选中/攻击
    const hitEnemy = this.callbacks.onClickEnemyAt?.(arenaX, arenaY);
    if (hitEnemy) return;

    // 点中地面则进入按住持续移动状态
    this.isPointerDown = true;
    this.activePointerId = pointerId;
    this.callbacks.onHoldMove?.(arenaX, arenaY);
  }

  _handleMove(clientX, clientY, pointerId = null) {
    if (!this.isPointerDown) return;
    if (this.activePointerId !== null && pointerId !== null && pointerId !== this.activePointerId) return;

    const pos = this.getLogicalCoords(clientX, clientY);
    const arenaX = pos.x;
    const arenaY = Math.max(0, Math.min(ARENA_SIZE, pos.y - TOP_H));
    this.callbacks.onHoldMove?.(arenaX, arenaY);
  }

  _handleEnd(pointerId = null) {
    if (this.activePointerId !== null && pointerId !== null && pointerId !== this.activePointerId) return;
    if (!this.isPointerDown) return;
    this.isPointerDown = false;
    this.activePointerId = null;
    this.callbacks.onReleaseMove?.();
  }

  _bindEvents() {
    // 浏览器 Pointer 事件（PC 鼠标 + 手机 H5 触控）
    if (typeof this.canvas.addEventListener === "function") {
      this.canvas.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        try { this.canvas.setPointerCapture(e.pointerId); } catch (_) {}
        this._handleStart(e.clientX, e.clientY, e.pointerId);
      });

      this.canvas.addEventListener("pointermove", (e) => {
        this._handleMove(e.clientX, e.clientY, e.pointerId);
      });

      this.canvas.addEventListener("pointerup", (e) => this._handleEnd(e.pointerId));
      this.canvas.addEventListener("pointercancel", (e) => this._handleEnd(e.pointerId));
    }

    // 微信小游戏原生触摸事件（未来迁移到微信平台时直接生效）
    if (typeof wx !== "undefined" && typeof wx.onTouchStart === "function") {
      wx.onTouchStart((res) => {
        const t = res.changedTouches?.[0];
        if (t) this._handleStart(t.clientX, t.clientY, t.identifier);
      });
      wx.onTouchMove((res) => {
        const t = res.changedTouches?.[0];
        if (t) this._handleMove(t.clientX, t.clientY, t.identifier);
      });
      wx.onTouchEnd((res) => {
        const t = res.changedTouches?.[0];
        this._handleEnd(t?.identifier ?? null);
      });
      wx.onTouchCancel((res) => {
        const t = res.changedTouches?.[0];
        this._handleEnd(t?.identifier ?? null);
      });
    }

    // PC 键盘快捷键（仅在浏览器 window 存在时绑定）
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("keydown", (e) => {
        this.keys[e.code] = true;
        if (e.code === "Space") {
          e.preventDefault();
          sound.ensureContext();
          this.callbacks.onAttack?.();
        } else if (e.code === "KeyQ") {
          sound.ensureContext();
          this.callbacks.onSwitchHero?.();
        } else if (e.code === "KeyP") {
          sound.ensureContext();
          this.callbacks.onPause?.();
        } else if (e.code === "Digit1" || e.code === "Numpad1") {
          sound.ensureContext();
          this.callbacks.onUseSkill?.(0);
        } else if (e.code === "Digit2" || e.code === "Numpad2") {
          sound.ensureContext();
          this.callbacks.onUseSkill?.(1);
        } else if (e.code === "Digit3" || e.code === "Numpad3") {
          sound.ensureContext();
          this.callbacks.onUseSkill?.(2);
        } else if (e.code === "BracketRight") {
          e.preventDefault();
          sound.ensureContext();
          this.callbacks.onSkipNextWave?.();
        }
      });

      window.addEventListener("keyup", (e) => {
        this.keys[e.code] = false;
      });
    }
  }
}