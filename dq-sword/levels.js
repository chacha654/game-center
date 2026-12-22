export const LEVELS = [
  {
    wave: 1,
    banner: '第 1 波：史莱姆群',
    enemies: [
      { type: 'slime', slotX: -0.58, slotY: 0.58, delay: 0, hp: 40, telegraph: 0.78, idle: 2.1 },
      { type: 'slime', slotX: 0, slotY: 0.62, delay: 0.6, hp: 40, telegraph: 0.78, idle: 2.1 },
      { type: 'slime', slotX: 0.58, slotY: 0.58, delay: 1.2, hp: 40, telegraph: 0.78, idle: 2.1 },
    ],
  },
  {
    wave: 2,
    banner: '第 2 波：持盾骷髅兵',
    enemies: [
      { type: 'skeleton', slotX: 0, slotY: 0.62, hp: 110, telegraph: 0.85, idle: 1.85, shieldSide: 'LEFT' },
    ],
  },
  {
    wave: 3,
    banner: '第 3 波：金属史莱姆与护卫',
    enemies: [
      { type: 'slime', slotX: -0.56, slotY: 0.58, delay: 0.2, hp: 45, telegraph: 0.72, idle: 1.9 },
      { type: 'metal_slime', slotX: 0.05, slotY: 0.62, delay: 0.5, hp: 75, telegraph: 0.68, idle: 1.75 },
      { type: 'slime', slotX: 0.58, slotY: 0.58, delay: 0.9, hp: 45, telegraph: 0.72, idle: 1.9 },
    ],
  },
  {
    wave: 4,
    banner: '第 4 波：双盾卫阵列',
    enemies: [
      { type: 'skeleton', slotX: -0.45, slotY: 0.6, hp: 95, telegraph: 0.82, idle: 2.1, shieldSide: 'LEFT' },
      { type: 'skeleton', slotX: 0.45, slotY: 0.64, hp: 95, telegraph: 0.82, idle: 2.35, shieldSide: 'RIGHT' },
    ],
  },
  {
    wave: 5,
    banner: '第 5 波：镜之副官',
    enemies: [
      {
        type: 'boss',
        name: '镜之副官',
        slotX: 0,
        slotY: 0.6,
        hp: 175,
        telegraph: 0.86,
        idle: 1.65,
        fireballDmg: 18,
        attackDmg: 20,
        reflectDmg: 55,
        specialDmg: 75,
      },
    ],
  },
  {
    wave: 6,
    banner: '第 6 波：镜之骑士',
    reward: 'FLAME_SWORD',
    enemies: [
      {
        type: 'boss',
        name: '镜之骑士',
        slotX: 0,
        slotY: 0.6,
        hp: 300,
        telegraph: 0.82,
        idle: 1.4,
        fireballDmg: 24,
        attackDmg: 28,
        reflectDmg: 72,
        specialDmg: 90,
      },
    ],
  },
  {
    wave: 7,
    banner: '第 7 波：炎狱史莱姆潮',
    enemies: [
      { type: 'slime', slotX: -0.58, slotY: 0.58, delay: 0, hp: 95, telegraph: 0.68, idle: 1.7 },
      { type: 'metal_slime', slotX: 0, slotY: 0.62, delay: 0.4, hp: 140, telegraph: 0.64, idle: 1.6 },
      { type: 'slime', slotX: 0.58, slotY: 0.58, delay: 0.8, hp: 95, telegraph: 0.68, idle: 1.7 },
    ],
  },
  {
    wave: 8,
    banner: '第 8 波：骸骨近卫队',
    enemies: [
      { type: 'skeleton', slotX: -0.45, slotY: 0.6, hp: 185, telegraph: 0.74, idle: 1.75, shieldSide: 'RIGHT' },
      { type: 'skeleton', slotX: 0.45, slotY: 0.64, hp: 185, telegraph: 0.74, idle: 1.9, shieldSide: 'LEFT' },
    ],
  },
  {
    wave: 9,
    banner: '第 9 波：双金属史莱姆试炼',
    enemies: [
      { type: 'metal_slime', slotX: -0.42, slotY: 0.59, delay: 0.15, hp: 165, telegraph: 0.62, idle: 1.55 },
      { type: 'metal_slime', slotX: 0.42, slotY: 0.62, delay: 0.55, hp: 165, telegraph: 0.62, idle: 1.55 },
    ],
  },
  {
    wave: 10,
    banner: '第 10 波：暗影骷髅 + 镜之副官',
    enemies: [
      { type: 'skeleton', slotX: -0.55, slotY: 0.63, hp: 160, telegraph: 0.76, idle: 2.0, shieldSide: 'LEFT' },
      {
        type: 'boss',
        name: '镜之副官·觉醒',
        slotX: 0.25,
        slotY: 0.59,
        hp: 290,
        telegraph: 0.76,
        idle: 1.45,
        fireballDmg: 26,
        attackDmg: 26,
        reflectDmg: 85,
        specialDmg: 105,
      },
    ],
  },
  {
    wave: 11,
    banner: '第 11 波：双盾破阵战',
    enemies: [
      { type: 'skeleton', slotX: -0.46, slotY: 0.6, hp: 230, telegraph: 0.68, idle: 1.55, shieldSide: 'LEFT' },
      { type: 'skeleton', slotX: 0.46, slotY: 0.62, hp: 230, telegraph: 0.68, idle: 1.65, shieldSide: 'RIGHT' },
    ],
  },
  {
    wave: 12,
    banner: '最终波（二周目）：炼狱镜之骑士',
    enemies: [
      {
        type: 'boss',
        name: '炼狱镜之骑士',
        slotX: 0,
        slotY: 0.6,
        hp: 520,
        telegraph: 0.72,
        idle: 1.22,
        fireballDmg: 32,
        attackDmg: 36,
        reflectDmg: 110,
        specialDmg: 135,
      },
    ],
  },
];

export function getLevelConfig(waveNum) {
  return LEVELS[waveNum - 1] || null;
}