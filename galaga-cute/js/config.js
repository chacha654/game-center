/**
 * ============================================================================
 * GALAGA - 游戏常量、数值配置与关卡编排模块
 * 说明：游戏固定以 60 FPS 运行，所有标注“帧数”的参数均可按【60帧 = 1秒】换算。
 * ============================================================================
 */

// ==================== 1. 基础画布与帧率常量 ====================
export const W = 480;               // 逻辑画布宽度（px），影响所有水平边界、阵型居中与触屏坐标映射
export const H = 640;               // 逻辑画布高度（px），影响玩家出生高度、俯冲终点与光束长度
export const FPS_INTERVAL = 1000 / 60; // 目标帧间隔（约 16.67ms，即 60 FPS）

// 游戏有限状态机枚举（控制主循环在不同阶段的流程切换）
export const GAME_STATE = {
    TITLE: 'TITLE',                 // 标题开始界面（展示得分表，等待按开火键开始）
    STAGE_INTRO: 'STAGE_INTRO',     // 关卡开场提示阶段（显示 STAGE X / PLAYER 1 READY）
    PLAYING: 'PLAYING',             // 正常战斗游玩阶段
    CAPTURED_SEQ: 'CAPTURED_SEQ',   // 演出过场：玩家战机被牵引光束吸入 Boss 顶部
    RESCUE_SEQ: 'RESCUE_SEQ',       // 演出过场：击毁俯冲 Boss 后，被俘战机飞向玩家合体
    STAGE_CLEAR: 'STAGE_CLEAR',     // 关卡结算阶段（奖励关会在此显示命中数与奖励分）
    GAME_OVER: 'GAME_OVER'          // 游戏结束画面
};

