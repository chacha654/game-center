import {
    BUILDINGS_META,
    FAST_FORWARD_GOLD_COST,
    FIELD_PRODUCTION_TABLE,
    FIELD_RING_POSITIONS,
    INSTANT_FINISH_GOLD_COST,
    MAIN_BUILDING_SPEED_TABLE,
    MAP_MAX,
    MAP_MIN,
    MAP_SIZE,
    RESOURCE_META,
    SAVE_BACKUP_KEY,
    SAVE_KEY,
    STORAGE_CAPACITY_TABLE,
    STARTING_GOLD,
    TIME_SCALES
  } from './config.js';
  import {
    formatDuration,
    renderDualTracks,
    renderInspector,
    renderMapView,
    renderMarketModalContent,
    renderResourcesView,
    renderTopBar,
    renderVillageView,
    showToast
  } from './render.js';
  
  let gameState = null;
  let activeTab = 'resources';
  let selectedTarget = null;
  let mobileSheetOpen = false;
  let mapCenter = { x: 25, y: 25 };
  let isDraggingMap = false;
  let dragStartMouse = { x: 0, y: 0 };
  let dragStartCenter = { x: 25, y: 25 };
  const STORAGE_RESEARCH_MAX_LEVEL = 20;
  const STORAGE_RESEARCH_CAPACITY_PER_LEVEL = 10;
  const STORAGE_RESEARCH_COST_MULTIPLIER = 2;
  
  function seededRandom(x, y) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }
  
  function generateWorldMap() {
    const map = {};
    const npcNames = ['高卢贸易集市', '日耳曼伐木营', '阿尔卑斯矿站', '尼罗河粮仓驿', '地中海商港', '莱茵河中转站'];
  
    for (let y = MAP_MIN; y <= MAP_MAX; y++) {
      for (let x = MAP_MIN; x <= MAP_MAX; x++) {
        const key = `${x},${y}`;
        if (x === 25 && y === 25) continue;
  
        if (x === 26 && y === 26) {
          map[key] = { x, y, kind: 'oasis', oasisType: 'crop', bonus: 25, secondType: 'wood', secondBonus: 25, name: '河畔林木麦田绿洲', ownerVillageId: null };
          continue;
        }
        if (x === 24 && y === 27) {
          map[key] = { x, y, kind: 'oasis', oasisType: 'wood', bonus: 25, name: '古老橡木林绿洲', ownerVillageId: null };
          continue;
        }
        if (x === 27 && y === 24) {
          map[key] = { x, y, kind: 'oasis', oasisType: 'iron', bonus: 25, name: '赤铁矿脉绿洲', ownerVillageId: null };
          continue;
        }
        if (x === 23 && y === 24) {
          map[key] = { x, y, kind: 'oasis', oasisType: 'clay', bonus: 25, name: '红河粘土绿洲', ownerVillageId: null };
          continue;
        }
        if (x === 28 && y === 27) {
          map[key] = { x, y, kind: 'empty', distribution: { wood: 3, clay: 3, iron: 3, crop: 9 }, label: '3-3-3-9 (九田)' };
          continue;
        }
        if (x === 22 && y === 28) {
          map[key] = { x, y, kind: 'empty', distribution: { wood: 1, clay: 1, iron: 1, crop: 15 }, label: '1-1-1-15 (十五田)' };
          continue;
        }
  
        const r = seededRandom(x, y);
        if (r < 0.14) {
          const oTypes = [
            { oasisType: 'wood', bonus: 25, name: '密林绿洲' },
            { oasisType: 'clay', bonus: 25, name: '粘土沼泽绿洲' },
            { oasisType: 'iron', bonus: 25, name: '铁矿山谷绿洲' },
            { oasisType: 'crop', bonus: 25, name: '丰收麦田绿洲' },
            { oasisType: 'crop', bonus: 50, name: '双倍黄金麦田绿洲' },
            { oasisType: 'crop', bonus: 25, secondType: 'iron', secondBonus: 25, name: '富铁麦田双生绿洲' }
          ];
          const pick = oTypes[Math.floor(seededRandom(x + 9, y - 4) * oTypes.length)];
          map[key] = { x, y, kind: 'oasis', ...pick, ownerVillageId: null };
        } else if (r < 0.17) {
          const npcName = npcNames[Math.abs(x * 7 + y * 13) % npcNames.length];
          const offerRes = ['wood', 'clay', 'iron', 'crop'][Math.abs(x + y) % 4];
          const wantRes = ['clay', 'iron', 'crop', 'wood'][Math.abs(x + y) % 4];
          map[key] = {
            x, y,
            kind: 'npc_merchant',
            name: `${npcName} #${x * 10 + y}`,
            offerRes,
            wantRes
          };
        } else if (r < 0.24) {
          const rareRoll = seededRandom(x - 5, y + 8);
          if (rareRoll < 0.28) {
            map[key] = { x, y, kind: 'empty', distribution: { wood: 1, clay: 1, iron: 1, crop: 15 }, label: '1-1-1-15 (十五田)' };
          } else if (rareRoll < 0.68) {
            map[key] = { x, y, kind: 'empty', distribution: { wood: 3, clay: 3, iron: 3, crop: 9 }, label: '3-3-3-9 (九田)' };
          } else {
            map[key] = { x, y, kind: 'empty', distribution: { wood: 5, clay: 4, iron: 3, crop: 6 }, label: '5-4-3-6 (多木谷)' };
          }
        } else {
          map[key] = { x, y, kind: 'empty', distribution: { wood: 4, clay: 4, iron: 4, crop: 6 }, label: '4-4-4-6 (标准)' };
        }
      }
    }
    return map;
  }
  
  function createVillageObject({ id, name, x, y, isCapital, distribution }) {
    const buckets = {
      wood: Array(distribution.wood).fill('wood'),
      clay: Array(distribution.clay).fill('clay'),
      iron: Array(distribution.iron).fill('iron'),
      crop: Array(distribution.crop).fill('crop')
    };
    const arranged = [];
    while (arranged.length < 18) {
      for (const key of ['crop', 'wood', 'clay', 'iron']) {
        if (buckets[key].length > 0) {
          arranged.push(buckets[key].pop());
        }
      }
    }
  
    const fields = arranged.map((type, idx) => ({
      id: idx,
      type,
      level: 0
    }));
  
    const slots = Array.from({ length: 20 }, (_, idx) => {
      if (idx === 0) return { id: 0, type: 'main_building', level: 1 };
      if (idx === 1) return { id: 1, type: 'warehouse', level: 1 };
      if (idx === 2) return { id: 2, type: 'granary', level: 1 };
      return { id: idx, type: null, level: 0 };
    });
  
    return {
      id,
      name,
      x,
      y,
      isCapital,
      distribution,
      resources: { wood: 780, clay: 780, iron: 780, crop: 780 },
      researchLevels: { storageCapacity: 0 },
      fields,
      slots,
      resourceTrack: { active: null, queued: [] },
      buildingTrack: { active: null, queued: [] },
      settlers: 0,
      oases: [],
      activeExpedition: null
    };
  }
  
  function createInitialState() {
    const worldMap = generateWorldMap();
    const starterVillage = createVillageObject({
      id: 'v_1',
      name: '罗马之心 (主村)',
      x: 25,
      y: 25,
      isCapital: true,
      distribution: { wood: 4, clay: 4, iron: 4, crop: 6 }
    });
  
    worldMap['25,25'] = {
      x: 25,
      y: 25,
      kind: 'player_village',
      villageId: 'v_1',
      distribution: { wood: 4, clay: 4, iron: 4, crop: 6 },
      label: '4-4-4-6'
    };
  
    return {
      lastTick: Date.now(),
      timeScale: 1,
      gold: STARTING_GOLD,
      culturePoints: 150,
      villages: [starterVillage],
      currentVillageId: 'v_1',
      worldMap
    };
  }
  
  function saveGame() {
    try {
      gameState.lastTick = Date.now();
      const previousSave = localStorage.getItem(SAVE_KEY);
      if (previousSave) {
        localStorage.setItem(SAVE_BACKUP_KEY, previousSave);
      }
      localStorage.setItem(SAVE_KEY, JSON.stringify(gameState));
    } catch (e) {
      console.error('保存失败:', e);
    }
  }
  
  function getCurrentVillage() {
    return gameState.villages.find(v => v.id === gameState.currentVillageId) || gameState.villages[0];
  }
  
  function getVillageStats(village) {
    let warehouseCap = 0;
    let granaryCap = 0;
    let hasWarehouse = false;
    let hasGranary = false;
  
    village.slots.forEach(s => {
      if (s.type === 'warehouse' && s.level > 0) {
        warehouseCap += STORAGE_CAPACITY_TABLE[s.level] || 31300;
        hasWarehouse = true;
      }
      if (s.type === 'granary' && s.level > 0) {
        granaryCap += STORAGE_CAPACITY_TABLE[s.level] || 31300;
        hasGranary = true;
      }
    });
    if (!hasWarehouse) warehouseCap = 800;
    if (!hasGranary) granaryCap = 800;
    const storageResearchLevel = village.researchLevels
      ? village.researchLevels.storageCapacity || 0
      : 0;
    const storageCapacityMultiplier = 1 + (storageResearchLevel * STORAGE_RESEARCH_CAPACITY_PER_LEVEL) / 100;
    warehouseCap = Math.round(warehouseCap * storageCapacityMultiplier);
    granaryCap = Math.round(granaryCap * storageCapacityMultiplier);
  
    const bonus = { wood: 0, clay: 0, iron: 0, crop: 0 };
    village.slots.forEach(s => {
      if (!s.type || s.level <= 0) return;
      if (s.type === 'sawmill') bonus.wood += s.level * 5;
      if (s.type === 'brickyard') bonus.clay += s.level * 5;
      if (s.type === 'iron_foundry') bonus.iron += s.level * 5;
      if (s.type === 'grain_mill') bonus.crop += s.level * 5;
      if (s.type === 'bakery') bonus.crop += s.level * 5;
    });
  
    (village.oases || []).forEach(coordKey => {
      const tile = gameState.worldMap[coordKey];
      if (tile && tile.kind === 'oasis') {
        bonus[tile.oasisType] += tile.bonus;
        if (tile.secondType) {
          bonus[tile.secondType] += tile.secondBonus;
        }
      }
    });
  
    const baseProd = { wood: 0, clay: 0, iron: 0, crop: 0 };
    let pop = 0;
    village.fields.forEach(f => {
      baseProd[f.type] += FIELD_PRODUCTION_TABLE[f.level] || 4;
      pop += f.level;
    });
  
    let cpPerDay = 12;
    let mbLevel = 0;
    let marketLevel = 0;
    let residenceLevel = 0;
  
    village.slots.forEach(s => {
      if (!s.type || s.level <= 0) return;
      const meta = BUILDINGS_META[s.type];
      if (meta) {
        pop += meta.pop * s.level;
        cpPerDay += meta.cp * s.level;
      }
      if (s.type === 'main_building') mbLevel = Math.max(mbLevel, s.level);
      if (s.type === 'marketplace') marketLevel = Math.max(marketLevel, s.level);
      if (s.type === 'residence') residenceLevel = Math.max(residenceLevel, s.level);
      if (s.type === 'town_hall') cpPerDay += s.level * 50;
    });
  
    const prodPerHour = {
      wood: Math.round(baseProd.wood * (1 + bonus.wood / 100)),
      clay: Math.round(baseProd.clay * (1 + bonus.clay / 100)),
      iron: Math.round(baseProd.iron * (1 + bonus.iron / 100)),
      cropGross: Math.round(baseProd.crop * (1 + bonus.crop / 100)),
      cropNet: Math.round(baseProd.crop * (1 + bonus.crop / 100)) - pop
    };
  
    const speedFactor = MAIN_BUILDING_SPEED_TABLE[mbLevel] || 0.50;
  
    return {
      warehouseCap,
      granaryCap,
      bonus,
      prodPerHour,
      pop,
      cpPerDay,
      mbLevel,
      marketLevel,
      residenceLevel,
      speedFactor
    };
  }
  
  function getEffectiveFieldLevel(village, fieldId) {
    const field = village.fields.find(f => f.id === fieldId);
    if (!field) return 0;
    let lvl = field.level;
    const track = village.resourceTrack;
    if (track.active && track.active.targetId === fieldId) {
      lvl = Math.max(lvl, track.active.targetLevel);
    }
    track.queued.forEach(task => {
      if (task.targetId === fieldId) lvl = Math.max(lvl, task.targetLevel);
    });
    return lvl;
  }
  
  function getEffectiveSlotState(village, slotId) {
    const slot = village.slots.find(s => s.id === slotId);
    if (!slot) return { type: null, level: 0 };
    let type = slot.type;
    let level = slot.level;
    const track = village.buildingTrack;
    if (track.active && track.active.targetId === slotId) {
      type = track.active.buildingType;
      level = Math.max(level, track.active.targetLevel);
    }
    track.queued.forEach(task => {
      if (task.targetId === slotId) {
        type = task.buildingType;
        level = Math.max(level, task.targetLevel);
      }
    });
    return { type, level };
  }
  
  function getFieldUpgradeCost(type, fromLevel, speedFactor) {
    const base = {
      wood: { wood: 40, clay: 100, iron: 50, crop: 60 },
      clay: { wood: 80, clay: 40, iron: 80, crop: 50 },
      iron: { wood: 100, clay: 80, iron: 30, crop: 60 },
      crop: { wood: 70, clay: 90, iron: 70, crop: 20 }
    }[type];
  
    const mult = Math.pow(1.65, fromLevel);
    const cost = {
      wood: Math.round(base.wood * mult),
      clay: Math.round(base.clay * mult),
      iron: Math.round(base.iron * mult),
      crop: Math.round(base.crop * mult)
    };
    const rawTime = Math.round(16 * Math.pow(1.52, fromLevel));
    const timeSec = Math.max(5, Math.round(rawTime * speedFactor));
    return { cost, timeSec };
  }
  
  function getBuildingUpgradeCost(buildingType, fromLevel, speedFactor) {
    const meta = BUILDINGS_META[buildingType];
    const mult = Math.pow(meta.costMult, fromLevel);
    const cost = {
      wood: Math.round(meta.baseCost.wood * mult),
      clay: Math.round(meta.baseCost.clay * mult),
      iron: Math.round(meta.baseCost.iron * mult),
      crop: Math.round(meta.baseCost.crop * mult)
    };
    const rawTime = Math.round(meta.baseTime * Math.pow(1.40, fromLevel));
    const timeSec = Math.max(6, Math.round(rawTime * speedFactor));
    return { cost, timeSec };
  }

  function getStorageResearchDetails(village, speedFactor) {
    const institute = village.slots.find(slot => slot.type === 'research_institute');
    const researchLevel = village.researchLevels
      ? village.researchLevels.storageCapacity || 0
      : 0;
    const instituteLevel = institute ? institute.level : 0;
    const maxLevel = Math.min(STORAGE_RESEARCH_MAX_LEVEL, instituteLevel);
    const baseCost = getBuildingUpgradeCost('research_institute', researchLevel, speedFactor).cost;
    const cost = {
      wood: Math.round(baseCost.wood * STORAGE_RESEARCH_COST_MULTIPLIER),
      clay: Math.round(baseCost.clay * STORAGE_RESEARCH_COST_MULTIPLIER),
      iron: Math.round(baseCost.iron * STORAGE_RESEARCH_COST_MULTIPLIER),
      crop: Math.round(baseCost.crop * STORAGE_RESEARCH_COST_MULTIPLIER)
    };

    return {
      researchLevel,
      targetLevel: researchLevel + 1,
      instituteLevel,
      maxLevel,
      capacityBonus: researchLevel * STORAGE_RESEARCH_CAPACITY_PER_LEVEL,
      cost,
      canResearch: researchLevel < maxLevel
    };
  }
  
  function getNextVillageCpRequirement() {
    const count = gameState.villages.length;
    if (count === 1) return 500;
    if (count === 2) return 2000;
    return count * count * 1000;
  }
  
  function canAfford(village, cost) {
    return (
      village.resources.wood >= cost.wood &&
      village.resources.clay >= cost.clay &&
      village.resources.iron >= cost.iron &&
      village.resources.crop >= cost.crop
    );
  }
  
  function spendResources(village, cost) {
    village.resources.wood -= cost.wood;
    village.resources.clay -= cost.clay;
    village.resources.iron -= cost.iron;
    village.resources.crop -= cost.crop;
  }
  
  function refundResources(village, stats, cost, ratio) {
    village.resources.wood = Math.min(stats.warehouseCap, village.resources.wood + Math.round(cost.wood * ratio));
    village.resources.clay = Math.min(stats.warehouseCap, village.resources.clay + Math.round(cost.clay * ratio));
    village.resources.iron = Math.min(stats.warehouseCap, village.resources.iron + Math.round(cost.iron * ratio));
    village.resources.crop = Math.min(stats.granaryCap, village.resources.crop + Math.round(cost.crop * ratio));
  }
  
  function completeTrackActiveTask(village, trackKey) {
    const track = village[trackKey];
    const task = track.active;
    if (!task) return;
  
    if (trackKey === 'resourceTrack') {
      const field = village.fields.find(f => f.id === task.targetId);
      if (field) {
        field.level = task.targetLevel;
        if (village.id === gameState.currentVillageId) {
          showToast(`🌲 [资源田] ${RESOURCE_META[field.type].name} #${field.id + 1} 升至 Lv.${field.level}！`);
        }
      }
    } else {
      const slot = village.slots.find(s => s.id === task.targetId);
      if (slot) {
        slot.type = task.buildingType;
        slot.level = task.targetLevel;
        if (village.id === gameState.currentVillageId) {
          showToast(`🏛️ [村内建筑] ${BUILDINGS_META[slot.type].name} 升至 Lv.${slot.level}！`);
        }
      }
    }
  
    if (track.queued.length > 0) {
      const nextTask = track.queued.shift();
      const stats = getVillageStats(village);
      const recalculated = trackKey === 'resourceTrack'
        ? getFieldUpgradeCost(nextTask.buildingType, nextTask.targetLevel - 1, stats.speedFactor).timeSec
        : getBuildingUpgradeCost(nextTask.buildingType, nextTask.targetLevel - 1, stats.speedFactor).timeSec;
  
      track.active = {
        ...nextTask,
        remainingSec: recalculated,
        totalSec: recalculated
      };
    } else {
      track.active = null;
    }
  }
  
  function advanceTrackTime(village, trackKey, availableSec) {
    const track = village[trackKey];
    let timeLeft = availableSec;
    let completedTask = false;
  
    while (timeLeft > 0 && track.active) {
      if (track.active.remainingSec > timeLeft) {
        track.active.remainingSec -= timeLeft;
        timeLeft = 0;
      } else {
        timeLeft -= track.active.remainingSec;
        completeTrackActiveTask(village, trackKey);
        completedTask = true;
      }
    }
    return completedTask;
  }
  
  function finishOasisExpedition(village) {
    const exp = village.activeExpedition;
    if (!exp) return;
    const tile = gameState.worldMap[`${exp.x},${exp.y}`];
    if (tile && tile.kind === 'oasis' && !tile.ownerVillageId) {
      tile.ownerVillageId = village.id;
      village.oases.push(`${exp.x},${exp.y}`);
      if (village.id === gameState.currentVillageId) {
        showToast(`🌿 勘探队凯旋！【${tile.name}】已正式附属本村！`);
      }
    }
    village.activeExpedition = null;
  }
  
  function simulateElapsedTime(realSeconds) {
    const gameSeconds = realSeconds * gameState.timeScale;
    let currentVillageConstructionCompleted = false;
  
    gameState.villages.forEach(village => {
      const stats = getVillageStats(village);
      const hours = gameSeconds / 3600;
  
      village.resources.wood = Math.min(stats.warehouseCap, village.resources.wood + stats.prodPerHour.wood * hours);
      village.resources.clay = Math.min(stats.warehouseCap, village.resources.clay + stats.prodPerHour.clay * hours);
      village.resources.iron = Math.min(stats.warehouseCap, village.resources.iron + stats.prodPerHour.iron * hours);
      village.resources.crop = Math.max(0, Math.min(stats.granaryCap, village.resources.crop + stats.prodPerHour.cropNet * hours));
  
      gameState.culturePoints += (stats.cpPerDay / 86400) * gameSeconds;
  
      const resourceTaskCompleted = advanceTrackTime(village, 'resourceTrack', gameSeconds);
      const buildingTaskCompleted = advanceTrackTime(village, 'buildingTrack', gameSeconds);
      if (village.id === gameState.currentVillageId && (resourceTaskCompleted || buildingTaskCompleted)) {
        currentVillageConstructionCompleted = true;
      }
  
      if (village.activeExpedition) {
        village.activeExpedition.remainingSec -= gameSeconds;
        if (village.activeExpedition.remainingSec <= 0) {
          finishOasisExpedition(village);
        }
      }
    });
    return currentVillageConstructionCompleted;
  }
  
  function checkBuildingRequirements(village, buildingType) {
    const meta = BUILDINGS_META[buildingType];
    const allPlannedBuildings = [];
    village.slots.forEach(s => {
      if (s.type) allPlannedBuildings.push({ type: s.type, level: s.level });
    });
    if (village.buildingTrack.active) {
      allPlannedBuildings.push({ type: village.buildingTrack.active.buildingType, level: village.buildingTrack.active.targetLevel });
    }
    village.buildingTrack.queued.forEach(task => {
      allPlannedBuildings.push({ type: task.buildingType, level: task.targetLevel });
    });
  
    if (buildingType === 'warehouse' || buildingType === 'granary') {
      const existing = allPlannedBuildings.filter(b => b.type === buildingType);
      if (existing.length > 0) {
        const maxExistingLvl = Math.max(...existing.map(b => b.level));
        if (maxExistingLvl < 10) {
          return `需先将现有${meta.name}升至 10 级后才可建造第二座`;
        }
      }
    } else {
      const exists = allPlannedBuildings.some(b => b.type === buildingType);
      if (exists) return `本村已建有（或正在建造）${meta.name}`;
    }
  
    if (meta.reqField) {
      const maxFieldLvl = Math.max(0, ...village.fields.filter(f => f.type === meta.reqField.type).map(f => f.level));
      if (maxFieldLvl < meta.reqField.level) {
        return `需要至少一座 ${meta.reqField.level} 级${RESOURCE_META[meta.reqField.type].name}`;
      }
    }
  
    if (meta.reqBuilding) {
      const reqB = village.slots.find(s => s.type === meta.reqBuilding.type);
      if (!reqB || reqB.level < meta.reqBuilding.level) {
        return `需要先建造 ${meta.reqBuilding.level} 级${BUILDINGS_META[meta.reqBuilding.type].name}`;
      }
    }
  
    return null;
  }
  
  function renderAll() {
    const village = getCurrentVillage();
    const stats = getVillageStats(village);
    const reqCp = getNextVillageCpRequirement();
  
    renderTopBar({ gameState, village, stats, reqCp });
    renderDualTracks(village, gameState.gold);
  
    if (activeTab === 'resources') {
      renderResourcesView({
        village,
        stats,
        selectedTarget,
        onSelectField: (fieldId) => {
          selectedTarget = { kind: 'field', id: fieldId };
          mobileSheetOpen = true;
          renderAll();
        }
      });
    } else if (activeTab === 'village') {
      renderVillageView({
        village,
        stats,
        selectedTarget,
        onSelectSlot: (slotId) => {
          selectedTarget = { kind: 'slot', id: slotId };
          mobileSheetOpen = true;
          renderAll();
        }
      });
    } else if (activeTab === 'map') {
      renderMapView({
        worldMap: gameState.worldMap,
        village,
        mapCenter,
        selectedTarget,
        isDraggingMap: () => isDraggingMap,
        onSelectTile: (gx, gy) => {
          selectedTarget = { kind: 'map', x: gx, y: gy };
          mobileSheetOpen = true;
          renderAll();
        }
      });
    }
  
    renderInspector({
      gameState,
      village,
      stats,
      selectedTarget,
      mobileSheetOpen,
      helpers: {
        getEffectiveFieldLevel,
        getEffectiveSlotState,
        getFieldUpgradeCost,
        getBuildingUpgradeCost,
        getStorageResearchDetails,
        canAfford,
        checkBuildingRequirements,
        getNextVillageCpRequirement
      }
    });
  }
  
  // 挂载到 window 供 HTML 内联事件调用
  Object.assign(window, {
    setTimeScale(scale) {
      if (!TIME_SCALES.includes(scale)) {
        console.error(`不支持的游戏时间流速: ${scale}`);
        return;
      }
      gameState.timeScale = scale;
      saveGame();
      renderAll();
      showToast(`⏱️ 游戏时间流速已切换为 ${scale}x`);
    },
  
    fastForwardOneHour() {
      if (gameState.gold < FAST_FORWARD_GOLD_COST) {
        showToast(`金币不足！快进需要 ${FAST_FORWARD_GOLD_COST}G。`);
        return;
      }
      gameState.gold -= FAST_FORWARD_GOLD_COST;
      const savedScale = gameState.timeScale;
      gameState.timeScale = 1;
      simulateElapsedTime(3600 * savedScale);
      gameState.timeScale = savedScale;
      saveGame();
      renderAll();
      showToast(`⏩ 已消耗 ${FAST_FORWARD_GOLD_COST}G，快进 ${savedScale} 小时！双轨施工队列与资源产出已结算。`);
    },
  
    switchTab(tabName) {
      activeTab = tabName;
      mobileSheetOpen = false;
      document.querySelectorAll('.view-section').forEach(el => el.classList.add('hidden'));
      document.getElementById(`view-${tabName}`).classList.remove('hidden');
  
      document.querySelectorAll('.nav-tab').forEach(btn => {
        btn.className = 'nav-tab flex-1 max-w-[230px] py-2 md:py-2.5 px-2.5 md:px-4 rounded-xl font-bold text-xs md:text-sm flex items-center justify-center gap-1.5 shadow-md border-2 transition bg-[#e8d9bc] text-[#5c3a1d] border-[#8c643b] hover:bg-[#f2e6cf]';
      });
      const activeBtn = document.getElementById(`tab-${tabName}`);
      activeBtn.className = 'nav-tab flex-1 max-w-[230px] py-2 md:py-2.5 px-2.5 md:px-4 rounded-xl font-bold text-xs md:text-sm flex items-center justify-center gap-1.5 shadow-lg border-2 transition bg-gradient-to-b from-[#68963c] to-[#4a7027] text-white border-[#2e4716]';
  
      if (tabName === 'map') {
        const v = getCurrentVillage();
        mapCenter = { x: v.x, y: v.y };
      }
      renderAll();
    },
  
    closeMobileSheet() {
      mobileSheetOpen = false;
      renderAll();
    },
  
    enqueueFieldUpgrade(fieldId) {
      const village = getCurrentVillage();
      const track = village.resourceTrack;
      if (track.queued.length >= 2) {
        showToast('⚠️ 资源田施工队已满（1施工 + 2排队），请等待队列推进！');
        return;
      }
      const field = village.fields.find(f => f.id === fieldId);
      if (!field) return;
      const maxLvl = village.isCapital ? 12 : 10;
      const effectiveLvl = getEffectiveFieldLevel(village, fieldId);
      if (effectiveLvl >= maxLvl) {
        showToast(`⚠️ 该资源田已达到最高等级 (Lv.${maxLvl})！`);
        return;
      }
      const stats = getVillageStats(village);
      const { cost, timeSec } = getFieldUpgradeCost(field.type, effectiveLvl, stats.speedFactor);
      if (!canAfford(village, cost)) {
        showToast('❌ 资源不足，无法加入队列！');
        return;
      }
      spendResources(village, cost);
      const newTask = {
        targetId: field.id,
        buildingType: field.type,
        targetLevel: effectiveLvl + 1,
        remainingSec: timeSec,
        totalSec: timeSec
      };
      if (!track.active) {
        track.active = newTask;
        showToast(`🔨 [资源田施工] ${RESOURCE_META[field.type].name} → Lv.${newTask.targetLevel} 开始施工！`);
      } else {
        track.queued.push(newTask);
        showToast(`⏳ [资源田排队] ${RESOURCE_META[field.type].name} → Lv.${newTask.targetLevel} 已加入等待队列！`);
      }
      saveGame();
      renderAll();
    },
  
    enqueueBuildingUpgrade(slotId, buildingType) {
      const village = getCurrentVillage();
      const track = village.buildingTrack;
      if (track.queued.length >= 2) {
        showToast('⚠️ 村内建筑施工队已满（1施工 + 2排队），请等待队列推进！');
        return;
      }
      const eff = getEffectiveSlotState(village, slotId);
      const targetType = eff.type || buildingType;
      const meta = BUILDINGS_META[targetType];
      if (!meta) return;
      if (eff.level >= meta.maxLevel) {
        showToast(`⚠️ ${meta.name} 已达最高等级 (Lv.${meta.maxLevel})！`);
        return;
      }
      if (eff.level === 0) {
        const reqErr = checkBuildingRequirements(village, targetType);
        if (reqErr) {
          showToast(`⚠️ ${reqErr}`);
          return;
        }
      }
      const stats = getVillageStats(village);
      const { cost, timeSec } = getBuildingUpgradeCost(targetType, eff.level, stats.speedFactor);
      if (!canAfford(village, cost)) {
        showToast('❌ 资源不足，无法加入队列！');
        return;
      }
      spendResources(village, cost);
      const newTask = {
        targetId: slotId,
        buildingType: targetType,
        targetLevel: eff.level + 1,
        remainingSec: timeSec,
        totalSec: timeSec
      };
      if (!track.active) {
        track.active = newTask;
        showToast(`🔨 [村内施工] ${meta.name} → Lv.${newTask.targetLevel} 开始施工！`);
      } else {
        track.queued.push(newTask);
        showToast(`⏳ [村内排队] ${meta.name} → Lv.${newTask.targetLevel} 已加入等待队列！`);
      }
      saveGame();
      renderAll();
    },

    researchStorageCapacity() {
      const village = getCurrentVillage();
      const stats = getVillageStats(village);
      const research = getStorageResearchDetails(village, stats.speedFactor);
      if (!research.canResearch) {
        showToast(research.researchLevel >= STORAGE_RESEARCH_MAX_LEVEL
          ? '⚠️ 仓储扩容研发已达到20级上限！'
          : `⚠️ 需先将研发所升至 Lv.${research.targetLevel} 才能继续研发！`);
        return;
      }
      if (!canAfford(village, research.cost)) {
        showToast('❌ 资源不足，无法进行仓储扩容研发！');
        return;
      }

      spendResources(village, research.cost);
      village.researchLevels.storageCapacity = research.targetLevel;
      saveGame();
      renderAll();
      showToast(`🔬 仓储扩容研发升至 Lv.${research.targetLevel}，仓库与粮仓容量提高至 +${research.capacityBonus + STORAGE_RESEARCH_CAPACITY_PER_LEVEL}%！`);
    },
  
    cancelTrackTask(trackKey, slotRole, queueIndex = 0) {
      const village = getCurrentVillage();
      const track = village[trackKey];
      const stats = getVillageStats(village);
  
      if (slotRole === 'queued') {
        const qTask = track.queued[queueIndex];
        if (!qTask) return;
        const tail = track.queued.splice(queueIndex);
        const cancelledTasks = tail.filter((task, index) =>
          index === 0 || task.targetId === qTask.targetId
        );
        track.queued.push(...tail.filter((task, index) =>
          index > 0 && task.targetId !== qTask.targetId
        ));
        cancelledTasks.forEach(task => {
          const refund = trackKey === 'resourceTrack'
            ? getFieldUpgradeCost(task.buildingType, task.targetLevel - 1, stats.speedFactor).cost
            : getBuildingUpgradeCost(task.buildingType, task.targetLevel - 1, stats.speedFactor).cost;
          refundResources(village, stats, refund, 0.8);
        });
        showToast(`↩️ 已取消 ${cancelledTasks.length} 个排队任务，返还 80% 资源。`);
      } else if (slotRole === 'active') {
        const aTask = track.active;
        if (!aTask) return;
        const dependentTasks = track.queued.filter(task => task.targetId === aTask.targetId);
        track.queued = track.queued.filter(task => task.targetId !== aTask.targetId);
        dependentTasks.forEach(task => {
          const refundQ = trackKey === 'resourceTrack'
            ? getFieldUpgradeCost(task.buildingType, task.targetLevel - 1, stats.speedFactor).cost
            : getBuildingUpgradeCost(task.buildingType, task.targetLevel - 1, stats.speedFactor).cost;
          refundResources(village, stats, refundQ, 0.8);
        });
        const refundA = trackKey === 'resourceTrack'
          ? getFieldUpgradeCost(aTask.buildingType, aTask.targetLevel - 1, stats.speedFactor).cost
          : getBuildingUpgradeCost(aTask.buildingType, aTask.targetLevel - 1, stats.speedFactor).cost;
        refundResources(village, stats, refundA, 0.8);
  
        track.active = track.queued.length > 0 ? track.queued.shift() : null;
        showToast('↩️ 已取消当前施工任务，返还 80% 资源。');
      }
      saveGame();
      renderAll();
    },
  
    instantFinishTrack(trackKey) {
      const village = getCurrentVillage();
      const track = village[trackKey];
      if (!track.active && track.queued.length === 0) return;
      if (gameState.gold < INSTANT_FINISH_GOLD_COST) {
        showToast(`金币不足！秒完需要 ${INSTANT_FINISH_GOLD_COST}G。`);
        return;
      }
      gameState.gold -= INSTANT_FINISH_GOLD_COST;
      while (track.active || track.queued.length > 0) {
        if (!track.active) track.active = track.queued.shift();
        completeTrackActiveTask(village, trackKey);
      }
      saveGame();
      renderAll();
      showToast(`⚡ 已消耗 ${INSTANT_FINISH_GOLD_COST}G，完成整条施工队列！`);
    },
  
    trainSettler() {
      const village = getCurrentVillage();
      const stats = getVillageStats(village);
      const maxSettlers = stats.residenceLevel >= 10 ? 6 : (stats.residenceLevel >= 5 ? 3 : 0);
      if (village.settlers >= maxSettlers) {
        showToast('⚠️ 当前行宫等级可训练的拓荒者已达上限！');
        return;
      }
      const settlerCost = { wood: 1100, clay: 1300, iron: 1000, crop: 800 };
      if (!canAfford(village, settlerCost)) {
        showToast('❌ 训练拓荒者资源不足（需 1100木 1300泥 1000铁 800粮）');
        return;
      }
      spendResources(village, settlerCost);
      village.settlers += 1;
      saveGame();
      renderAll();
      showToast(`🚩 成功招募 1 名拓荒者！当前拥有 ${village.settlers}/3 名`);
    },
  
    foundNewVillage(x, y) {
      const village = getCurrentVillage();
      const tile = gameState.worldMap[`${x},${y}`];
      if (!tile || tile.kind !== 'empty') {
        showToast('❌ 该地块无法建立村庄！');
        return;
      }
      if (village.settlers < 3) {
        showToast('⚠️ 需要 3 名拓荒者才能建立新分村！');
        return;
      }
      const reqCp = getNextVillageCpRequirement();
      if (gameState.culturePoints < reqCp) {
        showToast(`⚠️ 文明度不足（需要 ${reqCp} 点文明度）！`);
        return;
      }
      const newId = `v_${gameState.villages.length + 1}`;
      const newIndex = gameState.villages.length + 1;
      const newVillage = createVillageObject({
        id: newId,
        name: `开拓分村 #${newIndex} (${tile.label.split(' ')[0]})`,
        x, y,
        isCapital: false,
        distribution: tile.distribution
      });
      village.settlers -= 3;
      gameState.villages.push(newVillage);
      gameState.worldMap[`${x},${y}`] = {
        x, y,
        kind: 'player_village',
        villageId: newId,
        distribution: tile.distribution,
        label: tile.label
      };
      gameState.currentVillageId = newId;
      saveGame();
      renderAll();
      showToast(`🎉 恭喜！新分村已在 (${x}, ${y}) 正式建立！`);
    },
  
    startOasisExpedition(x, y) {
      const village = getCurrentVillage();
      const tile = gameState.worldMap[`${x},${y}`];
      if (!tile || tile.kind !== 'oasis' || tile.ownerVillageId) return;
      const dx = Math.abs(x - village.x);
      const dy = Math.abs(y - village.y);
      if (dx > 3 || dy > 3) {
        showToast('⚠️ 只能勘探本村 7×7 视野范围（横纵坐标差 ≤ 3）内的绿洲！');
        return;
      }
      if ((village.oases || []).length >= 3) {
        showToast('⚠️ 每个村庄最多只能附属 3 片绿洲！');
        return;
      }
      if (village.activeExpedition) {
        showToast('⚠️ 本村勘探队正在执行另一项绿洲考察任务！');
        return;
      }
      const cost = { wood: 350, clay: 350, iron: 350, crop: 350 };
      if (!canAfford(village, cost)) {
        showToast('❌ 派遣勘探队需要每种资源各 350 点！');
        return;
      }
      spendResources(village, cost);
      const dist = Math.hypot(dx, dy);
      const duration = Math.max(15, Math.round(dist * 12));
      village.activeExpedition = { x, y, remainingSec: duration, totalSec: duration };
      saveGame();
      renderAll();
      showToast(`🧭 已向 (${x}, ${y}) 派出绿洲勘探队，预计 ${formatDuration(duration)} 后完成附属！`);
    },
  
    tradeWithNpcMerchant(x, y) {
      const village = getCurrentVillage();
      const stats = getVillageStats(village);
      if (stats.marketLevel <= 0) {
        showToast('⚠️ 请先在村庄中心建造【市场】后再与商站贸易！');
        return;
      }
      const tile = gameState.worldMap[`${x},${y}`];
      if (!tile || tile.kind !== 'npc_merchant') return;
      const tradeAmount = 300;
      if (village.resources[tile.wantRes] < tradeAmount) {
        showToast(`❌ 本村${RESOURCE_META[tile.wantRes].resName}不足 ${tradeAmount} 点！`);
        return;
      }
      village.resources[tile.wantRes] -= tradeAmount;
      const gainAmount = 360;
      if (tile.offerRes === 'crop') {
        village.resources.crop = Math.min(stats.granaryCap, village.resources.crop + gainAmount);
      } else {
        village.resources[tile.offerRes] = Math.min(stats.warehouseCap, village.resources[tile.offerRes] + gainAmount);
      }
      saveGame();
      renderAll();
      showToast(`⚖️ 商站贸易完成！支出 300 ${RESOURCE_META[tile.wantRes].resName}，获得 360 ${RESOURCE_META[tile.offerRes].resName}！`);
    },
  
    openMarketModal() {
      const village = getCurrentVillage();
      const stats = getVillageStats(village);
      if (stats.marketLevel <= 0) {
        showToast('⚠️ 请先在村庄中心建造【市场】！');
        return;
      }
      renderMarketModalContent({ gameState, village, stats });
      const modal = document.getElementById('market-modal');
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    },
  
    closeMarketModal() {
      const modal = document.getElementById('market-modal');
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    },
  
    npcEqualizeResources() {
      const village = getCurrentVillage();
      const stats = getVillageStats(village);
      const total = Math.floor(village.resources.wood + village.resources.clay + village.resources.iron + village.resources.crop);
      const each = Math.floor(total / 4);
      village.resources.wood = Math.min(stats.warehouseCap, each);
      village.resources.clay = Math.min(stats.warehouseCap, each);
      village.resources.iron = Math.min(stats.warehouseCap, each);
      village.resources.crop = Math.min(stats.granaryCap, each);
      saveGame();
      renderAll();
      renderMarketModalContent({ gameState, village, stats });
      showToast('✨ NPC 商人已完成 1:1 资源均衡置换！');
    },
  
    sendResourcesToVillage() {
      const village = getCurrentVillage();
      const stats = getVillageStats(village);
      const targetId = document.getElementById('transport-target-village').value;
      const targetV = gameState.villages.find(v => v.id === targetId);
      if (!targetV) return;
      const perType = stats.marketLevel * 250;
      const cost = { wood: perType, clay: perType, iron: perType, crop: perType };
      if (!canAfford(village, cost)) {
        showToast(`❌ 本村各项资源需至少拥有 ${perType} 点才能满载发车！`);
        return;
      }
      spendResources(village, cost);
      const tStats = getVillageStats(targetV);
      targetV.resources.wood = Math.min(tStats.warehouseCap, targetV.resources.wood + perType);
      targetV.resources.clay = Math.min(tStats.warehouseCap, targetV.resources.clay + perType);
      targetV.resources.iron = Math.min(tStats.warehouseCap, targetV.resources.iron + perType);
      targetV.resources.crop = Math.min(tStats.granaryCap, targetV.resources.crop + perType);
      saveGame();
      renderAll();
      showToast(`🚚 商队已将各 ${perType} 点资源运抵【${targetV.name}】！`);
    },
  
    switchCurrentVillage(villageId) {
      gameState.currentVillageId = villageId;
      selectedTarget = null;
      mobileSheetOpen = false;
      const v = getCurrentVillage();
      mapCenter = { x: v.x, y: v.y };
      saveGame();
      renderAll();
      showToast(`🏘️ 已切换至【${v.name}】`);
    },
  
    selectResidenceSlot() {
      const village = getCurrentVillage();
      const resSlot = village.slots.find(s => s.type === 'residence');
      if (resSlot) {
        selectedTarget = { kind: 'slot', id: resSlot.id };
        mobileSheetOpen = true;
        renderAll();
      } else {
        const emptySlot = village.slots.find(s => !s.type);
        if (emptySlot) {
          selectedTarget = { kind: 'slot', id: emptySlot.id };
          mobileSheetOpen = true;
          renderAll();
          showToast('💡 请在列表中选择并建造【行宫】');
        }
      }
    },
  
    jumpToInputCoords() {
      const x = Math.max(MAP_MIN, Math.min(MAP_MAX, parseInt(document.getElementById('jump-x').value, 10) || 25));
      const y = Math.max(MAP_MIN, Math.min(MAP_MAX, parseInt(document.getElementById('jump-y').value, 10) || 25));
      mapCenter = { x, y };
      selectedTarget = { kind: 'map', x, y };
      mobileSheetOpen = true;
      renderAll();
    },
  
    centerMapOnCurrentVillage() {
      const v = getCurrentVillage();
      mapCenter = { x: v.x, y: v.y };
      selectedTarget = { kind: 'map', x: v.x, y: v.y };
      mobileSheetOpen = true;
      renderAll();
    },
  
    confirmResetModal() {
      const m = document.getElementById('reset-modal');
      m.classList.remove('hidden');
      m.classList.add('flex');
    },
  
    closeResetModal() {
      const m = document.getElementById('reset-modal');
      m.classList.add('hidden');
      m.classList.remove('flex');
    },
  
    executeResetGame() {
      localStorage.removeItem(SAVE_KEY);
      localStorage.removeItem(SAVE_BACKUP_KEY);
      gameState = createInitialState();
      selectedTarget = { kind: 'field', id: 0 };
      mapCenter = { x: 25, y: 25 };
      saveGame();
      window.closeResetModal();
      window.switchTab('resources');
      showToast('🔄 游戏已重置为全新开局！');
    }
  });
  
  function setupMapInteractions() {
    const viewport = document.getElementById('map-viewport');
    let pointerDown = false;
    let moved = false;
  
    const onStart = (clientX, clientY) => {
      pointerDown = true;
      moved = false;
      isDraggingMap = false;
      dragStartMouse = { x: clientX, y: clientY };
      dragStartCenter = { ...mapCenter };
    };
  
    const onMove = (clientX, clientY) => {
      if (!pointerDown) return;
      const dxPx = clientX - dragStartMouse.x;
      const dyPx = clientY - dragStartMouse.y;
      if (Math.abs(dxPx) > 8 || Math.abs(dyPx) > 8) {
        moved = true;
        isDraggingMap = true;
      }
      if (moved) {
        const cellSize = viewport.clientWidth / 9;
        const deltaX = Math.round(-dxPx / cellSize);
        const deltaY = Math.round(dyPx / cellSize);
        const nextX = Math.max(MAP_MIN, Math.min(MAP_MAX, dragStartCenter.x + deltaX));
        const nextY = Math.max(MAP_MIN, Math.min(MAP_MAX, dragStartCenter.y + deltaY));
        if (nextX !== mapCenter.x || nextY !== mapCenter.y) {
          mapCenter = { x: nextX, y: nextY };
          renderAll();
        }
      }
    };
  
    const onEnd = () => {
      pointerDown = false;
      setTimeout(() => { isDraggingMap = false; }, 50);
    };
  
    viewport.addEventListener('mousedown', e => onStart(e.clientX, e.clientY));
    window.addEventListener('mousemove', e => onMove(e.clientX, e.clientY));
    window.addEventListener('mouseup', onEnd);
  
    viewport.addEventListener('touchstart', e => {
      if (e.touches.length === 1) onStart(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    viewport.addEventListener('touchmove', e => {
      if (e.touches.length === 1) onMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    viewport.addEventListener('touchend', onEnd);
  
    const minimap = document.getElementById('minimap-canvas');
    minimap.addEventListener('click', e => {
      const rect = minimap.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      const relY = (e.clientY - rect.top) / rect.height;
      const gx = Math.max(MAP_MIN, Math.min(MAP_MAX, Math.round(MAP_MIN + relX * (MAP_SIZE - 1))));
      const gy = Math.max(MAP_MIN, Math.min(MAP_MAX, Math.round(MAP_MAX - relY * (MAP_SIZE - 1))));
      mapCenter = { x: gx, y: gy };
      selectedTarget = { kind: 'map', x: gx, y: gy };
      mobileSheetOpen = true;
      renderAll();
    });
  }
  
  function getResourceDistributionTotal(distribution) {
    return Object.keys(RESOURCE_META).reduce((total, type) => total + distribution[type], 0);
  }

  function getResourceDistributionFromFields(fields) {
    const distribution = { wood: 0, clay: 0, iron: 0, crop: 0 };
    fields.forEach(field => {
      if (Object.prototype.hasOwnProperty.call(distribution, field.type)) {
        distribution[field.type]++;
      }
    });
    return distribution;
  }

  function formatResourceDistributionLabel(distribution, label, wasExpanded) {
    const suffixIndex = typeof label === 'string' ? label.indexOf(' ') : -1;
    let suffix = suffixIndex < 0 ? '' : label.slice(suffixIndex);
    if (wasExpanded) {
      suffix = suffix.replace('(十二田)', '(九田)').replace('(十八田)', '(十五田)');
    }
    return `${distribution.wood}-${distribution.clay}-${distribution.iron}-${distribution.crop}${suffix}`;
  }

  function restoreOriginalResourceFields(state) {
    const fieldLimit = FIELD_RING_POSITIONS.length;
    const expandedFieldCount = fieldLimit + 12;
    let changed = false;

    state.villages.forEach(village => {
      const originalFields = village.fields;
      const fields = originalFields.slice(0, fieldLimit);
      const fieldsRemoved = fields.length !== originalFields.length;
      const distributionWasExpanded = village.distribution &&
        getResourceDistributionTotal(village.distribution) === expandedFieldCount;
      if (fieldsRemoved) {
        village.fields = fields;
        changed = true;
      }
      if (fieldsRemoved || distributionWasExpanded) {
        village.distribution = getResourceDistributionFromFields(fields);
        changed = true;
      }

      const track = village.resourceTrack;
      if (!track) return;
      const fieldIds = new Set(fields.map(field => field.id));
      const cancelledTasks = [];
      if (track.active && !fieldIds.has(track.active.targetId)) {
        cancelledTasks.push(track.active);
        track.active = null;
      }
      track.queued = track.queued.filter(task => {
        if (fieldIds.has(task.targetId)) return true;
        cancelledTasks.push(task);
        return false;
      });

      if (cancelledTasks.length > 0) {
        const stats = getVillageStats(village);
        cancelledTasks.forEach(task => {
          const { cost } = getFieldUpgradeCost(task.buildingType, task.targetLevel - 1, stats.speedFactor);
          refundResources(village, stats, cost, 0.8);
        });
        changed = true;
      }
      if (!track.active && track.queued.length > 0) {
        track.active = track.queued.shift();
      }
    });

    Object.values(state.worldMap).forEach(tile => {
      if (tile.kind === 'player_village') {
        const village = state.villages.find(item => item.id === tile.villageId);
        if (!village) return;
        const expectedLabel = formatResourceDistributionLabel(village.distribution, tile.label, false);
        if (!tile.distribution ||
            getResourceDistributionTotal(tile.distribution) !== 18 ||
            Object.keys(RESOURCE_META).some(type => tile.distribution[type] !== village.distribution[type]) ||
            tile.label !== expectedLabel) {
          tile.distribution = { ...village.distribution };
          tile.label = expectedLabel;
          changed = true;
        }
        return;
      }

      if (tile.distribution && getResourceDistributionTotal(tile.distribution) === expandedFieldCount) {
        const distribution = {};
        Object.keys(RESOURCE_META).forEach(type => {
          distribution[type] = tile.distribution[type] - 3;
        });
        tile.distribution = distribution;
        tile.label = formatResourceDistributionLabel(distribution, tile.label, true);
        changed = true;
      }
    });

    return changed;
  }

  function loadGame() {
    let raw;
    try {
      raw = localStorage.getItem(SAVE_KEY);
      if (raw === null) {
        raw = localStorage.getItem(SAVE_BACKUP_KEY);
        if (raw !== null) {
          localStorage.setItem(SAVE_KEY, raw);
        }
      }
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.villages && parsed.villages.length > 0 && parsed.worldMap) {
          gameState = parsed;
          let stateChanged = false;
          const savedGold = Number(gameState.gold);
          const gold = gameState.gold !== undefined && gameState.gold !== null && Number.isFinite(savedGold)
            ? Math.max(0, Math.floor(savedGold))
            : STARTING_GOLD;
          if (gameState.gold !== gold) {
            stateChanged = true;
          }
          gameState.gold = gold;
          gameState.villages.forEach(village => {
            ['resourceTrack', 'buildingTrack'].forEach(trackKey => {
              const track = village[trackKey];
              if (!Array.isArray(track.queued)) {
                track.queued = track.queued ? [track.queued] : [];
              }
            });
          });
          stateChanged = restoreOriginalResourceFields(gameState) || stateChanged;
          gameState.villages.forEach(village => {
            const institute = village.slots.find(slot => slot.type === 'research_institute');
            const maxResearchLevel = Math.min(STORAGE_RESEARCH_MAX_LEVEL, institute ? institute.level : 0);
            const savedResearchLevel = village.researchLevels
              ? village.researchLevels.storageCapacity
              : undefined;
            const researchLevel = Math.min(maxResearchLevel, Math.max(0, Math.floor(Number(savedResearchLevel) || 0)));
            if (!village.researchLevels || savedResearchLevel !== researchLevel) {
              stateChanged = true;
            }
            village.researchLevels = {
              ...(village.researchLevels || {}),
              storageCapacity: researchLevel
            };
          });
          const now = Date.now();
          const elapsedSec = Math.min(3600 * 8, Math.max(0, (now - gameState.lastTick) / 1000));
          gameState.lastTick = now;
          if (elapsedSec > 2) {
            simulateElapsedTime(elapsedSec);
            showToast(`欢迎回来！已结算离线 ${formatDuration(Math.floor(elapsedSec))} 的双线建造与资源产出。`);
          }
          if (stateChanged) saveGame();
          return true;
        }
        throw new Error('存档格式无效');
      }
    } catch (e) {
      console.error('读取存档失败，未覆盖原存档:', e);
      try {
        const backup = localStorage.getItem(SAVE_BACKUP_KEY);
        if (backup && backup !== raw) {
          localStorage.setItem(SAVE_KEY, backup);
          return loadGame();
        }
      } catch (backupError) {
        console.error('读取存档备份失败:', backupError);
      }
      return false;
    }
    gameState = createInitialState();
    saveGame();
    return true;
  }
  
  function init() {
    if (!loadGame()) {
      showToast('❌ 存档读取失败，已保留原存档。请检查开发者控制台。');
      return;
    }
    setupMapInteractions();
  
    document.getElementById('village-selector').addEventListener('change', e => {
      window.switchCurrentVillage(e.target.value);
    });
  
    selectedTarget = { kind: 'field', id: 0 };
    mobileSheetOpen = false;
    window.switchTab('resources');
  
    let lastFrameTime = Date.now();
    let saveCounter = 0;
  
    setInterval(() => {
      const now = Date.now();
      const dt = (now - lastFrameTime) / 1000;
      lastFrameTime = now;
  
      const constructionCompleted = simulateElapsedTime(dt);
      const village = getCurrentVillage();
      renderTopBar({
        gameState,
        village,
        stats: getVillageStats(village),
        reqCp: getNextVillageCpRequirement()
      });
      renderDualTracks(village, gameState.gold);
      if (constructionCompleted || (activeTab === 'map' && village.activeExpedition)) {
        renderAll();
      }
  
      saveCounter++;
      if (saveCounter >= 20) {
        saveGame();
        saveCounter = 0;
      }
    }, 250);
  }
  
  init();