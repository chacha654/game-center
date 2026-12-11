/**
 * 辅助函数：将单行字符串重复 N 次，用于精简密集阵型矩阵，避免手写大量重复行
 * @param {string} rowStr 单行符号模板
 * @param {number} count 重复行数
 * @returns {Array<string>}
 */
function repeatRows(rowStr, count) {
  return Array.from({ length: count }, () => rowStr);
}

const DEFAULT_INVADER_TEMPLATE = [
  'JJJJJJJJJJ',
  'CCCCCCCCCC',
  'BBBBBBBBBB',
  'GGGGGGGGGG',
  'PPPPPPPPPP',
];

const HARD_INVADER_TEMPLATE = [
  ...repeatRows('.J.........J.', 3),
  ...repeatRows('CC.........CC', 3),
  ...repeatRows('BBB.......BBB', 3),
  ...repeatRows('GGGG.....GGGG', 3),
  ...repeatRows('PPPPP...PPPPP', 3),
    '.............',
  ...repeatRows('JJJJJJ.JJJJJJ', 3),
  ...repeatRows('CCCCCC.CCCCCC', 3),
  ...repeatRows('BBBBBB.BBBBBB', 3),
  ...repeatRows('GGGGGG.GGGGGG', 3),
  ...repeatRows('PPPPPP.PPPPPP', 3),
  '.............',
  'JJJJJJ.JJJJJJ',
  'CCCCCC.CCCCCC',
  'BBBBBB.BBBBBB',
  'GGGGGG.GGGGGG',
  'PPPPPP.PPPPPP',
];

const PLAYFIELD_HEIGHT = 800;
const LOGIC_HEIGHT = 880;

export const CONFIG = {
  STORAGE_KEY: 'cute_space_invaders_highscore_v1',
  LOGIC_WIDTH: 600,
  PLAYFIELD_HEIGHT, // 原有战斗区域高度（虚线位置基准）
  LOGIC_HEIGHT,     // 画布总逻辑高度（底部多出 110px 放置虚拟按键）
  OUTLINE_COLOR: '#2c223e',
  OUTLINE_WIDTH: 3,

  CONTROL_BAR: {
    TOP_Y: PLAYFIELD_HEIGHT - 24, // 与战斗底线虚线对齐
    MOVE_ZONE: { x: 18, y: PLAYFIELD_HEIGHT - 12, w: 456, h: 96 }, // 左侧滑动/方向区
    FIRE_ZONE: { x: 484, y: PLAYFIELD_HEIGHT - 12, w: 98, h: 96 }, // 右侧独立开火区
  },

  PLAYER: {
    WIDTH: 54,
    HEIGHT: 42,
    Y_OFFSET: 58,
    SPEED: 390,
    BASE_FIRE_COOLDOWN: 0.30,
    RAPID_FIRE_COOLDOWN: 0.17,
    BULLET_SPEED: 640,
    INVULNERABLE_TIME: 2.2,
    MAX_LIVES: 3,
  },

  INVADERS: {
    WIDTH: 36,
    HEIGHT: 30,
    GAP_X: 12,
    GAP_Y: 14,
    BOTTOM_Y: 280,
    STEP_X: 12,
    STEP_DOWN: 20,
    BASE_STEP_INTERVAL: 0.72,
    MIN_STEP_INTERVAL: 0.07,
    // 符号映射表：字符 -> TYPES 数组下标（'.' 或空格表示空位）
    SYMBOL_MAP: {
      J: 0, // 紫水母（40分）
      C: 1, // 绿螃蟹（20分）
      B: 2, // 蓝螃蟹（20分）
      G: 3, // 黄团子（10分）
      P: 4, // 粉团子（10分）
    },
    TEMPLATE: DEFAULT_INVADER_TEMPLATE,
    TYPES: [
      { name: 'jelly', hp: 2, score: 40, body: '#e082ff', cheek: '#ff9ff3', tentacle: '#be52f2', icon: '🐙' },
      { name: 'crab', hp: 1, score: 20, body: '#7bed9f', cheek: '#ff9ff3', claw: '#2ed573', icon: '🦀' },
      { name: 'crab', hp: 1, score: 20, body: '#70a1ff', cheek: '#ff9ff3', claw: '#5352ed', icon: '🦀' },
      { name: 'ghost', hp: 1, score: 10, body: '#ffeaa7', cheek: '#ff7675', shade: '#fdcb6e', icon: '👻' },
      { name: 'ghost', hp: 1, score: 10, body: '#fab1a0', cheek: '#ff7675', shade: '#e17055', icon: '👻' },
    ],
  },

  UFO: {
    WIDTH: 56,
    HEIGHT: 28,
    Y: 68,
    SPEED: 145,
    SPAWN_INTERVAL_MIN: 14,
    SPAWN_INTERVAL_MAX: 22,
    SCORES: [100, 200, 300],
    COUNT: 6,
  },

  BUNKER: {
    COUNT: 4,
    COLS: 11,
    ROWS: 7,
    BLOCK_SIZE: 12,
    Y_OFFSET: 200,
    TEMPLATE: [
      '.##.#.',
      '###.##',
      '###.##',
      '##..##',
      '##..##',
    ],
  },

  // 前几次道具掉落使用 POWERUPS1，之后全部使用 POWERUPS2
  POWERUPS_FIRST_COUNT: 3,

  POWERUPS1: {
    FALL_SPEED: 150,
    DURATION: 10.0,
    TYPES: [
      //   { id: 'spread', label: '三向糖果弹', color: '#ff85a2', icon: '🍬' },
      { id: 'double', label: '双排糖果弹', color: '#ffa502', icon: '🍭' },
      { id: 'rapid', label: '极速连射', color: '#70a1ff', icon: '⚡' },
      { id: 'shield', label: '护盾修复', color: '#7bed9f', icon: '🛡️' },
    ],
  },

  POWERUPS2: {
    FALL_SPEED: 150,
    DURATION: 10.0,
    TYPES: [
      { id: 'double', label: '双排糖果弹', color: '#ffa502', icon: '🍭' },
      { id: 'rapid', label: '极速连射', color: '#70a1ff', icon: '⚡' },
      { id: 'shield', label: '护盾修复', color: '#7bed9f', icon: '🛡️' },
    ],
  },

  DIFFICULTIES: {
    casual: {
      label: '轻松模式',
      shortLabel: '🌸 轻松模式',
      enemyCountMult: 1,
      enemySpeedMult: 0.78,
      enemyFireRate: 0.85,
      enemyBulletSpeed: 220,
      startLives: 4,
      scoreMult: 1.0,
      // 未写 template 时，spawnWave 自动使用 INVADERS.TEMPLATE
    },
    hard: {
      label: '挑战高难',
      shortLabel: '🔥 挑战高难',
      enemyCountMult: 10,
      // 若高难想拉高难度，只需在这里覆盖差异项（如 enemySpeedMult: 1.15, scoreMult: 1.5）
      enemySpeedMult: 0.78,
      enemyFireRate: 0.85,
      enemyBulletSpeed: 220,
      startLives: 4,
      scoreMult: 1.0,

      template: HARD_INVADER_TEMPLATE,
      bottomY: 240,
    },
  },
};