// ==================== 2. 核心玩法与手感数值配置 ====================
export const GAME_CONFIG = {
    // --- 全局规则 ---
    initialLives: 3,                // 开局总生命数（1架场上操控 + 底部显示2架备用）
    extraLifeScores: [20000, 50000, 100000, 200000, 500000], // 多档奖命分数线
    defaultHighScore: 30000,        // 首次游玩（无本地存档时）显示的默认最高分
    highScoreStorageKey: 'galaga_highscore', // localStorage 最高分存档键名

    // --- 玩家战机手感与火力 ---
    player: {
        y: H - 64,                  // 玩家战机在屏幕底部的固定垂直坐标
        speed: 4.3,                 // 键盘/虚拟按键左右移动速度（px/帧），调大更灵活，调小更稳健
        bulletSpeed: -14.5,         // 玩家子弹向上飞行速度（px/帧，负数代表向上），绝对值越大弹道越快
        singleMaxBullets: 2,        // 单机状态同屏最大子弹数（经典街机限制：打空或命中前不能连发第3发）
        dualMaxBullets: 4,          // 双机合体状态同屏最大子弹数（即左右两机各最多2发，共2轮齐射）
        bulletCapMilestones: [80000, 160000], // 分数达到这些阈值时，同屏最大子弹数各 +1
        dualOffsetX: 17,            // 双机合体后，左右两架战机相对中心点的水平偏移距离（px）
        respawnFrames: 110,         // 被击毁后的复活等待帧数（约 1.83 秒）
        capturedRespawnFrames: 60,  // 战机被 Boss 俘虏后，下一架备用机登场的等待帧数（1 秒）
        initialInvulnFrames: 120,   // 开局第一关入场时的无敌保护帧数（2 秒，无敌期间战机会闪烁）
        respawnInvulnFrames: 150,   // 阵亡复活后的无敌保护帧数（2.5 秒）
        dualHitInvulnFrames: 140,   // 双机状态下中弹损失一侧战机后的无敌保护帧数（约 2.33 秒）
        mergeInvulnFrames: 90       // 双机合体成功瞬间的无敌保护帧数（1.5 秒）
    },

    // --- 顶部敌机编队阵型与律动 ---
    formation: {
        startX: 72,                 // 阵型最左侧（第 0 列）基准 X 坐标
        colGap: 37,                 // 阵型相邻两列的水平间距（px）
        startY: 86,                 // 阵型最顶部（第 0 行 Boss 排）基准 Y 坐标
        rowGap: 32,                 // 阵型相邻两行的垂直间距（px）
        swayAmp: 24,                // 阵型整体左右往复摆动的最大幅度（px）
        swayFreq: 0.025,            // 阵型左右摆动速度（数值越大左右晃动越快）
        breathAmp: 4,               // 阵型呼吸扩张/收缩的幅度（px）
        breathFreq: 0.05            // 阵型呼吸律动频率
    },

    // --- 敌机属性与得分表 ---
    enemyTypes: {
        bee: {                      // 小黄蜂（前排杂兵）
            hp: 1,                  // 生命值（1发子弹击毁）
            formationScore: 50,     // 停留在顶部阵型中被击毁的得分
            divingScore: 100,       // 在俯冲攻击过程中被击毁的得分（双倍）
            color: '#FFE066'        // 击毁后飘字得分的颜色
        },
        butterfly: {                // 粉红蝴蝶（中排护卫）
            hp: 1,
            formationScore: 80,
            divingScore: 160,
            color: '#FF8BB8'
        },
        boss: {                     // 萌系小怪兽 Boss（顶排首领）
            hp: 2,                  // 生命值（2血：第1发击中从绿色变成蓝色，第2发击毁）
            formationScore: 150,
            divingScore: 800,       // 俯冲时击毁高额得分（也是解救被俘战机的关键时机）
            color: '#8CEEFF'
        }
    },

    // --- 敌机飞行与子弹速度配置 ---
    enemyMovement: {
        enterBaseSpeed: 0.010,          // 常规关入场基础速度（每帧贝塞尔进度增量）
        enterStageStep: 0.001,          // 每提升1关增加的入场速度
        enterMaxBonus: 0.020,           // 随关卡提升的入场速度最大额外增量
        challengeEnterSpeed: 0.008,     // 奖励关入场/巡游速度
        diveBaseSpeed: 0.008,          // 常规俯冲攻击基础速度（每帧贝塞尔进度增量）
        diveStageStep: 0.001,          // 每提升1关增加的俯冲速度
        diveMaxBonus: 0.008,            // 随关卡提升的俯冲速度最大额外增量
        tractorDiveSpeed: 0.010,        // Boss 释放牵引光束时的俯冲速度
        returnSpeed: 3.0,               // 俯冲结束后直线飞回顶部阵型的归队速度（px/帧）
        formationLerp: 0.15,            // 在顶部阵型中跟随左右摆动/呼吸的平滑插值系数（0~1）
        bulletBaseSpeed: 3.0,           // 敌机俯冲发射子弹的基础速度（px/帧）
        bulletStageStep: 0.25,          // 每提升1关增加的敌机子弹速度
        bulletMaxBonus: 2.0,             // 随关卡提升的敌机子弹最大额外速度增量

        midDiveMinStage: 10,            // 从第几关开始允许入场中途转俯冲
        midDiveProgress: 0.62,          // 入场贝塞尔进度阈值（配合下方高度阈值使用）
        midDiveMinYRatio: 0.50,         // 敌机 Y 坐标达到画布高度的该比例（如 0.58 ≈ 屏幕中下部靠底）才允许触发
        midDiveBaseChance: 0.18,        // 第 10 关时的基础触发概率（0~1）
        midDiveStageStep: 0.02,         // 第 10 关之后每升 1 关增加的概率
        midDiveMaxChance: 0.45,         // 入场中途转俯冲的最大概率上限
        midDiveSpeedMultiplier: 2,   // 中途贝塞尔俯冲速度 = 当前入场速度 × 该倍率（可调快/慢）
    },

    // --- 奖励关 (Challenging Stage) 规则 ---
    challenge: {
        interval: 3,                // 奖励关出现频率：每隔几关出现一次（3 表示第 3、6、9... 关）
        totalEnemies: 40,           // 奖励关总计飞过的敌机数量（5波 × 8只）
        hitScore: 100,              // 奖励关每击落一只敌机的基础得分
        perfectBonus: 10000         // 奖励关 40 只全灭（PERFECT）时的额外大奖分数
    },

    // --- Boss 牵引光束捕获机制 ---
    tractorBeam: {
        triggerChance: 0.45,        // 当满足条件（单机且无被俘机）时，俯冲挑选 Boss 释放光束的概率（0~1）
        durationFrames: 155,        // 牵引光束持续开启的帧数（约 2.58 秒），调大更容易被吸或更容易打断
        captureHalfWidth: 34,       // 光束有效捕获的水平半宽判定范围（px），调大更容易吸住玩家
        dockOffsetY: -26            // 捕获成功后，被俘战机停靠在 Boss 头顶的垂直偏移量（px）
    },

    // --- 解救合体奖励 ---
    rescue: {
        mergeScore: 1000            // 击毁俯冲 Boss 并成功完成双机合体时的额外奖励分
    },

    // --- 调试可视化开关 ---
    debug: {
        showBezierPoints: false      // 是否在屏幕上显示入场贝塞尔曲线关键点（P0~P3）
    }
};

