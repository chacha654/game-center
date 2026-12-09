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
    goldSiege: 75,
    streakBonusStep: 4
  },

  // 3. 波次推进配置
  waves: {
    totalWaves: 20,
    perkWaves: [3, 9, 15],        // 常规被动强化波次
    skillWaves: [6, 12, 18],      // 替换为“主动技能三选一”的波次
    hpGrowthPerWave: 1.11,
    allyFireInterval: 1.05,
    allyBaseDamage: 18
  },

  // 4. 纯抢刀型干扰英雄配置
  harasser: {
    minX: 455,
    maxX: 685,
    minY: 115,
    maxY: 410,
    moveSpeed: 108,
    stealCooldown: 2.6,
    stealDamage: 24,
    shotSpeed: 460,
    countByWave: (waveNum) => {
      if (waveNum >= 16) return 4;
      if (waveNum >= 11) return 3;
      if (waveNum >= 6) return 2;
      return 1;
    }
  },

  // 5. 常规被动词条池（第 3、9、15 波弹出）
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
  ],

  // 6. 主动技能库（第 6、12、18 波三选一解锁或升级）
  activeSkills: [
    {
      id: "execute_blade",
      name: "处决飞刃",
      icon: "🗡️",
      baseCooldown: 6.0,
      desc: "瞬发投掷无延迟处决飞刃，造成 180% 攻击力伤害；若成功尾刀，返还 50% 冷却并额外 +15 金币。",
      upgradeDesc: "伤害倍率提升至 230%，基础冷却缩短 1.2 秒。"
    },
    {
      id: "whirlwind_slash",
      name: "横扫千军",
      icon: "🌪️",
      baseCooldown: 8.5,
      desc: "释放全屏剑气，对所有敌方怪物造成 115% 攻击力的群体伤害，适合多残血同时收割。",
      upgradeDesc: "群体伤害提升至 150% 攻击力，冷却缩短 1.5 秒。"
    },
    {
      id: "time_freeze",
      name: "时间凝滞",
      icon: "⏳",
      baseCooldown: 11.0,
      desc: "冻结所有抢刀手与己方小兵 3.5 秒，创造无干扰的绝对补刀时间。",
      upgradeDesc: "冻结时间延长至 5.0 秒，冷却缩短 2.0 秒。"
    },
    {
      id: "midas_touch",
      name: "点金圣手",
      icon: "💰",
      baseCooldown: 12.0,
      desc: "无视当前血量，直接斩杀血量最低的普通小兵并获得双倍金币（对攻城巨怪造成 260 点真实伤害）。",
      upgradeDesc: "点金金币倍率提升至 2.5 倍，冷却缩短 2.0 秒。"
    }
  ]
};