import {
    BUILDINGS_META,
    FAST_FORWARD_GOLD_COST,
    FIELD_PRODUCTION_TABLE,
    FIELD_RING_POSITIONS,
    INSTANT_FINISH_GOLD_COST,
    MAP_MAX,
    MAP_MIN,
    MAP_SIZE,
    RESOURCE_META
  } from './config.js';
  
  export function formatDuration(sec) {
    if (sec <= 0) return '00:00';
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) {
      return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  
  export function showToast(msg) {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = 'bg-[#3b2512] text-amber-50 border border-amber-400/50 px-3.5 py-2 rounded-xl shadow-lg text-xs font-medium transition-opacity duration-300';
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 300);
    }, 2800);
  }
  
  export function syncMobileSheetVisibility(mobileSheetOpen, selectedTarget) {
    const panel = document.getElementById('inspector-panel');
    const backdrop = document.getElementById('mobile-sheet-backdrop');
    if (!panel || !backdrop) return;
  
    if (mobileSheetOpen && selectedTarget) {
      panel.classList.add('sheet-open');
      backdrop.classList.remove('hidden');
    } else {
      panel.classList.remove('sheet-open');
      backdrop.classList.add('hidden');
    }
  }
  
  export function renderTopBar({ gameState, village, stats, reqCp }) {
    const updateResDisplay = (id, wrapId, meterId, val, cap) => {
      document.getElementById(id).textContent = Math.floor(val).toLocaleString();
      const wrap = document.getElementById(wrapId);
      const ratio = cap > 0 ? val / cap : 0;
      const percentage = Math.min(100, Math.max(0, ratio * 100));
      const meter = document.getElementById(meterId);
      meter.style.setProperty('--resource-fill', `${percentage}%`);
      meter.setAttribute('aria-valuenow', String(Math.round(percentage)));
      meter.title = `${Math.floor(val).toLocaleString()} / ${cap.toLocaleString()} (${Math.round(percentage)}%)`;
      if (ratio >= 0.999) {
        wrap.className = 'text-sm font-bold text-red-700';
      } else if (ratio >= 0.85) {
        wrap.className = 'text-sm font-bold text-amber-700';
      } else {
        wrap.className = 'text-sm font-bold text-stone-900';
      }
    };
  
    updateResDisplay('res-wood', 'res-wood-wrap', 'res-wood-meter', village.resources.wood, stats.warehouseCap);
    updateResDisplay('res-clay', 'res-clay-wrap', 'res-clay-meter', village.resources.clay, stats.warehouseCap);
    updateResDisplay('res-iron', 'res-iron-wrap', 'res-iron-meter', village.resources.iron, stats.warehouseCap);
    updateResDisplay('res-crop', 'res-crop-wrap', 'res-crop-meter', village.resources.crop, stats.granaryCap);
  
    document.getElementById('cap-warehouse').textContent = stats.warehouseCap.toLocaleString();
    document.getElementById('cap-warehouse-2').textContent = stats.warehouseCap.toLocaleString();
    document.getElementById('cap-warehouse-3').textContent = stats.warehouseCap.toLocaleString();
    document.getElementById('cap-granary').textContent = stats.granaryCap.toLocaleString();
  
    document.getElementById('prod-wood').textContent = `+${stats.prodPerHour.wood}/h`;
    document.getElementById('prod-clay').textContent = `+${stats.prodPerHour.clay}/h`;
    document.getElementById('prod-iron').textContent = `+${stats.prodPerHour.iron}/h`;
  
    const cropEl = document.getElementById('prod-crop');
    const net = stats.prodPerHour.cropNet;
    cropEl.textContent = `${net >= 0 ? '+' : ''}${net}/h`;
    cropEl.className = net >= 0
      ? 'text-xs font-bold text-emerald-700 bg-emerald-100/80 px-1.5 py-0.5 rounded'
      : 'text-xs font-bold text-red-700 bg-red-100 px-1.5 py-0.5 rounded';
  
    document.getElementById('village-pop').textContent = stats.pop;
    document.getElementById('village-coords-badge').textContent = `(${village.x} | ${village.y})`;
    document.getElementById('village-type-badge').textContent = `${village.distribution.wood}-${village.distribution.clay}-${village.distribution.iron}-${village.distribution.crop} ${village.isCapital ? '主村' : '分村'}`;
  
    document.getElementById('cp-display').textContent = `${Math.floor(gameState.culturePoints).toLocaleString()} / ${reqCp.toLocaleString()}`;
    document.getElementById('cp-rate-display').textContent = `(+${stats.cpPerDay}/天)`;
    document.getElementById('gold-display').textContent = `${gameState.gold}G`;
    document.getElementById('fast-forward-button').disabled = gameState.gold < FAST_FORWARD_GOLD_COST;
  
    const selector = document.getElementById('village-selector');
    if (selector.options.length !== gameState.villages.length) {
      selector.innerHTML = gameState.villages.map(v =>
        `<option value="${v.id}">${v.name} (${v.x}|${v.y})</option>`
      ).join('');
    }
    selector.value = village.id;
  
    document.querySelectorAll('.scale-btn').forEach(btn => {
      const s = Number(btn.dataset.scale);
      if (s === gameState.timeScale) {
        btn.className = 'scale-btn px-1.5 md:px-2 py-0.5 md:py-1 rounded-md font-bold transition bg-amber-500 text-stone-950 shadow-xs';
      } else {
        btn.className = 'scale-btn px-1.5 md:px-2 py-0.5 md:py-1 rounded-md font-medium transition text-amber-100/80 hover:text-white';
      }
    });
  }
  
  function renderSingleTrack(track, trackKey, badgeId, bodyId, gold) {
    const count = (track.active ? 1 : 0) + track.queued.length;
    document.getElementById(badgeId).textContent = `${count} / 3 槽位`;
    const bodyEl = document.getElementById(bodyId);
  
    const getTaskTitle = (task) => {
      if (trackKey === 'resourceTrack') {
        const m = RESOURCE_META[task.buildingType];
        return `${m.icon} ${m.name} #${task.targetId + 1}`;
      }
      const m = BUILDINGS_META[task.buildingType];
      return `${m.icon} ${m.name}`;
    };
  
    let activeHtml = '';
    if (track.active) {
      const pct = Math.min(100, Math.max(0, ((track.active.totalSec - track.active.remainingSec) / track.active.totalSec) * 100));
      activeHtml = `
        <div class="bg-white/95 border border-stone-300 rounded-md p-1.5 space-y-1 shadow-2xs">
          <div class="flex items-center justify-between gap-1">
            <span class="font-bold text-[11px] text-stone-900 truncate">
              🔨 ${getTaskTitle(track.active)} <span class="text-emerald-700">→ Lv.${track.active.targetLevel}</span>
            </span>
            <span class="font-mono text-[11px] font-bold text-emerald-800 shrink-0">
              ${formatDuration(Math.ceil(track.active.remainingSec))}
            </span>
          </div>
          <div class="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
            <div class="h-full bg-gradient-to-r from-emerald-600 to-lime-500 transition-all duration-200" style="width: ${pct}%"></div>
          </div>
          <div class="flex items-center justify-end gap-1.5 pt-0.5">
            <button onclick="cancelTrackTask('${trackKey}', 'active')" class="px-1.5 py-0.5 rounded bg-stone-200 hover:bg-stone-300 text-stone-700 text-[10px] font-semibold">
              取消(返80%)
            </button>
            <button onclick="instantFinishTrack('${trackKey}')" ${gold < INSTANT_FINISH_GOLD_COST ? 'disabled' : ''} class="travian-btn-gold px-2 py-0.5 rounded text-[10px] font-semibold">
              ⚡ 全部秒完 (${INSTANT_FINISH_GOLD_COST}G)
            </button>
          </div>
        </div>
      `;
    }
  
    const queuedHtml = track.queued.map((task, index) => `
        <div class="bg-amber-50/95 border border-amber-300/80 rounded-md px-2 py-1 flex items-center justify-between gap-1">
          <div class="truncate flex items-center gap-1">
            <span class="text-[10px] font-bold text-amber-800 shrink-0">⏳ 排队 ${index + 1}:</span>
            <span class="text-[11px] font-semibold text-stone-800 truncate">
              ${getTaskTitle(task)} <span class="text-amber-700">→ Lv.${task.targetLevel}</span>
            </span>
          </div>
          <button onclick="cancelTrackTask('${trackKey}', 'queued', ${index})" class="px-1.5 py-0.5 rounded bg-stone-200 hover:bg-stone-300 text-stone-700 text-[10px] font-semibold shrink-0">
            取消
          </button>
        </div>
      `).join('');
  
    bodyEl.innerHTML = activeHtml + queuedHtml;
  }
  
  export function renderDualTracks(village, gold) {
    const resTrack = village.resourceTrack;
    const bldTrack = village.buildingTrack;
  
    const hasResTask = Boolean(resTrack.active || resTrack.queued.length);
    const hasBldTask = Boolean(bldTrack.active || bldTrack.queued.length);
  
    const wrapperPanel = document.getElementById('construction-queues-panel');
    const resCard = document.getElementById('res-track-card');
    const bldCard = document.getElementById('bld-track-card');
    const tracksGrid = document.getElementById('active-tracks-grid');
  
    if (!hasResTask && !hasBldTask) {
      wrapperPanel.classList.add('hidden');
      resCard.classList.add('hidden');
      bldCard.classList.add('hidden');
      return;
    }
  
    wrapperPanel.classList.remove('hidden');
    tracksGrid.className = (hasResTask && hasBldTask)
      ? 'p-2.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-2 tabular-nums'
      : 'p-2.5 grid grid-cols-1 gap-2 tabular-nums';
  
    if (hasResTask) {
      resCard.classList.remove('hidden');
      renderSingleTrack(resTrack, 'resourceTrack', 'res-track-badge', 'res-track-body', gold);
    } else {
      resCard.classList.add('hidden');
    }
  
    if (hasBldTask) {
      bldCard.classList.remove('hidden');
      renderSingleTrack(bldTrack, 'buildingTrack', 'bld-track-badge', 'bld-track-body', gold);
    } else {
      bldCard.classList.add('hidden');
    }
  }
  
  export function renderResourcesView({ village, stats, selectedTarget, onSelectField }) {
    const d = village.distribution;
    document.getElementById('field-distribution-summary').innerHTML = `
      <span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 border border-emerald-300">🪵 ${d.wood}木</span>
      <span class="px-2 py-0.5 rounded bg-orange-100 text-orange-900 border border-orange-300">🧱 ${d.clay}泥</span>
      <span class="px-2 py-0.5 rounded bg-slate-200 text-slate-900 border border-slate-300">⛏️ ${d.iron}铁</span>
      <span class="px-2 py-0.5 rounded bg-yellow-100 text-yellow-900 border border-yellow-300">🌾 ${d.crop}农田</span>
    `;
  
    document.getElementById('bonus-wood').textContent = `+${stats.bonus.wood}%`;
    document.getElementById('bonus-clay').textContent = `+${stats.bonus.clay}%`;
    document.getElementById('bonus-iron').textContent = `+${stats.bonus.iron}%`;
    document.getElementById('bonus-crop').textContent = `+${stats.bonus.crop}%`;
  
    const container = document.getElementById('resource-fields-container');
    container.innerHTML = '';
  
    village.fields.slice(0, FIELD_RING_POSITIONS.length).forEach((field, idx) => {
      const pos = FIELD_RING_POSITIONS[idx];
      const meta = RESOURCE_META[field.type];
      const isActive = village.resourceTrack.active && village.resourceTrack.active.targetId === field.id;
      const isQueued = village.resourceTrack.queued.some(task => task.targetId === field.id);
      const isSelected = selectedTarget && selectedTarget.kind === 'field' && selectedTarget.id === field.id;
  
      const btn = document.createElement('button');
      btn.style.left = `${pos.x}%`;
      btn.style.top = `${pos.y}%`;
      btn.onclick = () => onSelectField(field.id);
  
      let statusBadge = '';
      if (isActive) statusBadge = '🔨';
      else if (isQueued) statusBadge = '⏳';
  
      btn.className = `res-node absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 md:w-13 md:h-13 rounded-full bg-gradient-to-b ${meta.bg} border-2 ${isSelected ? 'border-amber-300 ring-4 ring-amber-400/80' : meta.border} shadow-md flex flex-col items-center justify-center text-white cursor-pointer tabular-nums`;
      btn.innerHTML = `
        <span class="text-xs md:text-base leading-none">${meta.icon}</span>
        <span class="text-[10px] md:text-[11px] font-extrabold leading-tight mt-0.5 ${isActive ? 'text-amber-300 animate-pulse' : (isQueued ? 'text-sky-200' : 'text-white')}">
          ${statusBadge}${field.level}
        </span>
      `;
      container.appendChild(btn);
    });
  }
  
  export function renderVillageView({ village, stats, selectedTarget, onSelectSlot }) {
    document.getElementById('mb-speed-bonus').textContent = `${Math.round(stats.speedFactor * 100)}%`;
    document.getElementById('market-quick-status').textContent = stats.marketLevel > 0
      ? `市场 Lv.${stats.marketLevel} (可用商人 ${stats.marketLevel} 名)`
      : '建造市场后解锁NPC 1:1置换与运输';
    document.getElementById('settler-quick-status').textContent = `当前拓荒者: ${village.settlers} / 3 名 (行宫 Lv.${stats.residenceLevel})`;
  
    const grid = document.getElementById('village-slots-grid');
    grid.innerHTML = '';
  
    village.slots.forEach(slot => {
      const isActive = village.buildingTrack.active && village.buildingTrack.active.targetId === slot.id;
      const queuedTask = village.buildingTrack.queued.find(task => task.targetId === slot.id);
      const isQueued = Boolean(queuedTask);
      const isSelected = selectedTarget && selectedTarget.kind === 'slot' && selectedTarget.id === slot.id;
  
      const displayType = slot.type
        || (isActive ? village.buildingTrack.active.buildingType : (isQueued ? queuedTask.buildingType : null));
  
      const card = document.createElement('button');
      card.onclick = () => onSelectSlot(slot.id);
  
      if (displayType) {
        const meta = BUILDINGS_META[displayType];
        const badgePrefix = isActive ? '🔨' : (isQueued ? '⏳' : 'Lv.');
        card.className = `parchment-card rounded-xl p-1.5 md:p-2 flex flex-col items-center justify-between min-h-[72px] md:min-h-[84px] transition hover:border-amber-700 cursor-pointer relative tabular-nums ${isSelected ? 'ring-2 ring-amber-600 bg-amber-50' : ''}`;
        card.innerHTML = `
          <span class="absolute top-1 right-1 text-[9px] md:text-[10px] font-bold px-1 md:px-1.5 py-0.2 rounded ${isActive ? 'bg-emerald-700 text-white' : (isQueued ? 'bg-amber-600 text-white' : 'bg-amber-800 text-amber-100')}">
            ${badgePrefix}${slot.level}
          </span>
          <span class="text-xl md:text-2xl mt-2">${meta.icon}</span>
          <span class="text-[10px] md:text-[11px] font-bold text-stone-800 text-center leading-tight mt-1">${meta.name}</span>
        `;
      } else {
        card.className = `rounded-xl p-1.5 md:p-2 flex flex-col items-center justify-center min-h-[72px] md:min-h-[84px] border-2 border-dashed transition cursor-pointer ${isSelected ? 'border-amber-600 bg-amber-100/70' : 'border-[#bfa880] bg-[#efe3c8]/60 hover:bg-[#e8d7b5]'}`;
        card.innerHTML = `
          <span class="text-base md:text-lg text-[#8c6d43] opacity-75">＋</span>
          <span class="text-[9px] md:text-[10px] font-medium text-[#755832] mt-1">空地 #${slot.id + 1}</span>
        `;
      }
  
      grid.appendChild(card);
    });
  }
  
  export function drawMinimap(worldMap, mapCenter) {
    const canvas = document.getElementById('minimap-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const scale = 3;
  
    ctx.fillStyle = '#c5d696';
    ctx.fillRect(0, 0, 150, 150);
  
    for (let y = MAP_MIN; y <= MAP_MAX; y++) {
      for (let x = MAP_MIN; x <= MAP_MAX; x++) {
        const tile = worldMap[`${x},${y}`];
        if (!tile) continue;
        const px = (x - MAP_MIN) * scale;
        const py = (MAP_MAX - y) * scale;
  
        if (tile.kind === 'player_village') {
          ctx.fillStyle = '#d97706';
          ctx.fillRect(px, py, scale, scale);
        } else if (tile.kind === 'oasis') {
          ctx.fillStyle = '#15803d';
          ctx.fillRect(px, py, scale, scale);
        } else if (tile.kind === 'npc_merchant') {
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(px, py, scale, scale);
        } else if (!tile.label.startsWith('4-4-4-6')) {
          ctx.fillStyle = '#eab308';
          ctx.fillRect(px, py, scale, scale);
        }
      }
    }
  
    const vx = (mapCenter.x - 4 - MAP_MIN) * scale;
    const vy = (MAP_MAX - (mapCenter.y + 4)) * scale;
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(vx, vy, 9 * scale, 9 * scale);
  }
  
  export function renderMapView({ worldMap, village, mapCenter, selectedTarget, isDraggingMap, onSelectTile }) {
    document.getElementById('map-center-label').textContent = `(${mapCenter.x}, ${mapCenter.y})`;
    document.getElementById('jump-x').value = mapCenter.x;
    document.getElementById('jump-y').value = mapCenter.y;
  
    const oases = village.oases || [];
    document.getElementById('village-oasis-count').textContent = oases.length;
    const oasisListEl = document.getElementById('village-oasis-list');
    let listHtml = '';
  
    if (village.activeExpedition) {
      const exp = village.activeExpedition;
      listHtml += `
        <div class="bg-amber-100 border border-amber-300 px-2 py-1.5 rounded text-amber-950 font-semibold tabular-nums">
          🧭 勘探队前往 (${exp.x},${exp.y}) · 剩余 ${formatDuration(Math.ceil(exp.remainingSec))}
        </div>
      `;
    }
  
    if (oases.length === 0 && !village.activeExpedition) {
      listHtml = `<p class="italic text-stone-400">暂无附属绿洲（点击地图 7×7 范围内绿洲即可派遣勘探队）</p>`;
    } else {
      listHtml += oases.map(key => {
        const t = worldMap[key];
        const bonusTxt = t.secondType
          ? `+${t.bonus}%${RESOURCE_META[t.oasisType].resName} +${t.secondBonus}%${RESOURCE_META[t.secondType].resName}`
          : `+${t.bonus}%${RESOURCE_META[t.oasisType].resName}`;
        return `<div class="flex justify-between items-center bg-emerald-50 border border-emerald-200 px-2 py-1 rounded">
          <span class="font-semibold text-emerald-900 truncate">${RESOURCE_META[t.oasisType].icon} (${t.x},${t.y})</span>
          <span class="font-bold text-emerald-700 shrink-0">${bonusTxt}</span>
        </div>`;
      }).join('');
    }
    oasisListEl.innerHTML = listHtml;
  
    const container = document.getElementById('map-grid-container');
    container.innerHTML = '';
  
    for (let dy = 4; dy >= -4; dy--) {
      for (let dx = -4; dx <= 4; dx++) {
        const gx = mapCenter.x + dx;
        const gy = mapCenter.y + dy;
        const cell = document.createElement('div');
  
        if (gx < MAP_MIN || gx > MAP_MAX || gy < MAP_MIN || gy > MAP_MAX) {
          cell.className = 'border border-[#9bb068]/40 bg-[#4b5932] flex items-center justify-center text-[9px] text-stone-400';
          cell.textContent = '边界';
          container.appendChild(cell);
          continue;
        }
  
        const tile = worldMap[`${gx},${gy}`];
        const isSelected = selectedTarget && selectedTarget.kind === 'map' && selectedTarget.x === gx && selectedTarget.y === gy;
        const isInVillage7x7 = Math.abs(gx - village.x) <= 3 && Math.abs(gy - village.y) <= 3;
  
        let bgClass = 'bg-[#d8e3b8] hover:bg-[#e5efd0]';
        let icon = '';
        let subText = `${gx},${gy}`;
  
        if (tile.kind === 'player_village') {
          bgClass = 'bg-amber-400/90 hover:bg-amber-300';
          icon = '🏰';
          subText = '我方';
        } else if (tile.kind === 'oasis') {
          bgClass = tile.ownerVillageId ? 'bg-emerald-300/90' : 'bg-emerald-600/25 hover:bg-emerald-500/35';
          icon = RESOURCE_META[tile.oasisType].icon;
          subText = `+${tile.bonus}%`;
        } else if (tile.kind === 'npc_merchant') {
          bgClass = 'bg-sky-600/25 hover:bg-sky-500/35';
          icon = '⛺';
          subText = '商站';
        } else if (tile.kind === 'empty' && !tile.label.startsWith('4-4-4-6')) {
          bgClass = 'bg-amber-200/75 hover:bg-amber-200';
          icon = '🌾';
          subText = tile.label.split(' ')[0];
        }
  
        cell.className = `border border-[#8ca35b]/60 flex flex-col items-center justify-center cursor-pointer relative transition select-none tabular-nums ${bgClass} ${isSelected ? 'ring-2 ring-inset ring-red-600 z-10' : ''}`;
        cell.innerHTML = `
          ${isInVillage7x7 && tile.kind === 'oasis' && !tile.ownerVillageId ? '<span class="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-emerald-600"></span>' : ''}
          <span class="text-sm md:text-base leading-none">${icon}</span>
          <span class="text-[9px] font-mono text-stone-800 leading-none mt-0.5">${subText}</span>
        `;
  
        cell.onclick = () => {
          if (!isDraggingMap()) {
            onSelectTile(gx, gy);
          }
        };
  
        container.appendChild(cell);
      }
    }
  
    drawMinimap(worldMap, mapCenter);
  }
  
  export function renderInspector({
    gameState,
    village,
    stats,
    selectedTarget,
    mobileSheetOpen,
    helpers
  }) {
    const titleEl = document.getElementById('inspector-title');
    const subEl = document.getElementById('inspector-subtitle');
    const bodyEl = document.getElementById('inspector-body');
  
    syncMobileSheetVisibility(mobileSheetOpen, selectedTarget);
  
    if (!selectedTarget) {
      titleEl.textContent = '📋 详情与操作面板';
      subEl.textContent = '未选择目标';
      bodyEl.innerHTML = `
        <div class="text-center py-6 text-stone-500 text-xs space-y-2">
          <div class="text-2xl">👆</div>
          <p>点击任意 <strong>资源田</strong>、<strong>村庄槽位</strong> 或 <strong>地图坐标</strong> 查看详情与操作。</p>
        </div>
      `;
      return;
    }
  
    if (selectedTarget.kind === 'field') {
      const field = village.fields.find(f => f.id === selectedTarget.id);
      if (!field) return;
      const meta = RESOURCE_META[field.type];
      const maxLvl = village.isCapital ? 12 : 10;
      const effLvl = helpers.getEffectiveFieldLevel(village, field.id);
      const track = village.resourceTrack;
      const trackFull = track.queued.length >= 2;
  
      const curProd = FIELD_PRODUCTION_TABLE[field.level];
      const targetNextLvl = effLvl + 1;
      const nextProd = effLvl < maxLvl ? FIELD_PRODUCTION_TABLE[targetNextLvl] : FIELD_PRODUCTION_TABLE[maxLvl];
  
      titleEl.textContent = `${meta.icon} ${meta.name} #${field.id + 1}`;
      subEl.textContent = effLvl > field.level
        ? `当前 Lv.${field.level} (队列已排至 Lv.${effLvl})`
        : `当前等级: ${field.level} / ${maxLvl}`;
  
      if (effLvl >= maxLvl) {
        bodyEl.innerHTML = `
          <div class="space-y-3 text-xs tabular-nums">
            <div class="parchment-card p-3 rounded-lg">
              <div class="text-stone-600">当前基础产量</div>
              <div class="text-lg font-bold text-emerald-700 mt-0.5">+${curProd} ${meta.resName} / 小时</div>
            </div>
            <div class="p-3 rounded-lg bg-amber-100 border border-amber-300 text-amber-900 font-semibold text-center">
              🏆 该资源田已达到（或已排队至）最高等级 Lv.${maxLvl}！
            </div>
          </div>
        `;
        return;
      }
  
      const { cost, timeSec } = helpers.getFieldUpgradeCost(field.type, effLvl, stats.speedFactor);
      const affordable = helpers.canAfford(village, cost);
      const btnActionLabel = !track.active
        ? `立即施工：升至 Lv.${targetNextLvl}`
        : `加入排队槽：升至 Lv.${targetNextLvl}`;
  
      bodyEl.innerHTML = `
        <div class="space-y-3 text-xs tabular-nums">
          <div class="parchment-card p-2.5 rounded-lg flex justify-between items-center">
            <div>
              <div class="text-stone-500">当前实际产量 (Lv.${field.level})</div>
              <div class="font-bold text-sm text-stone-800">+${curProd} / 小时</div>
            </div>
            <span class="text-lg text-emerald-600">➔</span>
            <div class="text-right">
              <div class="text-stone-500">Lv.${targetNextLvl} 预计产量</div>
              <div class="font-bold text-sm text-emerald-700">+${nextProd} / 小时</div>
            </div>
          </div>
  
          <div class="parchment-card p-2.5 rounded-lg space-y-2">
            <div class="font-bold text-stone-700">升级至 Lv.${targetNextLvl} 所需资源：</div>
            <div class="grid grid-cols-2 gap-1.5 font-semibold">
              <div class="${village.resources.wood >= cost.wood ? 'text-stone-800' : 'text-red-600'}">🪵 木材: ${cost.wood}</div>
              <div class="${village.resources.clay >= cost.clay ? 'text-stone-800' : 'text-red-600'}">🧱 泥土: ${cost.clay}</div>
              <div class="${village.resources.iron >= cost.iron ? 'text-stone-800' : 'text-red-600'}">⛏️ 铁矿: ${cost.iron}</div>
              <div class="${village.resources.crop >= cost.crop ? 'text-stone-800' : 'text-red-600'}">🌾 粮食: ${cost.crop}</div>
            </div>
            <div class="pt-1 border-t border-stone-200 flex justify-between text-stone-600">
              <span>⏱️ 预计耗时: <strong>${formatDuration(timeSec)}</strong></span>
              <span>👥 人口耗粮: <strong>+1</strong></span>
            </div>
          </div>
  
          <button onclick="enqueueFieldUpgrade(${field.id})" ${(!affordable || trackFull) ? 'disabled' : ''}
            class="travian-btn w-full py-2.5 rounded-xl font-bold text-sm shadow">
            ${trackFull ? '资源田施工队已满 (3/3)' : (affordable ? btnActionLabel : '资源不足')}
          </button>
        </div>
      `;
      return;
    }
  
    if (selectedTarget.kind === 'slot') {
      const slot = village.slots.find(s => s.id === selectedTarget.id);
      if (!slot) return;
  
      const eff = helpers.getEffectiveSlotState(village, slot.id);
      const track = village.buildingTrack;
      const trackFull = track.queued.length >= 2;
  
      if (!eff.type) {
        titleEl.textContent = `🏗️ 建筑空地 #${slot.id + 1}`;
        subEl.textContent = !track.active ? '施工槽空闲' : (track.queued.length < 2 ? '可加入排队槽' : '施工队已满');
  
        const listHtml = Object.entries(BUILDINGS_META).map(([key, meta]) => {
          const reqErr = helpers.checkBuildingRequirements(village, key);
          const { cost, timeSec } = helpers.getBuildingUpgradeCost(key, 0, stats.speedFactor);
          const affordable = helpers.canAfford(village, cost);
          const btnLabel = !track.active ? '立即建造' : '加入排队槽';
  
          return `
            <div class="parchment-card p-2.5 rounded-lg space-y-1.5 tabular-nums">
              <div class="flex items-center justify-between">
                <span class="font-bold text-stone-900 text-xs">${meta.icon} ${meta.name}</span>
                <span class="text-[11px] text-stone-500">⏱️ ${formatDuration(timeSec)}</span>
              </div>
              <p class="text-[11px] text-stone-600 leading-snug">${meta.desc}</p>
              <div class="flex flex-wrap gap-2 text-[11px] font-medium pt-0.5">
                <span class="${village.resources.wood >= cost.wood ? 'text-stone-700' : 'text-red-600'}">🪵${cost.wood}</span>
                <span class="${village.resources.clay >= cost.clay ? 'text-stone-700' : 'text-red-600'}">🧱${cost.clay}</span>
                <span class="${village.resources.iron >= cost.iron ? 'text-stone-700' : 'text-red-600'}">⛏️${cost.iron}</span>
                <span class="${village.resources.crop >= cost.crop ? 'text-stone-700' : 'text-red-600'}">🌾${cost.crop}</span>
              </div>
              ${reqErr
                ? `<div class="text-[11px] text-amber-800 bg-amber-100/80 px-2 py-1 rounded">🔒 ${reqErr}</div>`
                : `<button onclick="enqueueBuildingUpgrade(${slot.id}, '${key}')" ${(!affordable || trackFull) ? 'disabled' : ''}
                    class="travian-btn w-full py-1.5 rounded-lg font-semibold text-xs">
                    ${trackFull ? '村内施工队已满 (3/3)' : (affordable ? btnLabel : '资源不足')}
                  </button>`
              }
            </div>
          `;
        }).join('');
  
        bodyEl.innerHTML = `<div class="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">${listHtml}</div>`;
        return;
      }
  
      const meta = BUILDINGS_META[eff.type];
      titleEl.textContent = `${meta.icon} ${meta.name}`;
      subEl.textContent = eff.level > slot.level
        ? `当前 Lv.${slot.level} (队列已排至 Lv.${eff.level})`
        : `等级 ${slot.level} / ${meta.maxLevel}`;
  
      const targetNextLvl = eff.level + 1;
      const { cost, timeSec } = helpers.getBuildingUpgradeCost(eff.type, eff.level, stats.speedFactor);
      const affordable = helpers.canAfford(village, cost);
      const btnActionLabel = !track.active
        ? `立即施工：升至 Lv.${targetNextLvl}`
        : `加入排队槽：升至 Lv.${targetNextLvl}`;
  
      let extraSection = '';
      if (eff.type === 'residence') {
        const maxSettlers = slot.level >= 10 ? 6 : (slot.level >= 5 ? 3 : 0);
        extraSection = `
          <div class="parchment-card p-2.5 rounded-lg bg-amber-50/90 border-amber-300 space-y-2 tabular-nums">
            <div class="flex justify-between items-center font-bold text-amber-950">
              <span>🚩 拓荒者招募</span>
              <span>已有: ${village.settlers} / ${maxSettlers}</span>
            </div>
            <p class="text-[11px] text-stone-600">集齐 3 名拓荒者并满足文明度后，可在 50×50 世界地图空地上建立新分村。</p>
            <div class="text-[11px] font-semibold text-stone-700">单名花费: 🪵1100 🧱1300 ⛏️1000 🌾800</div>
            <button onclick="trainSettler()" ${village.settlers >= maxSettlers ? 'disabled' : ''} class="travian-btn-gold w-full py-2 rounded-lg font-bold text-xs">
              ${slot.level < 5 ? '需行宫实际建成 5 级解锁' : (village.settlers >= maxSettlers ? '已达当前等级训练上限' : '招募 1 名拓荒者')}
            </button>
          </div>
        `;
      } else if (eff.type === 'marketplace' && slot.level > 0) {
        extraSection = `
          <button onclick="openMarketModal()" class="travian-btn-gold w-full py-2 rounded-lg font-bold text-xs">
            ⚖️ 打开市场 1:1 置换与跨村运输面板
          </button>
        `;
      } else if (eff.type === 'research_institute') {
        const research = helpers.getStorageResearchDetails(village, stats.speedFactor);
        const affordable = helpers.canAfford(village, research.cost);
        const buttonLabel = research.researchLevel >= 20
          ? '已达到20级研究上限'
          : (research.canResearch
            ? (affordable ? `立即研发至 Lv.${research.targetLevel}` : '资源不足')
            : `需将研发所升至 Lv.${research.targetLevel}`);

        extraSection = `
          <div class="parchment-card p-2.5 rounded-lg space-y-2 tabular-nums">
            <div class="font-bold text-amber-950">📦 仓库与粮仓扩容研究</div>
            <div class="text-[11px] text-stone-700">
              当前研究等级：<strong>${research.researchLevel} / 20</strong>
              <span class="ml-1">容量加成：<strong>+${research.capacityBonus}%</strong></span>
            </div>
            <div class="text-[11px] text-stone-600">研发所等级 ${research.instituteLevel}，当前最多可研究至 Lv.${research.maxLevel}；每级容量 +10%。</div>
            ${research.canResearch ? `
              <div class="text-[11px] text-stone-700">本次费用（研发所同级升级费用 × 2）：🪵${research.cost.wood} 🧱${research.cost.clay} ⛏️${research.cost.iron} 🌾${research.cost.crop}</div>
            ` : ''}
            <button onclick="researchStorageCapacity()" ${(!research.canResearch || !affordable) ? 'disabled' : ''} class="travian-btn w-full py-2 rounded-lg font-bold text-xs">
              ${buttonLabel}
            </button>
          </div>
        `;
      }
  
      bodyEl.innerHTML = `
        <div class="space-y-3 text-xs tabular-nums">
          <p class="text-stone-700 leading-relaxed">${meta.desc}</p>
          <div class="p-2 rounded bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold">
            ✨ ${meta.effectText(slot.level)}
          </div>
  
          ${extraSection}
  
          ${eff.level < meta.maxLevel ? `
            <div class="parchment-card p-2.5 rounded-lg space-y-2">
              <div class="font-bold text-stone-700">升级至 Lv.${targetNextLvl} 所需资源：</div>
              <div class="grid grid-cols-2 gap-1.5 font-semibold">
                <div class="${village.resources.wood >= cost.wood ? 'text-stone-800' : 'text-red-600'}">🪵 木材: ${cost.wood}</div>
                <div class="${village.resources.clay >= cost.clay ? 'text-stone-800' : 'text-red-600'}">🧱 泥土: ${cost.clay}</div>
                <div class="${village.resources.iron >= cost.iron ? 'text-stone-800' : 'text-red-600'}">⛏️ 铁矿: ${cost.iron}</div>
                <div class="${village.resources.crop >= cost.crop ? 'text-stone-800' : 'text-red-600'}">🌾 粮食: ${cost.crop}</div>
              </div>
              <div class="pt-1 border-t border-stone-200 flex justify-between text-stone-600">
                <span>⏱️ 耗时: <strong>${formatDuration(timeSec)}</strong></span>
                <span>🏛️ 文明度: <strong>+${meta.cp}/天</strong></span>
              </div>
            </div>
  
            <button onclick="enqueueBuildingUpgrade(${slot.id}, '${eff.type}')" ${(!affordable || trackFull) ? 'disabled' : ''}
              class="travian-btn w-full py-2.5 rounded-xl font-bold text-sm shadow">
              ${trackFull ? '村内施工队已满 (3/3)' : (affordable ? btnActionLabel : '资源不足')}
            </button>
          ` : `
            <div class="p-2.5 rounded-lg bg-amber-100 text-amber-900 font-bold text-center">🏆 该建筑已达到（或已排队至）最高等级</div>
          `}
        </div>
      `;
      return;
    }
  
    if (selectedTarget.kind === 'map') {
      const { x, y } = selectedTarget;
      const tile = gameState.worldMap[`${x},${y}`];
      if (!tile) return;
  
      titleEl.textContent = `📍 地图坐标 (${x} | ${y})`;
      const dist = Math.hypot(x - village.x, y - village.y).toFixed(1);
      subEl.textContent = `距本村 ${dist} 格`;
  
      if (tile.kind === 'player_village') {
        const targetV = gameState.villages.find(v => v.id === tile.villageId);
        bodyEl.innerHTML = `
          <div class="space-y-3 text-xs">
            <div class="parchment-card p-3 rounded-lg space-y-1">
              <div class="text-base font-bold text-amber-900">🏰 ${targetV ? targetV.name : '我方村庄'}</div>
              <div class="text-stone-600">资源田配比: <strong>${tile.label}</strong></div>
            </div>
            ${targetV && targetV.id !== village.id ? `
              <button onclick="switchCurrentVillage('${targetV.id}')" class="travian-btn w-full py-2.5 rounded-xl font-bold text-sm">
                切换到此村庄管理
              </button>
            ` : `
              <div class="p-2.5 rounded-lg bg-emerald-100 text-emerald-900 font-semibold text-center">当前正在管理此村庄</div>
            `}
          </div>
        `;
      } else if (tile.kind === 'oasis') {
        const rMeta = RESOURCE_META[tile.oasisType];
        const inRange = Math.abs(x - village.x) <= 3 && Math.abs(y - village.y) <= 3;
        const bonusTxt = tile.secondType
          ? `${rMeta.resName} +${tile.bonus}% 且 ${RESOURCE_META[tile.secondType].resName} +${tile.secondBonus}%`
          : `${rMeta.resName}产量 +${tile.bonus}%`;
  
        bodyEl.innerHTML = `
          <div class="space-y-3 text-xs">
            <div class="parchment-card p-3 rounded-lg space-y-1.5">
              <div class="text-base font-bold text-emerald-900">${rMeta.icon} ${tile.name}</div>
              <div class="text-emerald-700 font-semibold">经济增益: 村庄${bonusTxt}</div>
              <div class="text-stone-600">状态: ${tile.ownerVillageId ? '✅ 已被占领' : '🌿 无主野生绿洲'}</div>
            </div>
            ${!tile.ownerVillageId ? `
              <div class="parchment-card p-2.5 rounded-lg text-stone-700 space-y-1">
                <div>派遣勘探队附属要求：</div>
                <div>• 位于当前村庄 <strong>7×7 视野内</strong> (${inRange ? '✅ 满足' : '❌ 超出距离'})</div>
                <div>• 勘探补给: 🪵350 🧱350 ⛏️350 🌾350</div>
              </div>
              <button onclick="startOasisExpedition(${x}, ${y})" ${(!inRange || Boolean(village.activeExpedition)) ? 'disabled' : ''} class="travian-btn w-full py-2.5 rounded-xl font-bold text-sm">
                ${village.activeExpedition ? '勘探队正在远征中' : (inRange ? '🧭 派遣勘探队附属绿洲' : '超出本村 7×7 范围')}
              </button>
            ` : ''}
          </div>
        `;
      } else if (tile.kind === 'npc_merchant') {
        const offerMeta = RESOURCE_META[tile.offerRes];
        const wantMeta = RESOURCE_META[tile.wantRes];
        bodyEl.innerHTML = `
          <div class="space-y-3 text-xs">
            <div class="parchment-card p-3 rounded-lg space-y-1.5">
              <div class="text-base font-bold text-sky-900">⛺ ${tile.name}</div>
              <p class="text-stone-600">中立商队驻地，常年收购紧缺物资并以优惠汇率供应特产。</p>
              <div class="p-2 rounded bg-sky-50 border border-sky-200 font-semibold text-sky-950">
                今日特惠: 支付 300 ${wantMeta.icon}${wantMeta.resName} ➔ 换取 360 ${offerMeta.icon}${offerMeta.resName}
              </div>
            </div>
            <button onclick="tradeWithNpcMerchant(${x}, ${y})" class="travian-btn-gold w-full py-2.5 rounded-xl font-bold text-sm">
              ⚖️ 立即与商站交易 (1 : 1.2)
            </button>
          </div>
        `;
      } else {
        const d = tile.distribution;
        const reqCp = helpers.getNextVillageCpRequirement();
        const hasSettlers = village.settlers >= 3;
        const hasCp = gameState.culturePoints >= reqCp;
  
        bodyEl.innerHTML = `
          <div class="space-y-3 text-xs tabular-nums">
            <div class="parchment-card p-3 rounded-lg space-y-2">
              <div class="text-base font-bold text-stone-900">🏞️ 可拓荒无主谷地</div>
              <div class="font-semibold text-amber-900">资源田分布: ${tile.label}</div>
              <div class="grid grid-cols-4 gap-1 text-center pt-1">
                <div class="bg-emerald-100 rounded py-1 font-bold text-emerald-900">🪵 ${d.wood}</div>
                <div class="bg-orange-100 rounded py-1 font-bold text-orange-900">🧱 ${d.clay}</div>
                <div class="bg-slate-200 rounded py-1 font-bold text-slate-900">⛏️ ${d.iron}</div>
                <div class="bg-yellow-100 rounded py-1 font-bold text-yellow-900">🌾 ${d.crop}</div>
              </div>
            </div>
  
            <div class="parchment-card p-2.5 rounded-lg space-y-1 text-stone-700">
              <div class="font-bold">建立新分村条件：</div>
              <div>• 拓荒者: <strong>${village.settlers} / 3 名</strong> ${hasSettlers ? '✅' : '❌'}</div>
              <div>• 帝国文明度: <strong>${Math.floor(gameState.culturePoints)} / ${reqCp}</strong> ${hasCp ? '✅' : '❌'}</div>
            </div>
  
            <button onclick="foundNewVillage(${x}, ${y})" ${(!hasSettlers || !hasCp) ? 'disabled' : ''}
              class="travian-btn w-full py-2.5 rounded-xl font-bold text-sm">
              🚩 派遣拓荒者建立新分村
            </button>
          </div>
        `;
      }
    }
  }
  
  export function renderMarketModalContent({ gameState, village, stats }) {
    const content = document.getElementById('market-modal-content');
    const totalRes = Math.floor(village.resources.wood + village.resources.clay + village.resources.iron + village.resources.crop);
    const avgRes = Math.floor(totalRes / 4);
    const otherVillages = gameState.villages.filter(v => v.id !== village.id);
  
    content.innerHTML = `
      <div class="parchment-card p-3 rounded-lg space-y-2 tabular-nums">
        <div class="font-bold text-sm text-[#4a2e16]">🔄 NPC 商人 1:1 资源均分置换</div>
        <p class="text-stone-600">将本村现有四大资源总额（<strong>${totalRes.toLocaleString()}</strong>）按 1:1 比例瞬间平均分配为每项 <strong>${avgRes.toLocaleString()}</strong>，完美避免爆仓或单项紧缺！</p>
        <button onclick="npcEqualizeResources()" class="travian-btn-gold w-full py-2 rounded-lg font-bold text-xs">
          ✨ 一键均分所有资源 (各 ${avgRes.toLocaleString()})
        </button>
      </div>
  
      <div class="parchment-card p-3 rounded-lg space-y-2.5 tabular-nums">
        <div class="font-bold text-sm text-[#4a2e16]">🚚 跨村物资支援 (当前商人: ${stats.marketLevel} 名)</div>
        ${otherVillages.length === 0 ? `
          <p class="text-stone-500 italic">你目前只有 1 座村庄。通过行宫训练 3 名拓荒者并在大地图建立新分村后，即可在此向分村调拨物资！</p>
        ` : `
          <div class="space-y-2">
            <label class="block font-semibold text-stone-700">目标分村：</label>
            <select id="transport-target-village" class="w-full p-2 rounded border border-[#b8a27e] bg-white font-semibold">
              ${otherVillages.map(v => `<option value="${v.id}">${v.name} (${v.x}|${v.y})</option>`).join('')}
            </select>
            <div class="text-stone-600">每次调度将向目标分村运送每种资源各 <strong>${stats.marketLevel * 250}</strong> 点（总运力 ${stats.marketLevel * 1000}）。</div>
            <button onclick="sendResourcesToVillage()" class="travian-btn w-full py-2 rounded-lg font-bold text-xs">
              🚚 立即调拨物资支援分村
            </button>
          </div>
        `}
      </div>
    `;
  }