// 键盘、鼠标与触屏输入管理
class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = {
      left: false,
      right: false,
      up: false,
      down: false,
      fire: false,
      roll: false,
      grenade: false
    };
    this.justPressed = {
      roll: false,
      grenade: false,
      fire: false,
      skipStage: false
    };
    this.mouseActive = false;
    this.mouseX = CONFIG.CANVAS_WIDTH / 2;
    this.mouseY = 230;

    this.bindEvents();
  }

  bindEvents() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
        e.preventDefault();
      }
      sfx.init();

      if (code === 'ArrowLeft' || code === 'KeyA') this.keys.left = true;
      if (code === 'ArrowRight' || code === 'KeyD') this.keys.right = true;
      if (code === 'ArrowUp' || code === 'KeyW') this.keys.up = true;
      if (code === 'ArrowDown' || code === 'KeyS') this.keys.down = true;

      if (code === 'KeyJ' || code === 'KeyZ' || code === 'Space') {
        if (!this.keys.fire) this.justPressed.fire = true;
        this.keys.fire = true;
      }
      if (code === 'KeyK' || code === 'KeyX' || code === 'ShiftLeft') {
        if (!this.keys.roll) this.justPressed.roll = true;
        this.keys.roll = true;
      }
      if (code === 'KeyI' || code === 'KeyC') {
        if (!this.keys.grenade) this.justPressed.grenade = true;
        this.keys.grenade = true;
      }
      if (code === 'KeyP') {
        this.justPressed.skipStage = true;
      }
    });

    window.addEventListener('keyup', (e) => {
      const code = e.code;
      if (code === 'ArrowLeft' || code === 'KeyA') this.keys.left = false;
      if (code === 'ArrowRight' || code === 'KeyD') this.keys.right = false;
      if (code === 'ArrowUp' || code === 'KeyW') this.keys.up = false;
      if (code === 'ArrowDown' || code === 'KeyS') this.keys.down = false;
      if (code === 'KeyJ' || code === 'KeyZ' || code === 'Space') this.keys.fire = false;
      if (code === 'KeyK' || code === 'KeyX' || code === 'ShiftLeft') this.keys.roll = false;
      if (code === 'KeyI' || code === 'KeyC') this.keys.grenade = false;
    });

    // 鼠标直接控制准星 + 点击射击/丢雷
    const updateMousePos = (clientX, clientY) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = CONFIG.CANVAS_WIDTH / rect.width;
      const scaleY = CONFIG.CANVAS_HEIGHT / rect.height;
      this.mouseX = Math.max(20, Math.min(CONFIG.CANVAS_WIDTH - 20, (clientX - rect.left) * scaleX));
      this.mouseY = Math.max(CONFIG.PLAYFIELD_TOP, Math.min(CONFIG.PLAYFIELD_BOTTOM, (clientY - rect.top) * scaleY));
      this.mouseActive = true;
    };

    this.canvas.addEventListener('mousemove', (e) => {
      updateMousePos(e.clientX, e.clientY);
    });

    this.canvas.addEventListener('mousedown', (e) => {
      sfx.init();
      updateMousePos(e.clientX, e.clientY);
      if (e.button === 0) {
        if (!this.keys.fire) this.justPressed.fire = true;
        this.keys.fire = true;
      } else if (e.button === 2) {
        this.justPressed.grenade = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.keys.fire = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // 绑定屏幕底部虚拟按钮（支持触摸与鼠标点击）
    const buttons = document.querySelectorAll('.ctrl-btn');
    buttons.forEach((btn) => {
      const key = btn.dataset.key;
      const press = (e) => {
        e.preventDefault();
        sfx.init();
        btn.classList.add('active');
        if (key === 'roll' && !this.keys.roll) this.justPressed.roll = true;
        if (key === 'grenade' && !this.keys.grenade) this.justPressed.grenade = true;
        if (key === 'fire' && !this.keys.fire) this.justPressed.fire = true;
        this.keys[key] = true;
        // 使用方向键时自动切换回键盘/摇杆控制准星模式
        if (['left', 'right', 'up', 'down'].includes(key)) {
          this.mouseActive = false;
        }
      };
      const release = (e) => {
        e.preventDefault();
        btn.classList.remove('active');
        this.keys[key] = false;
      };

      btn.addEventListener('touchstart', press, { passive: false });
      btn.addEventListener('touchend', release, { passive: false });
      btn.addEventListener('touchcancel', release, { passive: false });
      btn.addEventListener('mousedown', press);
      btn.addEventListener('mouseup', release);
      btn.addEventListener('mouseleave', release);
    });
  }

  clearFrameTriggers() {
    this.justPressed.roll = false;
    this.justPressed.grenade = false;
    this.justPressed.fire = false;
    this.justPressed.skipStage = false;
  }
}

/**
 * ============================================================================
 * 4. 游戏实体与核心逻辑引擎
 * ============================================================================
 */
