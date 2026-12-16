export const SAVE_KEY = 'travian_economy_dual_track_v2';
export const SAVE_BACKUP_KEY = `${SAVE_KEY}_backup`;
export const TIME_SCALES = [1, 3, 10, 100];
export const STARTING_GOLD = 100;
export const INSTANT_FINISH_GOLD_COST = 1;
export const FAST_FORWARD_GOLD_COST = 2;
export const MAP_SIZE = 50;
export const MAP_MIN = 1;
export const MAP_MAX = 50;

// 资源田基础每小时产量表 (0级 ~ 12级)
export const FIELD_PRODUCTION_TABLE = [
  4, 8, 15, 24, 36, 52, 76, 106, 150, 215, 295, 410, 550
];

// 仓库/粮仓容量表 (0级 ~ 15级)
export const STORAGE_CAPACITY_TABLE = [
  800, 1200, 1700, 2300, 3100, 4000, 5000, 6300, 7800, 9600, 11800, 14400, 17600, 21400, 25900, 31300, 37900, 45700, 55100, 66400,80000
];

// 中心大楼建造时间倍率 (0级 ~ 15级)
export const MAIN_BUILDING_SPEED_TABLE = [
  1.00, 0.96, 0.92, 0.88, 0.84, 0.80, 0.76, 0.73, 0.70, 0.67, 0.64, 0.61, 0.58, 0.55, 0.52, 0.50, 0.48, 0.46, 0.44, 0.42, 0.4
];

export const RESOURCE_META = {
  wood: { name: '伐木场', resName: '木材', icon: '🪵', bg: 'from-emerald-700 to-emerald-900', border: 'border-emerald-950' },
  clay: { name: '泥坑', resName: '泥土', icon: '🧱', bg: 'from-orange-600 to-amber-800', border: 'border-amber-950' },
  iron: { name: '铁矿场', resName: '铁矿', icon: '⛏️', bg: 'from-slate-500 to-slate-700', border: 'border-slate-900' },
  crop: { name: '农田', resName: '粮食', icon: '🌾', bg: 'from-yellow-500 to-amber-600', border: 'border-amber-800' }
};

