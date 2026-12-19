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

const STAGE2_INVADER_TEMPLATE = [
  '..JJJJJJJ..',
  '.CCCCCCCCC.',
  '.BBBBBBBBB.',
  'GGGGGGGGGGG',
  'PPPPPPPPPPP',
  'JJJJJJJJJJJ',
  'CCCCCCCCCCC',
  'BBBBBBBBBBB',
  'GGGGGGGGGGG',
  'PPPPPPPPPPP',
];

const STAGE3_INVADER_TEMPLATE = [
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
  PLAYFIELD_HEIGHT,
  LOGIC_HEIGHT,
  OUTLINE_COLOR: '#2c223e',
  OUTLINE_WIDTH: 3,

  // 固定关卡顺序：第 1 关、额外第 2 关、第 3 关挑战高难
  LEVELS: ['stage1', 'stage2', 'stage3'],

  CONTROL_BAR: {
    TOP_Y: PLAYFIELD_HEIGHT - 24,
    MOVE_ZONE: { x: 18, y: PLAYFIELD_HEIGHT - 12, w: 456, h: 96 },
    FIRE_ZONE: { x: 484, y: PLAYFIELD_HEIGHT - 12, w: 98, h: 96 },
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
    SYMBOL_MAP: {
      J: 0,
      C: 1,
      B: 2,
      G: 3,
      P: 4,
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

  POWERUPS_FIRST_COUNT: 3,

  POWERUPS1: {
    FALL_SPEED: 150,
    DURATION: 10.0,
    TYPES: [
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
    stage1: {
      label: '第一关',
      shortLabel: '🌸 第一关',
      enemyCountMult: 1,
      enemySpeedMult: 0.78,
      enemyFireRate: 0.85,
      enemyBulletSpeed: 220,
      scoreMult: 1.0,
    },
    stage2: {
      label: '第二关',
      shortLabel: '🌟 第二关',
      enemyCountMult: 3,
      enemySpeedMult: 0.83,
      enemyFireRate: 0.9,
      enemyBulletSpeed: 230,
      scoreMult: 1.0,
      template: STAGE2_INVADER_TEMPLATE,
    },
    stage3: {
      label: '第三关',
      shortLabel: '🔥 第三关',
      enemyCountMult: 10,
      enemySpeedMult: 0.88,
      enemyFireRate: 0.95,
      enemyBulletSpeed: 240,
      scoreMult: 1.0,
      template: STAGE3_INVADER_TEMPLATE,
    },
  },
};