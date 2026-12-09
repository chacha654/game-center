import { GAME_CONFIG as CFG } from "./config.js";
import { sound } from "./audio.js";

export class InputController {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.keys = {};
    this.isPointerDown = false;
    this.activePointerId = null;
    this._bindEvents();
  }

  isTypingTarget(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
  }

  getCanvasCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CFG.canvas.width,
      y: ((clientY - rect.top) / rect.height) * CFG.canvas.height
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

  _bindEvents() {
    // 1. 画布按住/滑动/松开：点中怪物攻击，按住地面持续向按住点移动
    this.canvas.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;

      sound.ensureContext();
      const pos = this.getCanvasCoords(e.clientX, e.clientY);

      const hitEnemy = this.callbacks.onClickEnemyAt?.(pos.x, pos.y);
      if (hitEnemy) return;

      this.isPointerDown = true;
      this.activePointerId = e.pointerId;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch (_) {}

      this.callbacks.onHoldMove?.(pos.x, pos.y);
    });

    this.canvas.addEventListener("pointermove", (e) => {
      if (!this.isPointerDown) return;
      if (this.activePointerId !== null && e.pointerId !== this.activePointerId) return;

      const pos = this.getCanvasCoords(e.clientX, e.clientY);
      this.callbacks.onHoldMove?.(pos.x, pos.y);
    });

    const releasePointer = (e) => {
      if (this.activePointerId !== null && e && e.pointerId !== this.activePointerId) {
        return;
      }
      if (!this.isPointerDown) return;
      this.isPointerDown = false;
      this.activePointerId = null;
      this.callbacks.onReleaseMove?.();
    };

    this.canvas.addEventListener("pointerup", releasePointer);
    this.canvas.addEventListener("pointercancel", releasePointer);

    // 2. 键盘按键监听（含主动技能快捷键 1 / 2 / 3 与跳关快捷键 ] / \）
    window.addEventListener("keydown", (e) => {
      if (this.isTypingTarget(e.target)) {
        if (e.code === "Escape") {
          this.callbacks.onCloseJumpPopover?.();
        }
        return;
      }

      this.keys[e.code] = true;
      if (e.code === "Space") {
        e.preventDefault();
        sound.ensureContext();
        this.callbacks.onAttack?.();
      } else if (e.code === "KeyQ") {
        sound.ensureContext();
        this.callbacks.onSwitchHero?.();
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
      } else if (e.code === "Backslash") {
        e.preventDefault();
        sound.ensureContext();
        this.callbacks.onToggleJumpPopover?.();
      } else if (e.code === "Escape") {
        this.callbacks.onCloseJumpPopover?.();
      }
    });

    window.addEventListener("keyup", (e) => {
      this.keys[e.code] = false;
    });

    // 3. 顶部、跳波面板与结算按钮绑定
    const heroSwitchBtn = document.getElementById("heroSwitchBtn");
    const skipNextBtn = document.getElementById("skipNextBtn");
    const jumpWaveBtn = document.getElementById("jumpWaveBtn");
    const jumpPopover = document.getElementById("jumpPopover");
    const jumpWaveInput = document.getElementById("jumpWaveInput");
    const jumpConfirmBtn = document.getElementById("jumpConfirmBtn");
    const muteBtn = document.getElementById("muteBtn");
    const restartBtn = document.getElementById("restartBtn");

    heroSwitchBtn?.addEventListener("click", () => {
      sound.ensureContext();
      this.callbacks.onSwitchHero?.();
    });

    skipNextBtn?.addEventListener("click", () => {
      sound.ensureContext();
      this.callbacks.onSkipNextWave?.();
    });

    jumpWaveBtn?.addEventListener("click", () => {
      sound.ensureContext();
      this.callbacks.onToggleJumpPopover?.();
    });

    jumpConfirmBtn?.addEventListener("click", () => {
      sound.ensureContext();
      const val = parseInt(jumpWaveInput?.value ?? "1", 10);
      this.callbacks.onJumpToWave?.(val);
    });

    jumpWaveInput?.addEventListener("keydown", (e) => {
      if (e.code === "Enter") {
        e.preventDefault();
        sound.ensureContext();
        const val = parseInt(jumpWaveInput.value ?? "1", 10);
        this.callbacks.onJumpToWave?.(val);
      } else if (e.code === "Escape") {
        this.callbacks.onCloseJumpPopover?.();
      }
    });

    muteBtn?.addEventListener("click", () => {
      const muted = sound.toggleMute();
      muteBtn.textContent = muted ? "音效：关" : "音效：开";
    });

    restartBtn?.addEventListener("click", () => {
      sound.ensureContext();
      this.callbacks.onRestart?.();
    });

    // 点击空白处收起跳波输入条
    window.addEventListener("pointerdown", (e) => {
      if (!jumpPopover?.classList.contains("active")) return;
      const clickedInside =
        jumpPopover.contains(e.target) || jumpWaveBtn?.contains(e.target);
      if (!clickedInside) {
        this.callbacks.onCloseJumpPopover?.();
      }
    });
  }
}