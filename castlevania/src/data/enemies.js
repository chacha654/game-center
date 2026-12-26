export const ENEMY_DB = {
    skeleton: {
        name: '骷髅兵', w: 16, h: 32, hp: 32, atk: 12, exp: 12,
        soulId: 'skeleton', weaponDrop: 'rapier'
    },
    bat: {
        name: '吸血蝙蝠', w: 18, h: 14, hp: 18, atk: 10, exp: 8,
        soulId: 'bat_familiar', weaponDrop: null
    },
    axe_armor: {
        name: '重装斧骑士', w: 22, h: 36, hp: 75, atk: 20, exp: 28,
        soulId: 'axe_armor', weaponDrop: 'battle_axe'
    },
    medusa: {
        name: '美杜莎之首', w: 18, h: 18, hp: 28, atk: 18, exp: 16,
        soulId: 'medusa_beam', weaponDrop: null
    },
    ghost: {
        name: '幽灵', w: 16, h: 24, hp: 26, atk: 15, exp: 15,
        soulId: 'greed_soul', weaponDrop: 'broad_sword'
    },
    merman: {
        name: '半鱼人', w: 18, h: 32, hp: 46, atk: 18, exp: 20,
        soulId: 'mana_spring', weaponDrop: null
    },
    flame_demon: {
        name: '烈焰恶魔', w: 22, h: 34, hp: 95, atk: 26, exp: 42,
        soulId: 'devil_wings', weaponDrop: 'flameberge'
    },
    final_guard: {
        name: '最终守卫', w: 24, h: 38, hp: 130, atk: 32, exp: 55,
        soulId: 'skeleton_str', weaponDrop: 'deaths_scythe'
    },
    boss_great_armor: {
        name: 'BOSS: 巨型装甲守卫', w: 42, h: 56, hp: 340, atk: 24, exp: 150,
        isBoss: true, soulId: 'great_armor_def'
    },
    boss_death: {
        name: 'BOSS: 死神 (DEATH)', w: 36, h: 56, hp: 520, atk: 30, exp: 320,
        isBoss: true, soulId: 'death_scythe'
    },
    boss_dracula: {
        name: 'FINAL BOSS: 混沌伯爵·德古拉幻影', w: 32, h: 56, hp: 820, atk: 36, exp: 999,
        isBoss: true, isFinalBoss: true, soulId: 'hellfire'
    }
};
