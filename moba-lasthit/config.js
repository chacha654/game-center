export const GAME_CONFIG = {
  canvas: {
    width: 900,
    height: 506
  },

  // 1. 英雄双形态配置
  heroes: {
    ranged: {
      id: "ranged",
      name: "远程射手",
      color: "#10b981",
      strokeColor: "#a7f3d0",
      moveSpeed: 230,
      baseDamage: 46,
      attackCooldown: 0.62,
      windupTime: 0.11,
      attackRange: 450,
      projectileSpeed: 780,
      critChance: 0.15,
      critMultiplier: 1.75
    },
    melee: {
      id: "melee",
      name: "近战剑客",
      color: "#f59e0b",
      strokeColor: "#fde68a",
      moveSpeed: 275,
      baseDamage: 62,
      attackCooldown: 0.54,
      windupTime: 0.08,
      attackRange: 140,
      projectileSpeed: 0,
      critChance: 0.10,
      critMultiplier: 1.85
    }
  },

  player: {
    startX: 210,
    startY: 270,
    radius: 22
  },

  // 2. 补刀判定与反馈配置
  lastHit: {
    killWindowTolerance: 6,
    showKillMarker: true,
    hitstopDuration: 0.032,
    goldMelee: 20,
    goldRanged: 15,
    goldCannon: 48,
    streakBonusStep: 4
  },

  // 3. 波次推进配置（纯清完当前波才补下一波）
  waves: {
    totalWaves: 10,
    perkEveryWaves: 3,
    hpGrowthPerWave: 1.13,
    allyFireInterval: 1.15,
    allyBaseDamage: 18
  },

  // 4. 纯干扰型对手配置（不攻击玩家，只游走卡位、打乱血线或抢尾刀）
  harasser: {
    enabledFromWave: 4,      // 第几波开始出现干扰对手
    minX: 455,
    maxX: 660,
    minY: 120,
    maxY: 400,
    moveSpeed: 105,          // 游走/贴近残血兵的速度 (px/s)
    stealCooldown: 2.8,      // 干扰/抢刀动作间隔 (秒)
    stealDamage: 22          // 干扰弹对小兵造成的伤害（用于制造抢刀压力）
  },

  // 5. 局内词条池
  perks: [
    {
      id: "sharp_blade",
      title: "锋利刀锋",
      desc: "全形态攻击力 +22%，斩杀线更宽裕，抢刀容错更高。",
      apply: (state) => { state.bonusDamageMult *= 1.22; }
    },
    {
      id: "swift_shot",
      title: "迅捷节奏",
      desc: "全形态攻速 +20%，远程弹道速度 +30%。",
      apply: (state) => {
        state.bonusCooldownMult *= 0.82;
        state.bonusProjSpeedMult *= 1.3;
      }
    },
    {
      id: "bounty_hunter",
      title: "赏金猎人",
      desc: "补刀额外获得 +35% 金币，连击叠加更快。",
      apply: (state) => { state.goldMultiplier += 0.35; }
    },
    {
      id: "keen_eye",
      title: "精准预判",
      desc: "斩杀判定容错血量 +8，擦边血量也能稳稳收下。",
      apply: (state) => { state.bonusKillTolerance += 8; }
    }
  ]
};