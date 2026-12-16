import { RetroSoundEngine } from './audio.js';
import { CANVAS_W, CANVAS_H, FORMATION_ROWS } from './config.js';
import { installRenderMethods } from './render.js';

    class GalaxianGame {
        constructor(canvas) {
            this.canvas = canvas;
            this.ctx = canvas.getContext('2d');
            this.sound = new RetroSoundEngine();

            // 持久化最高分
            this.highScore = parseInt(localStorage.getItem('galaxian_1200_highscore') || '5000', 10);
            this.score = 0;
            this.extraLifeAwarded = false;

            // 游戏状态机: 'TITLE' | 'STAGE_INTRO' | 'PLAYING' | 'PLAYER_DEAD' | 'GAME_OVER'
            this.state = 'TITLE';
            this.stateTimer = 0;
            this.paused = false;

            // 关卡与生命
            this.stage = 1;
            this.lives = 3;

            // 输入控制状态
            this.keys = { left: false, right: false, fire: false };
            this.mouseEnabled = true;
            this.mouseTargetX = null;
            this.mouseFiring = false;

            // 移动端全屏触控拖拽与自动射击状态
            this.touchControl = {
                active: false,
                identifier: null,
                startTouchX: 0,
                startPlayerX: CANVAS_W / 2,
                sensitivity: 1.25 // 触屏横向滑动跟手灵敏度（略大于1方便单手覆盖全屏）
            };
            this.isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

            // 星空背景粒子 (三层视差，模拟经典街机深空闪烁星点)
            this.stars = [];
            this.initStars();

            // 玩家实体
            this.player = {
                x: CANVAS_W / 2,
                y: CANVAS_H - 54,
                width: 48,
                height: 48,
                speed: 480,
                alive: true,
                invulnTimer: 0
            };

            // 单发子弹限制：屏幕同时只能存在1发玩家子弹！
            this.playerBullet = null;

            // 敌机列表 & 敌方子弹
            this.enemies = [];
            this.enemyBullets = [];

            // 编队全局运动参数
            this.formation = {
                centerX: CANVAS_W / 2,
                topY: 118,
                dir: 1,
                speed: 85,
                colSpacing: 74,
                animTimer: 0,
                animFrame: 0
            };

            // 俯冲攻击调度器
            this.diveScheduler = {
                timer: 1.5,
                interval: 2.4
            };

            // 特效：爆炸粒子与得分浮动文字
            this.particles = [];
            this.floatingTexts = [];

            // 绑定事件
            this.bindEvents();
        }

        initStars() {
            const starColors = ['#FFFFFF', '#FF4D6D', '#4CC9F0', '#FFD166', '#B5179E', '#80FFDB'];
            this.stars = [];
            for (let i = 0; i < 110; i++) {
                const layer = (i % 3) + 1;
                this.stars.push({
                    x: Math.random() * CANVAS_W,
                    y: Math.random() * CANVAS_H,
                    size: layer === 3 ? 3 : 2,
                    speed: layer * 42,
                    color: starColors[i % starColors.length],
                    blinkOffset: Math.random() * Math.PI * 2
                });
            }
        }

        bindEvents() {
            window.addEventListener('keydown', (e) => {
                this.sound.init();
                if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space'].includes(e.code)) {
                    e.preventDefault();
                }

                if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
                    this.keys.left = true;
                    this.mouseTargetX = null; // 键盘操作优先覆盖鼠标目标
                }
                if (e.code === 'ArrowRight' || e.code === 'KeyD') {
                    this.keys.right = true;
                    this.mouseTargetX = null;
                }
                if (e.code === 'Space' || e.code === 'KeyZ' || e.code === 'ArrowUp') {
                    if (this.state === 'TITLE' || this.state === 'GAME_OVER') {
                        this.startNewGame();
                    } else if (this.state === 'PLAYING' && !this.paused) {
                        this.tryFirePlayerBullet();
                    }
                }
                if (e.code === 'KeyP') {
                    this.togglePause();
                }
            });

            window.addEventListener('keyup', (e) => {
                if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.keys.left = false;
                if (e.code === 'ArrowRight' || e.code === 'KeyD') this.keys.right = false;
            });

            // 鼠标移动与点击控制（仅非触屏触发时响应）
            this.canvas.addEventListener('mousemove', (e) => {
                if (!this.mouseEnabled || this.touchControl.active) return;
                const rect = this.canvas.getBoundingClientRect();
                const scaleX = CANVAS_W / rect.width;
                this.mouseTargetX = (e.clientX - rect.left) * scaleX;
            });

            this.canvas.addEventListener('mousedown', (e) => {
                if (e.button !== 0 || this.touchControl.active) return;

                this.sound.init();

                if (this.state === 'TITLE' || this.state === 'GAME_OVER') {
                    this.startNewGame();
                } else if (this.state === 'PLAYING' && !this.paused && this.mouseEnabled) {
                    this.mouseFiring = true;
                    this.tryFirePlayerBullet();
                }
            });

            // 松开鼠标停止射击
            window.addEventListener('mouseup', (e) => {
                if (e.button === 0) {
                    this.mouseFiring = false;
                }
            });

            // 鼠标移出窗口也停止射击
            window.addEventListener('blur', () => {
                this.mouseFiring = false;
                this.touchControl.active = false;
                this.touchControl.identifier = null;
            });

            // ================= 移动端全屏触屏拖拽移动 + 按住自动射击 =================
            this.canvas.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.isTouchDevice = true;
                this.sound.init();

                if (e.changedTouches.length === 0) return;
                const touch = e.changedTouches[0];
                const rect = this.canvas.getBoundingClientRect();
                const scaleX = CANVAS_W / rect.width;

                this.touchControl.active = true;
                this.touchControl.identifier = touch.identifier;
                this.touchControl.startTouchX = (touch.clientX - rect.left) * scaleX;
                this.touchControl.startPlayerX = this.player.x;
                this.mouseTargetX = null; // 触屏模式禁用鼠标位置追踪，防止冲突

                if (this.state === 'TITLE' || this.state === 'GAME_OVER') {
                    this.startNewGame();
                    // 开局进入 STAGE_INTRO，保持按住即可在开战瞬间自动开火
                    this.touchControl.startPlayerX = CANVAS_W / 2;
                } else if (this.state === 'PLAYING' && !this.paused) {
                    this.tryFirePlayerBullet();
                }
            }, { passive: false });

            this.canvas.addEventListener('touchmove', (e) => {
                e.preventDefault();
                if (!this.touchControl.active) return;

                for (let i = 0; i < e.changedTouches.length; i++) {
                    const touch = e.changedTouches[i];
                    if (touch.identifier === this.touchControl.identifier) {
                        const rect = this.canvas.getBoundingClientRect();
                        const scaleX = CANVAS_W / rect.width;
                        const currentTouchX = (touch.clientX - rect.left) * scaleX;
                        const deltaX = (currentTouchX - this.touchControl.startTouchX) * this.touchControl.sensitivity;

                        const minX = 56;
                        const maxX = CANVAS_W - 56;
                        const nextX = Math.max(minX, Math.min(maxX, this.touchControl.startPlayerX + deltaX));
                        this.player.x = nextX;

                        // 当战机抵达左右边缘后继续同向滑动时，动态更新锚点，保证反向滑动立刻响应无死区
                        if (nextX === minX || nextX === maxX) {
                            this.touchControl.startTouchX = currentTouchX;
                            this.touchControl.startPlayerX = nextX;
                        }
                        break;
                    }
                }
            }, { passive: false });

            const endTouch = (e) => {
                for (let i = 0; i < e.changedTouches.length; i++) {
                    const touch = e.changedTouches[i];
                    if (touch.identifier === this.touchControl.identifier) {
                        this.touchControl.active = false;
                        this.touchControl.identifier = null;
                        break;
                    }
                }
            };

            this.canvas.addEventListener('touchend', endTouch, { passive: false });
            this.canvas.addEventListener('touchcancel', endTouch, { passive: false });
        }

        togglePause() {
            if (this.state === 'PLAYING' || this.state === 'STAGE_INTRO') {
                this.paused = !this.paused;
                const btn = document.getElementById('btn-pause');
                if (btn) btn.classList.toggle('active', this.paused);
            }
        }

        // 开始新游戏
        startNewGame() {
            this.sound.init();
            this.score = 0;
            this.stage = 1;
            this.lives = 3;
            this.extraLifeAwarded = false;
            this.paused = false;
            this.player.x = CANVAS_W / 2;
            this.player.alive = true;
            this.player.invulnTimer = 0;
            this.playerBullet = null;
            this.enemyBullets = [];
            this.particles = [];
            this.floatingTexts = [];

            this.setupStage(this.stage);
            this.state = 'STAGE_INTRO';
            this.stateTimer = 1.6;
            this.sound.playFanfare('start');
        }

        // 构建当前关卡的6行敌机编队与难度曲线
        setupStage(stageNum) {
            this.enemies = [];
            this.enemyBullets = [];
            this.playerBullet = null;

            this.formation.centerX = CANVAS_W / 2;
            this.formation.topY = 118;
            this.formation.dir = 1;
            // 编队左右移动速度随关卡递增
            this.formation.speed = Math.min(210, 82 + (stageNum - 1) * 14);

            // 俯冲频率随关卡加快
            this.diveScheduler.interval = Math.max(0.85, 2.35 - (stageNum - 1) * 0.18);
            this.diveScheduler.timer = 1.0;

            let idCounter = 1;
            FORMATION_ROWS.forEach((rowCfg, rowIndex) => {
                const totalWidth = (rowCfg.count - 1) * this.formation.colSpacing;
                const startOffsetX = -totalWidth / 2;

                for (let i = 0; i < rowCfg.count; i++) {
                    const homeOffsetX = startOffsetX + i * this.formation.colSpacing;
                    const homeOffsetY = rowCfg.yOffset;

                    this.enemies.push({
                        id: idCounter++,
                        row: rowIndex,
                        col: i,
                        type: rowCfg.type,
                        baseScore: rowCfg.baseScore,
                        diveScore: rowCfg.diveScore,
                        homeOffsetX,
                        homeOffsetY,
                        x: this.formation.centerX + homeOffsetX,
                        y: this.formation.topY + homeOffsetY,
                        angle: 0, // 0 = 朝上（编队待机姿态），Math.PI = 朝下
                        state: 'FORMATION', // 'FORMATION' | 'DIVING' | 'RETURNING'
                        diveData: null,
                        alive: true,
                        escortGroupId: null,
                        escortCountAtLaunch: 0
                    });
                }
            });
        }

        // 添加分数并检查 10,000 分奖命机制
        addScore(pts, popupX = null, popupY = null, highlight = false) {
            this.score += pts;
            if (this.score > this.highScore) {
                this.highScore = this.score;
                localStorage.setItem('galaxian_1200_highscore', String(this.highScore));
            }
            if (!this.extraLifeAwarded && this.score >= 10000) {
                this.extraLifeAwarded = true;
                this.lives = Math.min(5, this.lives + 1);
                this.sound.playFanfare('extraLife');
                this.floatingTexts.push({
                    x: this.player.x,
                    y: this.player.y - 40,
                    text: '1UP!',
                    color: '#39FF14',
                    timer: 1.4
                });
            }
            if (popupX !== null && popupY !== null) {
                this.floatingTexts.push({
                    x: popupX,
                    y: popupY,
                    text: String(pts),
                    color: highlight ? '#FFD700' : '#00F0FF',
                    timer: 0.95
                });
            }
        }

        // 玩家发射子弹（严格遵循单发机制：屏幕中只能存在1发）
        tryFirePlayerBullet() {
            if (!this.player.alive) return;
            if (this.playerBullet !== null) return; // 未命中或未飞出屏幕，无法发射下一发

            this.playerBullet = {
                x: this.player.x,
                y: this.player.y - 26,
                width: 4,
                height: 16,
                speed: 1080
            };
            this.sound.playLaser();
        }

        // 发起一次经典贝塞尔曲线俯冲攻击（含旗舰护卫协同机制）
        triggerDiveAttack() {
            const available = this.enemies.filter(e => e.alive && e.state === 'FORMATION');
            if (available.length === 0) return;

            // 随机挑选主攻手（优先边缘或随机挑选）
            const leader = available[Math.floor(Math.random() * available.length)];
            const group = [leader];

            // 若选中的是顶层旗舰 (Flagship)，则召唤相邻的 1~2 架红色护卫机协同俯冲！
            let escortCount = 0;
            if (leader.type === 'flagship') {
                const redCandidates = available.filter(e => e.type === 'red');
                // 按与旗舰的水平距离排序，挑选最近的 1~2 架红机
                redCandidates.sort((a, b) => Math.abs(a.x - leader.x) - Math.abs(b.x - leader.x));
                const maxEscorts = Math.min(2, redCandidates.length);
                for (let i = 0; i < maxEscorts; i++) {
                    group.push(redCandidates[i]);
                    escortCount++;
                }
            }

            const groupId = Date.now() + Math.random();
            // 决定向左侧还是右侧做优雅的侧上方 U-turn 翻转
            const turnDir = leader.x < CANVAS_W / 2 ? -1 : 1;
            const targetPlayerX = this.player.alive ? this.player.x : CANVAS_W / 2;

            // 旗舰协同俯冲加分表：带0护卫=150，带1护卫=300，带2护卫全灭=800
            let flagshipBonus = 150;
            if (leader.type === 'flagship') {
                if (escortCount === 1) flagshipBonus = 300;
                if (escortCount === 2) flagshipBonus = 800;
            }

            group.forEach((enemy, idx) => {
                const offsetX = enemy.x - leader.x;
                const offsetY = enemy.y - leader.y;

                // 三次贝塞尔曲线控制点，模拟 Galaxian 经典的先向上外侧弧形翻滚、再直扑玩家
                const p0 = { x: enemy.x, y: enemy.y };
                const p1 = {
                    x: enemy.x + turnDir * 145,
                    y: enemy.y - 85
                };
                const p2 = {
                    x: Math.max(80, Math.min(CANVAS_W - 80, targetPlayerX + offsetX * 0.8 + turnDir * 90)),
                    y: CANVAS_H * 0.56 + offsetY
                };
                const p3 = {
                    x: Math.max(60, Math.min(CANVAS_W - 60, targetPlayerX + offsetX * 0.9 + (Math.random() - 0.5) * 120)),
                    y: CANVAS_H + 55
                };

                const diveDuration = Math.max(2.1, 3.15 - (this.stage - 1) * 0.12);

                enemy.state = 'DIVING';
                enemy.escortGroupId = groupId;
                enemy.escortCountAtLaunch = escortCount;
                if (enemy.type === 'flagship') {
                    enemy.currentDiveBonus = flagshipBonus;
                }

                // 设定俯冲途中的连续开火时间点（通常2~3发）
                const fireSchedule = [0.34, 0.52];
                if (this.stage >= 2 || enemy.type === 'flagship') {
                    fireSchedule.push(0.68);
                }

                enemy.diveData = {
                    t: 0,
                    duration: diveDuration,
                    p0, p1, p2, p3,
                    fireSchedule,
                    firedCount: 0
                };
            });

            this.sound.playDiveSiren();
        }

        // 三次贝塞尔曲线求值
        evalCubicBezier(p0, p1, p2, p3, t) {
            const u = 1 - t;
            const tt = t * t;
            const uu = u * u;
            const uuu = uu * u;
            const ttt = tt * t;

            return {
                x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
                y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y
            };
        }

        // 敌机发射激光弹
        spawnEnemyBullet(enemy) {
            if (!this.player.alive && this.state !== 'PLAYING') return;
            const bulletSpeed = Math.min(540, 310 + (this.stage - 1) * 28);
            // 带有轻微追踪玩家方向的横向分量（还原街机敌弹略微斜射的特性）
            const dx = (this.player.x - enemy.x);
            const vx = Math.max(-135, Math.min(135, dx * 0.35));

            this.enemyBullets.push({
                x: enemy.x,
                y: enemy.y + 18,
                vx: vx,
                vy: bulletSpeed,
                width: 4,
                height: 14
            });
        }

        // 生成像素爆炸粒子群
        createExplosion(x, y, colors, count = 26) {
            for (let i = 0; i < count; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 50 + Math.random() * 260;
                this.particles.push({
                    x,
                    y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    size: Math.random() < 0.5 ? 4 : 6,
                    color: colors[i % colors.length],
                    life: 0.35 + Math.random() * 0.45,
                    maxLife: 0.8
                });
            }
        }

        // ========================================================================
        // 4. 主逻辑更新循环 (Fixed/Delta Time)
        // ========================================================================
        update(dt) {
            if (this.paused) return;

            // 1. 更新星空滚动
            this.stars.forEach(s => {
                s.y += s.speed * dt;
                if (s.y > CANVAS_H) {
                    s.y = 0;
                    s.x = Math.random() * CANVAS_W;
                }
            });

            // 2. 更新粒子与浮动得分
            for (let i = this.particles.length - 1; i >= 0; i--) {
                const p = this.particles[i];
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.life -= dt;
                if (p.life <= 0) this.particles.splice(i, 1);
            }

            for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
                const ft = this.floatingTexts[i];
                ft.y -= 38 * dt;
                ft.timer -= dt;
                if (ft.timer <= 0) this.floatingTexts.splice(i, 1);
            }

            // 标题界面仅维持背景动画
            if (this.state === 'TITLE' || this.state === 'GAME_OVER') {
                return;
            }

            // 关卡开场提示倒计时
            if (this.state === 'STAGE_INTRO') {
                this.stateTimer -= dt;
                this.updateFormationMotion(dt);
                if (this.stateTimer <= 0) {
                    this.state = 'PLAYING';
                }
                return;
            }

            // 玩家被击毁后的重生等待期
            if (this.state === 'PLAYER_DEAD') {
                this.stateTimer -= dt;
                this.updateFormationMotion(dt);
                this.updateEnemies(dt, false); // 俯冲中的敌机继续完成俯冲归队，但不再发起新俯冲
                this.updateEnemyBullets(dt);

                if (this.stateTimer <= 0) {
                    if (this.lives > 0) {
                        this.player.alive = true;
                        this.player.x = CANVAS_W / 2;
                        this.player.invulnTimer = 2.0; // 重生后2秒无敌闪烁保护
                        this.enemyBullets = [];
                        // 若玩家手指仍按在屏幕上，同步更新触屏基准位置防止瞬移
                        if (this.touchControl.active) {
                            this.touchControl.startPlayerX = this.player.x;
                        }
                        this.state = 'PLAYING';
                    } else {
                        this.state = 'GAME_OVER';
                    }
                }
                return;
            }

            // ================= PLAYING 正式战斗状态 =================
            const aliveEnemies = this.enemies.filter(e => e.alive);
            // 检查是否全灭过关
            if (aliveEnemies.length === 0) {
                this.stage++;
                this.setupStage(this.stage);
                this.state = 'STAGE_INTRO';
                this.stateTimer = 1.6;
                this.sound.playFanfare('stageClear');
                return;
            }

            // 更新背景心跳低音节奏
            this.sound.updateBackgroundPulse(dt, aliveEnemies.length / 46, true);

            // 更新玩家移动
            this.updatePlayer(dt);

            // 按住鼠标左键或触屏按住屏幕时持续自动射击
            if (!this.paused && ((this.mouseFiring && this.mouseEnabled) || this.touchControl.active)) {
                this.tryFirePlayerBullet();
            }

            // 更新玩家单发子弹
            this.updatePlayerBullet(dt);

            // 更新敌机编队左右摆动与翅膀扇动
            this.updateFormationMotion(dt);

            // 调度新的俯冲攻击
            this.diveScheduler.timer -= dt;
            if (this.diveScheduler.timer <= 0) {
                const maxConcurrentDivers = Math.min(7, 3 + Math.floor(this.stage * 0.8));
                const currentDivers = aliveEnemies.filter(e => e.state !== 'FORMATION').length;
                if (currentDivers < maxConcurrentDivers) {
                    this.triggerDiveAttack();
                }
                this.diveScheduler.timer = this.diveScheduler.interval * (0.8 + Math.random() * 0.4);
            }

            // 更新所有敌机状态
            this.updateEnemies(dt, true);

            // 更新敌方子弹与碰撞检测
            this.updateEnemyBullets(dt);
        }

        updatePlayer(dt) {
            if (!this.player.alive) return;
            if (this.player.invulnTimer > 0) {
                this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
            }

            const minX = 56;
            const maxX = CANVAS_W - 56;

            // 触屏拖拽时，坐标已在 touchmove 中实时响应跟手更新
            if (this.touchControl.active) {
                this.player.x = Math.max(minX, Math.min(maxX, this.player.x));
                return;
            }

            if (this.keys.left) {
                this.player.x -= this.player.speed * dt;
            } else if (this.keys.right) {
                this.player.x += this.player.speed * dt;
            } else if (this.mouseEnabled && this.mouseTargetX !== null) {
                const diff = this.mouseTargetX - this.player.x;
                const maxStep = this.player.speed * 1.45 * dt;
                if (Math.abs(diff) <= maxStep) {
                    this.player.x = this.mouseTargetX;
                } else {
                    this.player.x += Math.sign(diff) * maxStep;
                }
            }

            this.player.x = Math.max(minX, Math.min(maxX, this.player.x));
        }

        updatePlayerBullet(dt) {
            if (!this.playerBullet) return;
            this.playerBullet.y -= this.playerBullet.speed * dt;

            // 飞出顶部边界则销毁，允许玩家发射下一发
            if (this.playerBullet.y < 52) {
                this.playerBullet = null;
                return;
            }

            // 检测与敌机碰撞
            for (const enemy of this.enemies) {
                if (!enemy.alive) continue;
                const dx = Math.abs(this.playerBullet.x - enemy.x);
                const dy = Math.abs(this.playerBullet.y - enemy.y);

                if (dx < 22 && dy < 20) {
                    // 命中敌机！
                    enemy.alive = false;
                    this.playerBullet = null;

                    // 计算得分：编队内基础分 vs 俯冲双倍/旗舰协同高分
                    let earned = enemy.baseScore;
                    let isHigh = false;
                    if (enemy.state !== 'FORMATION') {
                        isHigh = true;
                        if (enemy.type === 'flagship') {
                            earned = enemy.currentDiveBonus || 150;
                        } else {
                            earned = enemy.diveScore;
                        }
                    }

                    this.addScore(earned, enemy.x, enemy.y, isHigh);
                    this.sound.playEnemyExplosion(enemy.type === 'flagship');

                    const boomColors = enemy.type === 'flagship'
                        ? ['#FFD700', '#FF2442', '#FFFFFF']
                        : enemy.type === 'red'
                        ? ['#FF2442', '#FFD700', '#FFFFFF']
                        : ['#00F0FF', '#D946EF', '#FFFFFF'];

                    this.createExplosion(enemy.x, enemy.y, boomColors, enemy.type === 'flagship' ? 36 : 24);
                    break;
                }
            }
        }

        updateFormationMotion(dt) {
            // 翅膀两帧律动动画
            this.formation.animTimer += dt;
            if (this.formation.animTimer >= 0.32) {
                this.formation.animTimer = 0;
                this.formation.animFrame = 1 - this.formation.animFrame;
            }

            // 编队整体左右平移
            this.formation.centerX += this.formation.dir * this.formation.speed * dt;
            const halfSpan = (9 * this.formation.colSpacing) / 2 + 54;
            if (this.formation.centerX + halfSpan > CANVAS_W - 24) {
                this.formation.centerX = CANVAS_W - 24 - halfSpan;
                this.formation.dir = -1;
            } else if (this.formation.centerX - halfSpan < 24) {
                this.formation.centerX = 24 + halfSpan;
                this.formation.dir = 1;
            }
        }

        updateEnemies(dt, canShoot) {
            for (const enemy of this.enemies) {
                if (!enemy.alive) continue;

                const targetHomeX = this.formation.centerX + enemy.homeOffsetX;
                const targetHomeY = this.formation.topY + enemy.homeOffsetY;

                if (enemy.state === 'FORMATION') {
                    enemy.x = targetHomeX;
                    enemy.y = targetHomeY;
                    enemy.angle = 0;
                } else if (enemy.state === 'DIVING') {
                    const d = enemy.diveData;
                    const prevX = enemy.x;
                    const prevY = enemy.y;

                    d.t += dt / d.duration;
                    const clampedT = Math.min(1, d.t);
                    const pos = this.evalCubicBezier(d.p0, d.p1, d.p2, d.p3, clampedT);
                    enemy.x = pos.x;
                    enemy.y = pos.y;

                    // 计算切线方向让敌机机头平滑朝向飞行方向
                    const vx = enemy.x - prevX;
                    const vy = enemy.y - prevY;
                    if (Math.hypot(vx, vy) > 0.01) {
                        // 默认精灵朝上(angle=0)，atan2(vy, vx) + PI/2 将朝向对齐速度矢量
                        enemy.angle = Math.atan2(vy, vx) + Math.PI / 2;
                    }

                    // 俯冲途中发射激光弹
                    if (canShoot && d.firedCount < d.fireSchedule.length) {
                        if (clampedT >= d.fireSchedule[d.firedCount]) {
                            d.firedCount++;
                            this.spawnEnemyBullet(enemy);
                        }
                    }

                    // 检测敌机与玩家机体直接撞击
                    if (this.player.alive && this.player.invulnTimer <= 0) {
                        if (Math.hypot(enemy.x - this.player.x, enemy.y - this.player.y) < 34) {
                            enemy.alive = false;
                            this.createExplosion(enemy.x, enemy.y, ['#FF2442', '#FFD700', '#FFFFFF'], 24);
                            this.killPlayer();
                            continue;
                        }
                    }

                    // 俯冲穿过屏幕底部后，从顶部重新出现并平滑归队
                    if (d.t >= 1 || enemy.y > CANVAS_H + 35) {
                        enemy.state = 'RETURNING';
                        enemy.y = 56;
                        enemy.x = targetHomeX + (Math.random() - 0.5) * 60;
                    }
                } else if (enemy.state === 'RETURNING') {
                    const dx = targetHomeX - enemy.x;
                    const dy = targetHomeY - enemy.y;
                    const dist = Math.hypot(dx, dy);
                    const returnSpeed = 320;

                    if (dist < 10) {
                        enemy.state = 'FORMATION';
                        enemy.x = targetHomeX;
                        enemy.y = targetHomeY;
                        enemy.angle = 0;
                    } else {
                        enemy.x += (dx / dist) * returnSpeed * dt;
                        enemy.y += (dy / dist) * returnSpeed * dt;
                        enemy.angle = Math.atan2(dy, dx) + Math.PI / 2;
                    }
                }
            }
        }

        updateEnemyBullets(dt) {
            for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
                const b = this.enemyBullets[i];
                b.x += b.vx * dt;
                b.y += b.vy * dt;

                if (b.y > CANVAS_H + 20 || b.x < 0 || b.x > CANVAS_W) {
                    this.enemyBullets.splice(i, 1);
                    continue;
                }

                // 命中玩家判定
                if (this.player.alive && this.player.invulnTimer <= 0) {
                    if (Math.abs(b.x - this.player.x) < 18 && Math.abs(b.y - this.player.y) < 20) {
                        this.enemyBullets.splice(i, 1);
                        this.killPlayer();
                        break;
                    }
                }
            }
        }

        killPlayer() {
            this.player.alive = false;
            this.playerBullet = null;
            this.lives--;
            this.sound.playPlayerExplosion();
            this.createExplosion(this.player.x, this.player.y, ['#FFFFFF', '#FF2442', '#FFD700', '#00F0FF'], 55);
            this.state = 'PLAYER_DEAD';
            this.stateTimer = 2.0;
        }

        // ========================================================================
        // 5. 高清像素矩阵渲染管线 (1200x800)
        // ========================================================================


installRenderMethods(GalaxianGame);
export { GalaxianGame };