export const BUILDINGS_META = {
  main_building: {
    name: '中心大楼',
    icon: '🏛️',
    maxLevel: 20,
    baseCost: { wood: 70, clay: 40, iron: 60, crop: 20 },
    costMult: 1.28,
    baseTime: 30,
    pop: 2,
    cp: 3,
    desc: '村庄行政核心，等级越高，资源田与村内建筑的建造耗时越短。',
    effectText: (lvl) => `全局建造耗时系数: ${Math.round((MAIN_BUILDING_SPEED_TABLE[lvl] || 0.5) * 100)}%`
  },
  warehouse: {
    name: '仓库',
    icon: '🏚️',
    maxLevel: 20,
    baseCost: { wood: 130, clay: 160, iron: 90, crop: 40 },
    costMult: 1.28,
    baseTime: 35,
    pop: 1,
    cp: 2,
    desc: '储存木材、泥土与铁矿。单座升至 10 级后可在空地建造多座仓库叠加容量。',
    effectText: (lvl) => `单座提供资源上限: ${(STORAGE_CAPACITY_TABLE[lvl] || 31300).toLocaleString()}`
  },
  granary: {
    name: '粮仓',
    icon: '🌾',
    maxLevel: 20,
    baseCost: { wood: 80, clay: 100, iron: 70, crop: 20 },
    costMult: 1.28,
    baseTime: 30,
    pop: 1,
    cp: 2,
    desc: '专门储存农田产出的粮食。单座升至 10 级后可建造多座粮仓叠加容量。',
    effectText: (lvl) => `单座提供粮仓上限: ${(STORAGE_CAPACITY_TABLE[lvl] || 31300).toLocaleString()}`
  },
  marketplace: {
    name: '市场',
    icon: '⚖️',
    maxLevel: 20,
    baseCost: { wood: 80, clay: 70, iron: 120, crop: 70 },
    costMult: 1.28,
    baseTime: 40,
    pop: 3,
    cp: 5,
    desc: '解锁 NPC 1:1 资源均分置换、与世界地图商站 1:1.2 贸易及跨分村资源输送。',
    effectText: (lvl) => `可用商人: ${lvl} 名 (单次跨村运载 ${lvl * 1000})`
  },
  research_institute: {
    name: '研发所',
    icon: '🔬',
    maxLevel: 20,
    baseCost: { wood: 220, clay: 160, iron: 90, crop: 40 },
    costMult: 1.28,
    baseTime: 50,
    pop: 2,
    cp: 3,
    desc: '无需前置条件即可建造；研发仓储扩容技术，每级提高仓库与粮仓容量上限10%，研发等级最高20级且不能超过研发所等级。',
    effectText: (lvl) => `当前可研发至 Lv.${Math.min(20, lvl)}`
  },
  residence: {
    name: '行宫',
    icon: '👑',
    maxLevel: 10,
    baseCost: { wood: 580, clay: 460, iron: 350, crop: 180 },
    costMult: 1.28,
    baseTime: 65,
    pop: 2,
    cp: 6,
    desc: '村庄政务行宫，提供高额文明度；升至 5 级/10 级可训练“拓荒者”建立新分村！',
    effectText: (lvl) => `可训练拓荒者上限: ${lvl >= 10 ? 6 : (lvl >= 5 ? 3 : 0)} 名`
  },
  sawmill: {
    name: '锯木厂',
    icon: '🪚',
    maxLevel: 5,
    baseCost: { wood: 520, clay: 380, iron: 290, crop: 90 },
    costMult: 1.45,
    baseTime: 60,
    pop: 3,
    cp: 3,
    reqField: { type: 'wood', level: 10 },
    desc: '木材精加工工坊，每升1级为本村所有伐木场提供 +5% 产量加成（最高 +25%）。',
    effectText: (lvl) => `木材产量加成: +${lvl * 5}%`
  },
  brickyard: {
    name: '砖厂',
    icon: '🧱',
    maxLevel: 5,
    baseCost: { wood: 440, clay: 480, iron: 320, crop: 50 },
    costMult: 1.45,
    baseTime: 60,
    pop: 3,
    cp: 3,
    reqField: { type: 'clay', level: 10 },
    desc: '高效烧制砖窑，每升1级为本村所有泥坑提供 +5% 产量加成（最高 +25%）。',
    effectText: (lvl) => `泥土产量加成: +${lvl * 5}%`
  },
  iron_foundry: {
    name: '铸造厂',
    icon: '⚒️',
    maxLevel: 5,
    baseCost: { wood: 200, clay: 450, iron: 510, crop: 120 },
    costMult: 1.45,
    baseTime: 60,
    pop: 4,
    cp: 3,
    reqField: { type: 'iron', level: 10 },
    desc: '高温冶炼高炉，每升1级为本村所有铁矿场提供 +5% 产量加成（最高 +25%）。',
    effectText: (lvl) => `铁矿产量加成: +${lvl * 5}%`
  },
  grain_mill: {
    name: '磨坊',
    icon: '⚙️',
    maxLevel: 5,
    baseCost: { wood: 500, clay: 440, iron: 380, crop: 120 },
    costMult: 1.45,
    baseTime: 55,
    pop: 3,
    cp: 3,
    reqField: { type: 'crop', level: 5 },
    desc: '水力/风力磨坊，每升1级为本村所有农田提供 +5% 粮食产量加成（最高 +25%）。',
    effectText: (lvl) => `粮食产量加成: +${lvl * 5}%`
  },
  bakery: {
    name: '面包房',
    icon: '🍞',
    maxLevel: 5,
    baseCost: { wood: 1200, clay: 1480, iron: 870, crop: 1600 },
    costMult: 1.45,
    baseTime: 80,
    pop: 4,
    cp: 4,
    reqField: { type: 'crop', level: 10 },
    reqBuilding: { type: 'grain_mill', level: 5 },
    desc: '在磨坊基础上深加工粮食，每升1级额外提供 +5% 粮食产量（与磨坊叠加最高 +50%）。',
    effectText: (lvl) => `额外粮食加成: +${lvl * 5}%`
  },
  town_hall: {
    name: '市政厅',
    icon: '🎭',
    maxLevel: 10,
    baseCost: { wood: 1250, clay: 1110, iron: 1260, crop: 600 },
    costMult: 1.30,
    baseTime: 75,
    pop: 4,
    cp: 15,
    desc: '举办文化庆典与市民集会，大幅提升每日文明度产出，加速建立新分村。',
    effectText: (lvl) => `额外每日文明度: +${lvl * 50}/天`
  }
};

// 18块资源田在环形画布上的百分比坐标 (x%, y%)
export const FIELD_RING_POSITIONS = [
  { x: 50, y: 10 }, { x: 70, y: 15 }, { x: 85, y: 30 },
  { x: 90, y: 50 }, { x: 85, y: 70 }, { x: 70, y: 85 },
  { x: 50, y: 90 }, { x: 30, y: 85 }, { x: 15, y: 70 },
  { x: 10, y: 50 }, { x: 15, y: 30 }, { x: 30, y: 15 },
  { x: 50, y: 27 }, { x: 70, y: 38 }, { x: 70, y: 62 },
  { x: 50, y: 73 }, { x: 30, y: 62 }, { x: 30, y: 38 }
];