/**
 * 创建单个敌机实体及其入场贝塞尔飞行路径
 * @param {string} type 敌机类型 ('boss' | 'butterfly' | 'bee')
 * @param {number} hp 初始血量
 * @param {number} homeX 归队后的阵型目标 X 坐标
 * @param {number} homeY 归队后的阵型目标 Y 坐标
 * @param {boolean} fromLeft 是否从屏幕左侧入场（false 则从右侧入场）
 * @param {number} stage 当前关卡数（影响入场飞行速度）
 * @param {boolean} isChallenge 是否为奖励关敌机（奖励关不归队，飞完轨迹直接飞出屏幕）
 * @param {number} challengeWave 奖励关波次索引（0~4，用于错开各波入场高度）
 */
// ==================== 3. 关卡判断与敌机编队生成器 ====================

/** 判断当前关卡是否为奖励关 */
export function isChallengeStage(stg) {
    return stg % GAME_CONFIG.challenge.interval === 0;
}

/**
 * 6 套两段式入场贝塞尔轨迹索引说明（每条 7 个点：P0~P2 为第一段，P3 为衔接点，P4~P6 为第二段）：
 * 0: 上方左边 | 1: 上方右边 | 2: 左边上方 | 3: 左边下方 | 4: 右边上方 | 5: 右边下方
 */

/**
 * 普通关卡 6 条两段式贝塞尔曲线（P6 归位至 homeX, homeY）
 */
const NORMAL_ENTRY_PATTERNS = [
    // 0. 上方左边：顶边偏左 -> 右下绕大弧(P3) -> 左下兜底再向上归位(P6)
    (homeX, homeY) => [
        { x: W * 0.24, y: -28 },
        { x: W * 0.84, y: H * 0.18 },
        { x: W * 0.86, y: H * 0.48 },
        { x: W * 0.54, y: H * 0.62 },
        { x: W * 0.16, y: H * 0.72 },
        { x: W * 0.18, y: H * 0.34 },
        { x: homeX, y: homeY }
    ],
    // 1. 上方右边：顶边偏右 -> 左下绕大弧(P3) -> 右下兜底再向上归位(P6)
    (homeX, homeY) => [
        { x: W * 0.76, y: -28 },
        { x: W * 0.16, y: H * 0.18 },
        { x: W * 0.14, y: H * 0.48 },
        { x: W * 0.46, y: H * 0.62 },
        { x: W * 0.84, y: H * 0.72 },
        { x: W * 0.82, y: H * 0.34 },
        { x: homeX, y: homeY }
    ],
    // 2. 左边上方：左侧上部切入 -> 右下深潜(P3) -> 左侧回旋再归位(P6)
    (homeX, homeY) => [
        { x: -28, y: H * 0.18 },
        { x: W * 0.56, y: H * 0.20 },
        { x: W * 0.84, y: H * 0.42 },
        { x: W * 0.56, y: H * 0.68 },
        { x: W * 0.20, y: H * 0.66 },
        { x: W * 0.24, y: H * 0.30 },
        { x: homeX, y: homeY }
    ],
    // 3. 左边下方：左侧下部切入 -> 中场盘旋上升(P3) -> 上方绕弧归位(P6)
    (homeX, homeY) => [
        { x: -28, y: H * 0.68 },
        { x: W * 0.46, y: H * 0.74 },
        { x: W * 0.78, y: H * 0.54 },
        { x: W * 0.58, y: H * 0.32 },
        { x: W * 0.30, y: H * 0.16 },
        { x: W * 0.16, y: H * 0.26 },
        { x: homeX, y: homeY }
    ],
    // 4. 右边上方：右侧上部切入 -> 左下深潜(P3) -> 右侧回旋再归位(P6)
    (homeX, homeY) => [
        { x: W + 28, y: H * 0.18 },
        { x: W * 0.44, y: H * 0.20 },
        { x: W * 0.16, y: H * 0.42 },
        { x: W * 0.44, y: H * 0.68 },
        { x: W * 0.80, y: H * 0.66 },
        { x: W * 0.76, y: H * 0.30 },
        { x: homeX, y: homeY }
    ],
    // 5. 右边下方：右侧下部切入 -> 中场盘旋上升(P3) -> 上方绕弧归位(P6)
    (homeX, homeY) => [
        { x: W + 28, y: H * 0.68 },
        { x: W * 0.54, y: H * 0.74 },
        { x: W * 0.22, y: H * 0.54 },
        { x: W * 0.42, y: H * 0.32 },
        { x: W * 0.70, y: H * 0.16 },
        { x: W * 0.84, y: H * 0.26 },
        { x: homeX, y: homeY }
    ]
];

