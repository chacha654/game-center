import { soundFX } from './audio.js';
import { StarfieldBackground, LightningFXRenderer } from './fx.js';

/**
 * ============================================================================
 * 【1. 自定义方块图片资源配置区 - TILE_CONFIG】
 * ============================================================================
 */
const svgToUri = (svg) => `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;

const DEFAULT_SPACE_SVGS = [
  // 1. 土星环行星
  svgToUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="g1" cx="35%" cy="35%" r="65%"><stop offset="0%" stop-color="#fde047"/><stop offset="60%" stop-color="#f97316"/><stop offset="100%" stop-color="#9a3412"/></radialGradient></defs><circle cx="32" cy="32" r="16" fill="url(#g1)"/><ellipse cx="32" cy="32" rx="28" ry="8" transform="rotate(-22 32 32)" fill="none" stroke="#38bdf8" stroke-width="3.5"/><path d="M9 41 A28 8 -22 0 0 55 23" fill="none" stroke="#7dd3fc" stroke-width="3.5"/></svg>`),
  // 2. 星际火箭
  svgToUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><path d="M32 8 C42 18 44 34 40 46 L24 46 C20 34 22 18 32 8 Z" fill="#f8fafc"/><path d="M32 8 C37 14 39 20 39 22 L25 22 C25 20 27 14 32 8 Z" fill="#ef4444"/><path d="M24 36 L14 46 L24 45 Z" fill="#3b82f6"/><path d="M40 36 L50 46 L40 45 Z" fill="#3b82f6"/><circle cx="32" cy="30" r="5" fill="#0ea5e9" stroke="#cbd5e1" stroke-width="2"/><path d="M27 46 L32 58 L37 46 Z" fill="#f59e0b"/></svg>`),
  // 3. 神秘飞碟 UFO
  svgToUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><path d="M20 28 C20 18 44 18 44 28 Z" fill="#38bdf8" opacity="0.85"/><ellipse cx="32" cy="32" rx="26" ry="9" fill="#a855f7"/><ellipse cx="32" cy="31" rx="22" ry="5" fill="#e9d5ff"/><circle cx="16" cy="32" r="2.2" fill="#fde047"/><circle cx="32" cy="34" r="2.2" fill="#fde047"/><circle cx="48" cy="32" r="2.2" fill="#fde047"/><polygon points="24,40 40,40 46,56 18,56" fill="#38bdf8" opacity="0.25"/></svg>`),
  // 4. 蓝水晶能量矿
  svgToUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><polygon points="32,6 48,22 42,56 22,56 16,22" fill="#06b6d4"/><polygon points="32,6 48,22 32,30 16,22" fill="#67e8f9"/><polygon points="32,30 48,22 42,56 32,56" fill="#0284c7"/><polygon points="32,6 32,56 22,56 16,22" fill="#22d3ee" opacity="0.7"/></svg>`),
  // 5. 新月与启明星
  svgToUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><path d="M38 10 A22 22 0 1 0 54 42 A18 18 0 1 1 38 10 Z" fill="#fde047"/><polygon points="46,14 48,20 54,22 48,24 46,30 44,24 38,22 44,20" fill="#fef08a"/></svg>`),
  // 6. 黑洞漩涡
  svgToUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="24" fill="none" stroke="#c084fc" stroke-width="2.5" stroke-dasharray="10 5"/><circle cx="32" cy="32" r="17" fill="none" stroke="#38bdf8" stroke-width="3" stroke-dasharray="14 6"/><circle cx="32" cy="32" r="10" fill="#020617" stroke="#f472b6" stroke-width="2.5"/></svg>`),
  // 7. 太阳恒星
  svgToUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="15" fill="#fbbf24"/><g stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round"><line x1="32" y1="7" x2="32" y2="13"/><line x1="32" y1="51" x2="32" y2="57"/><line x1="7" y1="32" x2="13" y2="32"/><line x1="51" y1="32" x2="57" y2="32"/><line x1="14" y1="14" x2="19" y2="19"/><line x1="45" y1="45" x2="50" y2="50"/><line x1="50" y1="14" x2="45" y2="19"/><line x1="19" y1="45" x2="14" y2="50"/></g></svg>`),
  // 8. 太空卫星
  svgToUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect x="25" y="25" width="14" height="14" rx="2" fill="#e2e8f0"/><rect x="6" y="27" width="16" height="10" fill="#2563eb" stroke="#93c5fd" stroke-width="1.5"/><rect x="42" y="27" width="16" height="10" fill="#2563eb" stroke="#93c5fd" stroke-width="1.5"/><line x1="32" y1="25" x2="32" y2="15" stroke="#cbd5e1" stroke-width="2.5"/><circle cx="32" cy="13" r="3" fill="#f43f5e"/></svg>`),
  // 9. 火焰彗星
  svgToUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><path d="M52 12 C36 14 20 26 14 44 C28 40 44 28 52 12 Z" fill="#38bdf8" opacity="0.65"/><path d="M48 16 C36 18 24 28 18 42 C29 38 40 28 48 16 Z" fill="#a855f7" opacity="0.8"/><circle cx="19" cy="43" r="9" fill="#f8fafc"/><circle cx="19" cy="43" r="6" fill="#22d3ee"/></svg>`),
  // 10. 宇航员头盔
  svgToUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="22" fill="#f1f5f9" stroke="#94a3b8" stroke-width="2"/><rect x="17" y="21" width="30" height="19" rx="9" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/><path d="M22 25 Q28 23 34 25" stroke="#7dd3fc" stroke-width="2.5" stroke-linecap="round" fill="none"/></svg>`),
  // 11. 量子原子
  svgToUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><ellipse cx="32" cy="32" rx="25" ry="9" transform="rotate(30 32 32)" fill="none" stroke="#34d399" stroke-width="2.5"/><ellipse cx="32" cy="32" rx="25" ry="9" transform="rotate(-30 32 32)" fill="none" stroke="#38bdf8" stroke-width="2.5"/><ellipse cx="32" cy="32" rx="25" ry="9" transform="rotate(90 32 32)" fill="none" stroke="#c084fc" stroke-width="2.5"/><circle cx="32" cy="32" r="5" fill="#fde047"/></svg>`),
  // 12. 紫水晶星云宝石
  svgToUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><polygon points="32,8 52,24 32,56 12,24" fill="#a855f7"/><polygon points="32,8 52,24 32,28 12,24" fill="#e879f9"/><polygon points="32,28 52,24 32,56" fill="#7e22ce"/></svg>`),
  // 13. 地球家园
  svgToUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="21" fill="#0284c7"/><path d="M22 16 C28 18 30 25 25 29 C20 33 23 42 29 45 C22 48 15 41 15 32 C15 24 18 19 22 16 Z" fill="#22c55e"/><path d="M39 18 C45 21 48 29 44 36 C40 42 35 38 36 31 C37 25 35 21 39 18 Z" fill="#4ade80"/></svg>`),
  // 14. 星际罗盘四角星
  svgToUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><polygon points="32,6 38,26 58,32 38,38 32,58 26,38 6,32 26,26" fill="#f43f5e"/><polygon points="32,14 36,28 50,32 36,36 32,50 28,36 14,32 28,28" fill="#fda4af"/><circle cx="32" cy="32" r="4" fill="#fff"/></svg>`),
  // 15. 外星生物小绿人
  svgToUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><path d="M32 10 C46 10 50 24 46 37 C43 46 37 54 32 54 C27 54 21 46 18 37 C14 24 18 10 32 10 Z" fill="#4ade80"/><ellipse cx="24" cy="31" rx="5" ry="7" transform="rotate(-18 24 31)" fill="#0f172a"/><ellipse cx="40" cy="31" rx="5" ry="7" transform="rotate(18 40 31)" fill="#0f172a"/><circle cx="23" cy="29" r="1.5" fill="#fff"/><circle cx="39" cy="29" r="1.5" fill="#fff"/></svg>`),
  // 16. 银河漩涡星系
  svgToUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><path d="M32 32 C32 22 44 18 50 26 C56 35 46 50 32 50 C16 50 10 34 18 20 C24 10 38 8 48 14" fill="none" stroke="#38bdf8" stroke-width="3.5" stroke-linecap="round"/><path d="M32 32 C32 42 20 46 14 38 C8 29 18 14 32 14 C48 14 54 30 46 44" fill="none" stroke="#e879f9" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="32" r="5" fill="#fef08a"/></svg>`)
];

export const TILE_CONFIG = {
  images: [...DEFAULT_SPACE_SVGS],
  fallbackImage: svgToUri(`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect x="8" y="8" width="48" height="48" rx="10" fill="#1e293b" stroke="#38bdf8" stroke-width="3"/><text x="32" y="38" font-size="22" fill="#38bdf8" text-anchor="middle" font-family="sans-serif">★</text></svg>`)
};

/**
 * ============================================================================
 * 【2. 5档棋盘尺寸配置（网页端保持原样 / 手机端竖屏适配）】
 * ============================================================================
 */
export const DESKTOP_DIFFICULTY_LEVELS = [
  { id: 0, name: '迷你', cols: 6, rows: 4, types: 6 }, // 24格
  { id: 1, name: '简单', cols: 8, rows: 6, types: 10 }, // 48格
  { id: 2, name: '标准', cols: 11, rows: 8, types: 12 }, // 88格
  { id: 3, name: '困难', cols: 14, rows: 9, types: 14 }, // 126格
  { id: 4, name: '炼狱', cols: 16, rows: 10, types: 16 }  // 160格
];

export const MOBILE_DIFFICULTY_LEVELS = [
  { id: 0, name: '迷你', cols: 6, rows: 4, types: 6 }, // 24格
  { id: 1, name: '简单', cols: 6, rows: 8, types: 10 }, // 48格
  { id: 2, name: '标准', cols: 8, rows: 11, types: 12 }, // 88格
  { id: 3, name: '困难', cols: 9, rows: 14, types: 14 }, // 126格
  { id: 4, name: '炼狱', cols: 10, rows: 16, types: 16 }  // 160格
];

export function isMobileViewport() {
  return window.innerWidth < 640 || (window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 768);
}

export function getActiveDifficultyLevels() {
  return isMobileViewport() ? MOBILE_DIFFICULTY_LEVELS : DESKTOP_DIFFICULTY_LEVELS;
}

export const DIFFICULTY_LEVELS = DESKTOP_DIFFICULTY_LEVELS;

/**
 * ============================================================================
 * 【3. 连连看核心游戏引擎与寻路算法】
 * ============================================================================
 */
export class StarryLianliankanGame {
  constructor() {
    this.levelIndex = 2; // 默认第3档：标准
    this.isMobileLayout = isMobileViewport();
    const initialLevels = getActiveDifficultyLevels();
    this.rows = initialLevels[this.levelIndex].rows;
    this.cols = initialLevels[this.levelIndex].cols;
    this.grid = [];
    this.selected = null;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.lastMatchTime = 0;
    this.remainingTiles = 0;
    this.elapsedSeconds = 0;
    this.timerInterval = null;
    this.isLocked = false;

    // DOM 引用
    this.boardContainer = document.getElementById('boardContainer');
    this.boardGrid = document.getElementById('boardGrid');
    this.fxCanvas = document.getElementById('fxCanvas');
    this.fxRenderer = new LightningFXRenderer(this.fxCanvas);

    this.bindEvents();
    this.startNewGame(this.levelIndex);
  }

  bindEvents() {
    // 5档难度切换
    document.querySelectorAll('#difficultyGroup button').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.level, 10);
        this.startNewGame(idx);
      });
    });

    // 提示、洗牌、重开、音效
    document.getElementById('btnHint').addEventListener('click', () => this.useHint());
    document.getElementById('btnShuffle').addEventListener('click', () => this.shuffleRemaining(true));
    document.getElementById('btnRestart').addEventListener('click', () => this.startNewGame(this.levelIndex));

    document.getElementById('btnSound').addEventListener('click', (e) => {
      soundFX.enabled = !soundFX.enabled;
      e.currentTarget.textContent = soundFX.enabled ? '🔊' : '🔇';
      this.showToast(soundFX.enabled ? '星际音效已开启' : '星际音效已静音');
    });

    // 胜利弹窗按钮
    document.getElementById('btnPlayAgain').addEventListener('click', () => {
      document.getElementById('victoryModal').classList.add('hidden');
      document.getElementById('victoryModal').classList.remove('flex');
      this.startNewGame(this.levelIndex);
    });

    document.getElementById('btnNextLevel').addEventListener('click', () => {
      document.getElementById('victoryModal').classList.add('hidden');
      document.getElementById('victoryModal').classList.remove('flex');
      const levels = getActiveDifficultyLevels();
      const nextIdx = (this.levelIndex + 1) % levels.length;
      this.startNewGame(nextIdx);
    });

    // 自定义图片资源弹窗控制
    const customModal = document.getElementById('customModal');
    document.getElementById('btnCustomAssets').addEventListener('click', () => {
      this.renderAssetPreview();
      customModal.classList.remove('hidden');
      customModal.classList.add('flex');
    });

    document.getElementById('closeCustomModal').addEventListener('click', () => {
      customModal.classList.add('hidden');
      customModal.classList.remove('flex');
    });

    customModal.addEventListener('click', (e) => {
      if (e.target === customModal) {
        customModal.classList.add('hidden');
        customModal.classList.remove('flex');
      }
    });

    // 本地批量上传图片替换方块
    document.getElementById('fileUploadInput').addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      if (files.length === 0) return;

      const newUrls = files.map(file => URL.createObjectURL(file));
      const filledImages = [];
      for (let i = 0; i < Math.max(16, newUrls.length); i++) {
        filledImages.push(newUrls[i % newUrls.length]);
      }
      TILE_CONFIG.images = filledImages;
      this.renderAssetPreview();
      this.startNewGame(this.levelIndex);
      this.showToast(`已成功导入 ${files.length} 张自定义图片并重新发牌！`);
      e.target.value = '';
    });

    // 恢复默认星空图标
    document.getElementById('btnResetAssets').addEventListener('click', () => {
      TILE_CONFIG.images = [...DEFAULT_SPACE_SVGS];
      this.renderAssetPreview();
      this.startNewGame(this.levelIndex);
      this.showToast('已恢复默认星空矢量图标库');
    });

    // 窗口尺寸变化时：跨端切换重开当前档位，同端缩放自适应棋盘
    window.addEventListener('resize', () => {
      const nextIsMobile = isMobileViewport();
      if (nextIsMobile !== this.isMobileLayout) {
        this.isMobileLayout = nextIsMobile;
        this.startNewGame(this.levelIndex);
      } else {
        this.adjustBoardSize();
      }
    });
  }

  renderAssetPreview() {
    const grid = document.getElementById('assetPreviewGrid');
    const label = document.getElementById('assetCountLabel');
    label.textContent = TILE_CONFIG.images.length;
    grid.innerHTML = '';

    TILE_CONFIG.images.forEach((src, index) => {
      const item = document.createElement('div');
      item.className = 'aspect-square rounded-lg bg-slate-900 border border-cyan-500/30 p-1.5 flex flex-col items-center justify-center relative';
      item.innerHTML = `
        <img src="${src}" onerror="this.src='${TILE_CONFIG.fallbackImage}'" class="w-full h-full object-contain" alt="图标${index + 1}" />
        <span class="absolute bottom-0.5 right-1 text-[9px] font-orbitron text-slate-400">#${index + 1}</span>
      `;
      grid.appendChild(item);
    });
  }

  showToast(msg) {
    const banner = document.getElementById('toastBanner');
    const text = document.getElementById('toastText');
    text.textContent = msg;
    banner.classList.remove('opacity-0', '-translate-y-3');
    banner.classList.add('opacity-100', 'translate-y-0');

    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      banner.classList.remove('opacity-100', 'translate-y-0');
      banner.classList.add('opacity-0', '-translate-y-3');
    }, 2100);
  }

  startNewGame(levelIdx) {
    this.isMobileLayout = isMobileViewport();
    const levels = getActiveDifficultyLevels();
    this.levelIndex = levelIdx;
    const cfg = levels[levelIdx];
    this.rows = cfg.rows;
    this.cols = cfg.cols;

    document.querySelectorAll('#difficultyGroup button').forEach(btn => {
      btn.classList.toggle('active-level', parseInt(btn.dataset.level, 10) === levelIdx);
    });

    this.selected = null;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.lastMatchTime = 0;
    this.elapsedSeconds = 0;
    this.isLocked = false;

    const totalCells = this.rows * this.cols;
    this.remainingTiles = totalCells;
    const pairCount = totalCells / 2;
    const availableTypes = Math.min(cfg.types, TILE_CONFIG.images.length);

    const pool = [];
    for (let i = 0; i < pairCount; i++) {
      const typeId = (i % availableTypes) + 1;
      pool.push(typeId, typeId);
    }

    this.fisherYatesShuffle(pool);

    this.grid = Array.from({ length: this.rows + 2 }, () => Array(this.cols + 2).fill(0));
    let idx = 0;
    for (let r = 1; r <= this.rows; r++) {
      for (let c = 1; c <= this.cols; c++) {
        this.grid[r][c] = pool[idx++];
      }
    }

    if (!this.findAnyValidPair()) {
      this.shuffleRemaining(false);
    }

    this.renderBoard();
    this.updateStatsUI();
    this.startTimer();
  }

  fisherYatesShuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }

  startTimer() {
    clearInterval(this.timerInterval);
    this.updateTimerDisplay();
    this.timerInterval = setInterval(() => {
      this.elapsedSeconds++;
      this.updateTimerDisplay();
    }, 1000);
  }

  updateTimerDisplay() {
    const mins = String(Math.floor(this.elapsedSeconds / 60)).padStart(2, '0');
    const secs = String(this.elapsedSeconds % 60).padStart(2, '0');
    document.getElementById('timerDisplay').textContent = `${mins}:${secs}`;
  }

  updateStatsUI() {
    document.getElementById('scoreDisplay').textContent = this.score;
    document.getElementById('comboDisplay').textContent = `x${this.combo}`;
    document.getElementById('remainDisplay').textContent = this.remainingTiles;
  }

  renderBoard() {
    this.boardGrid.innerHTML = '';
    this.boardGrid.style.gridTemplateColumns = `repeat(${this.cols}, 1fr)`;
    this.boardGrid.style.gridTemplateRows = `repeat(${this.rows}, 1fr)`;

    for (let r = 1; r <= this.rows; r++) {
      for (let c = 1; c <= this.cols; c++) {
        const val = this.grid[r][c];
        const cell = document.createElement('div');
        cell.className = 'tile-cell';
        cell.dataset.r = r;
        cell.dataset.c = c;

        if (val > 0) {
          const card = document.createElement('div');
          card.className = 'tile-card';
          if (this.selected && this.selected.r === r && this.selected.c === c) {
            card.classList.add('selected');
          }

          const img = document.createElement('img');
          const imgSrc = TILE_CONFIG.images[(val - 1) % TILE_CONFIG.images.length] || TILE_CONFIG.fallbackImage;
          img.src = imgSrc;
          img.alt = `星际节点-${val}`;
          img.onerror = () => { img.src = TILE_CONFIG.fallbackImage; };

          card.appendChild(img);
          card.addEventListener('click', () => this.handleTileClick(r, c));
          cell.appendChild(card);
        }

        this.boardGrid.appendChild(cell);
      }
    }
  }

  getCardElement(r, c) {
    return this.boardGrid.querySelector(`.tile-cell[data-r="${r}"][data-c="${c}"] .tile-card`);
  }

  handleTileClick(r, c) {
    if (this.isLocked || this.grid[r][c] === 0) return;

    this.boardGrid.querySelectorAll('.hint-highlight').forEach(el => el.classList.remove('hint-highlight'));

    if (!this.selected) {
      this.selected = { r, c };
      const card = this.getCardElement(r, c);
      if (card) card.classList.add('selected');
      soundFX.playSelect();
      return;
    }

    if (this.selected.r === r && this.selected.c === c) {
      const card = this.getCardElement(r, c);
      if (card) card.classList.remove('selected');
      this.selected = null;
      soundFX.playSelect();
      return;
    }

    const p1 = this.selected;
    const p2 = { r, c };

    if (this.grid[p1.r][p1.c] === this.grid[p2.r][p2.c]) {
      const path = this.findConnectingPath(p1, p2);
      if (path) {
        this.executeMatch(p1, p2, path);
        return;
      }
    }

    soundFX.playError();
    const prevCard = this.getCardElement(p1.r, p1.c);
    if (prevCard) prevCard.classList.remove('selected');

    this.selected = { r, c };
    const newCard = this.getCardElement(r, c);
    if (newCard) newCard.classList.add('selected');
  }

  gridToCanvasPixel(r, c) {
    const containerRect = this.boardContainer.getBoundingClientRect();
    const clampR = Math.min(Math.max(r, 1), this.rows);
    const clampC = Math.min(Math.max(c, 1), this.cols);
    const cellEl = this.boardGrid.querySelector(`.tile-cell[data-r="${clampR}"][data-c="${clampC}"]`);
  
    if (!cellEl) {
      return { x: containerRect.width / 2, y: containerRect.height / 2 };
    }
  
    const rect = cellEl.getBoundingClientRect();
    const centerX = rect.left - containerRect.left + rect.width / 2;
    const centerY = rect.top - containerRect.top + rect.height / 2;
  
    // 处理棋盘外围一圈空气墙（0 或 rows+1 / cols+1）
    const stepX = rect.width + 4;
    const stepY = rect.height + 4;
    const extraX = (c - clampC) * stepX;
    const extraY = (r - clampR) * stepY;
  
    return {
      x: centerX + extraX,
      y: centerY + extraY
    };
  }

  executeMatch(p1, p2, path) {
    this.isLocked = true;
    this.selected = null;

    const now = Date.now();
    if (now - this.lastMatchTime < 3500) {
      this.combo++;
    } else {
      this.combo = 1;
    }
    this.lastMatchTime = now;
    this.maxCombo = Math.max(this.maxCombo, this.combo);

    const gained = 100 + (this.combo - 1) * 25;
    this.score += gained;
    this.remainingTiles -= 2;
    this.updateStatsUI();

    soundFX.playLightningMatch(this.combo);
    const pixelPath = path.map(pt => this.gridToCanvasPixel(pt.r, pt.c));
    this.fxRenderer.triggerLightning(pixelPath);

    const card1 = this.getCardElement(p1.r, p1.c);
    const card2 = this.getCardElement(p2.r, p2.c);
    if (card1) { card1.classList.remove('selected'); card1.classList.add('eliminating'); }
    if (card2) { card2.classList.remove('selected'); card2.classList.add('eliminating'); }

    this.grid[p1.r][p1.c] = 0;
    this.grid[p2.r][p2.c] = 0;

    setTimeout(() => {
      const cell1 = this.boardGrid.querySelector(`.tile-cell[data-r="${p1.r}"][data-c="${p1.c}"]`);
      const cell2 = this.boardGrid.querySelector(`.tile-cell[data-r="${p2.r}"][data-c="${p2.c}"]`);
      if (cell1) cell1.innerHTML = '';
      if (cell2) cell2.innerHTML = '';

      this.isLocked = false;

      if (this.remainingTiles <= 0) {
        this.handleVictory();
        return;
      }

      if (!this.findAnyValidPair()) {
        this.showToast('⚡ 检测到星域能量闭锁（无解），自动启动星际重排！');
        setTimeout(() => this.shuffleRemaining(false), 450);
      }
    }, 280);
  }

  handleVictory() {
    clearInterval(this.timerInterval);
    soundFX.playVictory();
    document.getElementById('finalScore').textContent = this.score;
    document.getElementById('finalMaxCombo').textContent = `x${this.maxCombo}`;
    document.getElementById('finalTime').textContent = document.getElementById('timerDisplay').textContent;

    const modal = document.getElementById('victoryModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  isLineClear(p1, p2) {
    if (p1.r === p2.r) {
      const minC = Math.min(p1.c, p2.c);
      const maxC = Math.max(p1.c, p2.c);
      for (let c = minC + 1; c < maxC; c++) {
        if (this.grid[p1.r][c] !== 0) return false;
      }
      return true;
    }
    if (p1.c === p2.c) {
      const minR = Math.min(p1.r, p2.r);
      const maxR = Math.max(p1.r, p2.r);
      for (let r = minR + 1; r < maxR; r++) {
        if (this.grid[r][p1.c] !== 0) return false;
      }
      return true;
    }
    return false;
  }

  findConnectingPath(p1, p2) {
    if (p1.r === p2.r && p1.c === p2.c) return null;

    // 1. 0折直线连通
    if ((p1.r === p2.r || p1.c === p2.c) && this.isLineClear(p1, p2)) {
      return [p1, p2];
    }

    // 2. 1折连通
    const cornerA = { r: p1.r, c: p2.c };
    if (this.grid[cornerA.r][cornerA.c] === 0 && this.isLineClear(p1, cornerA) && this.isLineClear(cornerA, p2)) {
      return [p1, cornerA, p2];
    }

    const cornerB = { r: p2.r, c: p1.c };
    if (this.grid[cornerB.r][cornerB.c] === 0 && this.isLineClear(p1, cornerB) && this.isLineClear(cornerB, p2)) {
      return [p1, cornerB, p2];
    }

    // 3. 2折连通
    let bestPath = null;
    let minDistance = Infinity;

    const calcManhattan = (pts) => {
      let dist = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        dist += Math.abs(pts[i].r - pts[i + 1].r) + Math.abs(pts[i].c - pts[i + 1].c);
      }
      return dist;
    };

    const checkBridge = (mid1) => {
      const c1 = { r: mid1.r, c: p2.c };
      if (this.grid[c1.r][c1.c] === 0 && this.isLineClear(mid1, c1) && this.isLineClear(c1, p2)) {
        const candidate = [p1, mid1, c1, p2];
        const d = calcManhattan(candidate);
        if (d < minDistance) { minDistance = d; bestPath = candidate; }
      }
      const c2 = { r: p2.r, c: mid1.c };
      if (this.grid[c2.r][c2.c] === 0 && this.isLineClear(mid1, c2) && this.isLineClear(c2, p2)) {
        const candidate = [p1, mid1, c2, p2];
        const d = calcManhattan(candidate);
        if (d < minDistance) { minDistance = d; bestPath = candidate; }
      }
    };

    for (let r = p1.r - 1; r >= 0; r--) {
      if (this.grid[r][p1.c] !== 0) break;
      checkBridge({ r, c: p1.c });
    }
    for (let r = p1.r + 1; r <= this.rows + 1; r++) {
      if (this.grid[r][p1.c] !== 0) break;
      checkBridge({ r, c: p1.c });
    }
    for (let c = p1.c - 1; c >= 0; c--) {
      if (this.grid[p1.r][c] !== 0) break;
      checkBridge({ r: p1.r, c });
    }
    for (let c = p1.c + 1; c <= this.cols + 1; c++) {
      if (this.grid[p1.r][c] !== 0) break;
      checkBridge({ r: p1.r, c });
    }

    return bestPath;
  }

  findAnyValidPair() {
    const buckets = new Map();
    for (let r = 1; r <= this.rows; r++) {
      for (let c = 1; c <= this.cols; c++) {
        const val = this.grid[r][c];
        if (val > 0) {
          if (!buckets.has(val)) buckets.set(val, []);
          buckets.get(val).push({ r, c });
        }
      }
    }

    for (const coords of buckets.values()) {
      for (let i = 0; i < coords.length; i++) {
        for (let j = i + 1; j < coords.length; j++) {
          const path = this.findConnectingPath(coords[i], coords[j]);
          if (path) {
            return { p1: coords[i], p2: coords[j], path };
          }
        }
      }
    }
    return null;
  }

  useHint() {
    if (this.isLocked) return;
    const match = this.findAnyValidPair();
    if (!match) {
      this.shuffleRemaining(true);
      return;
    }

    soundFX.playUtility();
    this.boardGrid.querySelectorAll('.hint-highlight').forEach(el => el.classList.remove('hint-highlight'));

    const card1 = this.getCardElement(match.p1.r, match.p1.c);
    const card2 = this.getCardElement(match.p2.r, match.p2.c);
    if (card1) card1.classList.add('hint-highlight');
    if (card2) card2.classList.add('hint-highlight');

    const pixelPath = match.path.map(pt => this.gridToCanvasPixel(pt.r, pt.c));
    this.fxRenderer.triggerLightning(pixelPath);
  }

  shuffleRemaining(isManual = false) {
    if (this.isLocked || this.remainingTiles <= 0) return;

    const remainingValues = [];
    const positions = [];
    for (let r = 1; r <= this.rows; r++) {
      for (let c = 1; c <= this.cols; c++) {
        if (this.grid[r][c] > 0) {
          remainingValues.push(this.grid[r][c]);
          positions.push({ r, c });
        }
      }
    }

    let attempts = 0;
    do {
      this.fisherYatesShuffle(remainingValues);
      positions.forEach((pos, idx) => {
        this.grid[pos.r][pos.c] = remainingValues[idx];
      });
      attempts++;
    } while (!this.findAnyValidPair() && attempts < 30);

    this.selected = null;
    this.renderBoard();

    if (isManual) {
      soundFX.playUtility();
      this.showToast('🔀 星际空间已重新洗牌排列！');
    }
  }
}

// 启动入口
window.addEventListener('DOMContentLoaded', () => {
  const starfield = new StarfieldBackground(document.getElementById('starfieldCanvas'));
  starfield.render();

  window.game = new StarryLianliankanGame();
});