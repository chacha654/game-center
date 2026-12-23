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

    this.touchpad = {
      pointerId: null,
      startX: 0,
      startY: 0,
      dx: 0,
      dy: 0,
      deadzone: 10,
      maxRadius: 42
    };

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

      if (code === 'KeyJ' || code === 'KeyZ') {
        if (!this.keys.fire) this.justPressed.fire = true;
        this.keys.fire = true;
      }
      if (code === 'KeyK' || code === 'Space' || code === 'ShiftLeft') {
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
      if (code === 'KeyJ' || code === 'KeyZ') this.keys.fire = false;
      if (code === 'KeyK' || code === 'Space' || code === 'ShiftLeft') this.keys.roll = false;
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

    // 替换原 InputManager 中“绑定屏幕底部虚拟按钮”一段
    const actionButtons = document.querySelectorAll('.action-group .ctrl-btn');

   // 在 constructor 中补充：
this.touchpad = {
  pointerId: null,
  startX: 0,
  startY: 0,
  dx: 0,
  dy: 0,
  deadzone: 10,
  maxRadius: 42
};

// 在 bindEvents() 中替换方向键绑定，改用触摸板：
const pad = document.getElementById('touchpadArea');
const thumb = document.getElementById('touchpadThumb');

const resetTouchpad = () => {
  this.touchpad.pointerId = null;
  this.touchpad.dx = 0;
  this.touchpad.dy = 0;
  this.keys.left = false;
  this.keys.right = false;
  this.keys.up = false;
  this.keys.down = false;
  if (pad) pad.classList.remove('active');
  if (thumb) {
    thumb.style.left = '50%';
    thumb.style.top = '50%';
  }
};

const updateTouchpadFromPointer = (clientX, clientY) => {
  const tp = this.touchpad;
  let dx = clientX - tp.startX;
  let dy = clientY - tp.startY;
  const dist = Math.hypot(dx, dy);
  if (dist > tp.maxRadius) {
    dx = (dx / dist) * tp.maxRadius;
    dy = (dy / dist) * tp.maxRadius;
  }
  tp.dx = dx;
  tp.dy = dy;

  const dz = tp.deadzone;
  this.keys.left = dx < -dz;
  this.keys.right = dx > dz;
  this.keys.up = dy < -dz;
  this.keys.down = dy > dz;
  this.mouseActive = false;

  if (pad && thumb) {
    const rect = pad.getBoundingClientRect();
    const cx = rect.width / 2 + dx;
    const cy = rect.height / 2 + dy;
    thumb.style.left = `${cx}px`;
    thumb.style.top = `${cy}px`;
  }
};

if (pad) {
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    sfx.init();
    pad.setPointerCapture(e.pointerId);
    this.touchpad.pointerId = e.pointerId;
    this.touchpad.startX = e.clientX;
    this.touchpad.startY = e.clientY;
    pad.classList.add('active');
    updateTouchpadFromPointer(e.clientX, e.clientY);
  });

  pad.addEventListener('pointermove', (e) => {
    if (this.touchpad.pointerId !== e.pointerId) return;
    e.preventDefault();
    updateTouchpadFromPointer(e.clientX, e.clientY);
  });

  pad.addEventListener('pointerup', (e) => {
    if (this.touchpad.pointerId === e.pointerId) resetTouchpad();
  });
  pad.addEventListener('pointercancel', (e) => {
    if (this.touchpad.pointerId === e.pointerId) resetTouchpad();
  });
  pad.addEventListener('lostpointercapture', resetTouchpad);
}

    // 动作键保持独立按下/抬起（避免滑动方向键时误触发或断连）
    actionButtons.forEach((btn) => {
      const key = btn.dataset.key;
      const press = (e) => {
        e.preventDefault();
        sfx.init();
        btn.classList.add('active');
        if (key === 'roll' && !this.keys.roll) this.justPressed.roll = true;
        if (key === 'grenade' && !this.keys.grenade) this.justPressed.grenade = true;
        if (key === 'fire' && !this.keys.fire) this.justPressed.fire = true;
        this.keys[key] = true;
      };
      const release = (e) => {
        e.preventDefault();
        btn.classList.remove('active');
        this.keys[key] = false;
      };

      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', release);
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
