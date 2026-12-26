export const SOULS_DB = {
    // --- BULLET 红魂（主动消耗MP技能） ---
    skeleton: {
        id: 'skeleton',
        type: 'BULLET',
        name: '飞骨 (Skeleton)',
        mpCost: 8,
        color: '#ef4444',
        desc: '消耗8 MP，向前方高弧度投掷旋转骨头。'
    },
    hellfire: {
        id: 'hellfire',
        type: 'BULLET',
        name: '地狱火 (Dracula)',
        mpCost: 22,
        color: '#ef4444',
        desc: '消耗22 MP，释放伯爵标志性的三向扩散地狱火球。'
    },
    axe_armor: {
        id: 'axe_armor',
        type: 'BULLET',
        name: '飞斧 (Axe Armor)',
        mpCost: 15,
        color: '#ef4444',
        desc: '消耗15 MP，抛投贯穿敌人的巨大回旋战斧。'
    },
    medusa_beam: {
        id: 'medusa_beam',
        type: 'BULLET',
        name: '美杜莎石化眼 (Medusa)',
        mpCost: 16,
        color: '#ef4444',
        desc: '消耗16 MP，发射高速直线石化魔眼激光，穿透整排敌人。'
    },
    death_scythe: {
        id: 'death_scythe',
        type: 'BULLET',
        name: '死神镰刀 (Death)',
        mpCost: 24,
        color: '#ef4444',
        desc: '消耗24 MP，召唤自动追踪敌人的旋转冥界小镰刀。'
    },

    // --- GUARDIAN 蓝魂（长按持续维持技能） ---
    bat_familiar: {
        id: 'bat_familiar',
        type: 'GUARDIAN',
        name: '蝙蝠使魔 (Bat Familiar)',
        mpDrain: 0.18,
        color: '#3b82f6',
        desc: '持续消耗MP，召唤恶魔蝙蝠使魔自动追踪喷射声波攻击敌人。'
    },
    bone_shield: {
        id: 'bone_shield',
        type: 'GUARDIAN',
        name: '旋转骨盾 (Bone Pillar)',
        mpDrain: 0.22,
        color: '#3b82f6',
        desc: '持续消耗MP，召唤三团鬼火骨盾环绕周身，撞击敌人并抵消弹幕。'
    },
    devil_wings: {
        id: 'devil_wings',
        type: 'GUARDIAN',
        name: '恶魔之翼 (Flame Demon)',
        mpDrain: 0.15,
        color: '#3b82f6',
        desc: '持续消耗MP，展开恶魔双翼，大幅降低下落速度滑翔并提升移速！'
    },

    // --- ENCHANT 黄魂（常驻被动能力） ---
    double_jump: {
        id: 'double_jump',
        type: 'ENCHANT',
        name: '飞翔之翼 (Malphas)',
        mpCost: 0,
        color: '#eab308',
        desc: '常驻能力：允许在空中进行二次跳跃。'
    },
    skeleton_str: {
        id: 'skeleton_str',
        type: 'ENCHANT',
        name: '骷髅之力 (Final Guard)',
        mpCost: 0,
        color: '#eab308',
        desc: '常驻能力：力量大幅强化，总攻击力(ATK)提升 +25%！'
    },
    great_armor_def: {
        id: 'great_armor_def',
        type: 'ENCHANT',
        name: '巨魔之体 (Great Armor)',
        mpCost: 0,
        color: '#eab308',
        desc: '常驻能力：防御力(DEF)提升 +30%，受击击退与硬直减半！'
    },
    greed_soul: {
        id: 'greed_soul',
        type: 'ENCHANT',
        name: '贪婪之戒魂 (Ghost)',
        mpCost: 0,
        color: '#eab308',
        desc: '常驻能力：普通怪物魂魄掉落率由 12.5% 提升至 22%，经验获取 +25%！'
    },
    mana_spring: {
        id: 'mana_spring',
        type: 'ENCHANT',
        name: '魔力源泉 (Merman)',
        mpCost: 0,
        color: '#eab308',
        desc: '常驻能力：魔力(MP)自动恢复速度翻倍！'
    }
};