/**
 * 奖励关卡 6 条两段式贝塞尔曲线（不归队，绕行后穿屏飞出）
 */
const CHALLENGE_ENTRY_PATTERNS = [
    // 0. 上方左边：顶边偏左 -> 右下绕大圈(P3) -> 底部兜底后左侧飞出(P6)
    (_homeX, _homeY, challengeWave) => {
        const yShift = challengeWave * 10;
        return [
            { x: W * 0.24, y: -28 },
            { x: W * 0.86, y: H * 0.20 + yShift },
            { x: W * 0.86, y: H * 0.52 + yShift },
            { x: W * 0.52, y: H * 0.74 + yShift },
            { x: W * 0.18, y: H * 0.76 + yShift },
            { x: W * 0.06, y: H * 0.54 + yShift },
            { x: -45, y: H * 0.42 }
        ];
    },
    // 1. 上方右边：顶边偏右 -> 左下绕大圈(P3) -> 底部兜底后右侧飞出(P6)
    (_homeX, _homeY, challengeWave) => {
        const yShift = challengeWave * 10;
        return [
            { x: W * 0.76, y: -28 },
            { x: W * 0.14, y: H * 0.20 + yShift },
            { x: W * 0.14, y: H * 0.52 + yShift },
            { x: W * 0.48, y: H * 0.74 + yShift },
            { x: W * 0.82, y: H * 0.76 + yShift },
            { x: W * 0.94, y: H * 0.54 + yShift },
            { x: W + 45, y: H * 0.42 }
        ];
    },
    // 2. 左边上方：左侧上部切入 -> 右下深潜(P3) -> 抬升后右侧上部飞出(P6)
    (_homeX, _homeY, challengeWave) => {
        const yShift = challengeWave * 9;
        return [
            { x: -28, y: H * 0.18 },
            { x: W * 0.52, y: H * 0.24 + yShift },
            { x: W * 0.76, y: H * 0.62 + yShift },
            { x: W * 0.48, y: H * 0.72 + yShift },
            { x: W * 0.36, y: H * 0.44 + yShift },
            { x: W * 0.74, y: H * 0.26 + yShift },
            { x: W + 45, y: H * 0.22 }
        ];
    },
    // 3. 左边下方：左侧下部切入 -> 中场盘旋(P3) -> 向上兜弧后顶边偏右飞出(P6)
    (_homeX, _homeY, challengeWave) => {
        const yShift = challengeWave * 9;
        return [
            { x: -28, y: H * 0.68 },
            { x: W * 0.42, y: H * 0.76 + yShift },
            { x: W * 0.76, y: H * 0.56 + yShift },
            { x: W * 0.54, y: H * 0.36 + yShift },
            { x: W * 0.28, y: H * 0.42 + yShift },
            { x: W * 0.58, y: H * 0.14 + yShift },
            { x: W * 0.82, y: -45 }
        ];
    },
    // 4. 右边上方：右侧上部切入 -> 左下深潜(P3) -> 抬升后左侧上部飞出(P6)
    (_homeX, _homeY, challengeWave) => {
        const yShift = challengeWave * 9;
        return [
            { x: W + 28, y: H * 0.18 },
            { x: W * 0.48, y: H * 0.24 + yShift },
            { x: W * 0.24, y: H * 0.62 + yShift },
            { x: W * 0.52, y: H * 0.72 + yShift },
            { x: W * 0.64, y: H * 0.44 + yShift },
            { x: W * 0.26, y: H * 0.26 + yShift },
            { x: -45, y: H * 0.22 }
        ];
    },
    // 5. 右边下方：右侧下部切入 -> 中场盘旋(P3) -> 向上兜弧后顶边偏左飞出(P6)
    (_homeX, _homeY, challengeWave) => {
        const yShift = challengeWave * 9;
        return [
            { x: W + 28, y: H * 0.68 },
            { x: W * 0.58, y: H * 0.76 + yShift },
            { x: W * 0.24, y: H * 0.56 + yShift },
            { x: W * 0.46, y: H * 0.36 + yShift },
            { x: W * 0.72, y: H * 0.42 + yShift },
            { x: W * 0.42, y: H * 0.14 + yShift },
            { x: W * 0.18, y: -45 }
        ];
    }
];

/**
 * 创建单个敌机实体及其入场贝塞尔飞行路径
 * @param {string} type 敌机类型 ('boss' | 'butterfly' | 'bee')
 * @param {number} hp 初始血量
 * @param {number} homeX 归队后的阵型目标 X 坐标
 * @param {number} homeY 归队后的阵型目标 Y 坐标
 * @param {boolean} fromLeft 兼容旧调用签名（当前 6 条曲线自带左右方向）
 * @param {number} stage 当前关卡数（影响入场飞行速度）
 * @param {boolean} isChallenge 是否为奖励关敌机
 * @param {number} challengeWave 奖励关波次索引（0~4）
 * @param {number} patternIndex 轨迹编号（0~5）
 */
export function createEnemy(
    type,
    hp,
    homeX,
    homeY,
    fromLeft = true,
    stage = 1,
    isChallenge = false,
    challengeWave = 0,
    patternIndex = 0
) {
    const idx = ((patternIndex % 6) + 6) % 6;
    const path = isChallenge
        ? CHALLENGE_ENTRY_PATTERNS[idx](homeX, homeY, challengeWave, fromLeft)
        : NORMAL_ENTRY_PATTERNS[idx](homeX, homeY, challengeWave, fromLeft);

    const startX = path[0].x;
    const startY = path[0].y;
    const mv = GAME_CONFIG.enemyMovement;

    return {
        type,
        hp,
        maxHp: hp,
        x: startX,
        y: startY,
        homeX,
        homeY,
        angle: Math.PI,
        mode: 'ENTERING',
        t: 0,
        speed: isChallenge
            ? mv.challengeEnterSpeed * 0.6
            : (mv.enterBaseSpeed + Math.min(stage * mv.enterStageStep, mv.enterMaxBonus)) * 0.6,
        path,
        patternIndex: idx,
        isChallenge,
        beamTimer: 0,
        beamPhase: 0,
        hasCaptured: false,
        escortBoss: null
    };
}

/**
 * 构建常规关卡的 40 机编队与分波入场时间表
 * 布局：第0行 4只Boss + 第1~2行 16只蝴蝶 + 第3~4行 20只蜜蜂
 */
export function buildNormalWaveQueue(stage) {
    const { startX, colGap, startY, rowGap } = GAME_CONFIG.formation;
    const { boss, butterfly, bee } = GAME_CONFIG.enemyTypes;
    const specs = [];

    for (let c = 3; c <= 6; c++) {
        specs.push({ type: 'boss', row: 0, col: c, hp: boss.hp });
    }
    for (let r = 1; r <= 2; r++) {
        for (let c = 1; c <= 8; c++) {
            specs.push({ type: 'butterfly', row: r, col: c, hp: butterfly.hp });
        }
    }
    for (let r = 3; r <= 4; r++) {
        for (let c = 0; c <= 9; c++) {
            specs.push({ type: 'bee', row: r, col: c, hp: bee.hp });
        }
    }

    const waves = [
        { list: specs.filter(s => (s.row === 1 && s.col >= 3 && s.col <= 6) || (s.row === 3 && s.col >= 3 && s.col <= 6)) },
        { list: specs.filter(s => s.row === 0 || (s.row === 1 && (s.col <= 2 || s.col >= 7))) },
        { list: specs.filter(s => s.row === 2) },
        { list: specs.filter(s => s.row === 3 && (s.col <= 2 || s.col >= 7)) },
        { list: specs.filter(s => s.row === 4) }
    ];

    const queue = [];
    waves.forEach((w, wIdx) => {
        const wavePatternIndex = (wIdx + (stage - 1)) % NORMAL_ENTRY_PATTERNS.length;
        const fromLeft = wavePatternIndex % 2 === 0;
        w.list.forEach((item, i) => {
            const homeX = startX + item.col * colGap;
            const homeY = startY + item.row * rowGap;
            queue.push({
                delay: wIdx * 120 + i * 9,
                enemy: createEnemy(item.type, item.hp, homeX, homeY, fromLeft, stage, false, 0, wavePatternIndex)
            });
        });
    });
    return queue;
}

/**
 * 构建奖励关 (Challenging Stage) 的 5 波巡游编队时间表
 */
export function buildChallengeWaveQueue(stage) {
    const queue = [];
    for (let w = 0; w < 5; w++) {
        const type = w === 1 ? 'boss' : (w % 2 === 0 ? 'bee' : 'butterfly');
        const wavePatternIndex = (w + Math.floor(stage / 3)) % CHALLENGE_ENTRY_PATTERNS.length;
        const fromLeft = wavePatternIndex % 2 === 0;
        for (let i = 0; i < 8; i++) {
            queue.push({
                delay: w * 140 + i * 10,
                enemy: createEnemy(type, 1, -100, -100, fromLeft, stage, true, w, wavePatternIndex)
            });
        }
    }
    return queue;
}