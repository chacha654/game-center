import { TRAP_TYPES, BEAST_TYPES, WAVES_CONFIG } from './config.js';
import { gameState } from './state.js';
import { sfx } from './sound.js';
import { isTrapDisabledForCurrentLevel } from './map.js';

export function showToast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    const borderColors = {
        info: '#64748b',
        success: '#10b981',
        warning: '#f59e0b',
        error: '#ef4444'
    };
    const textColors = {
        info: '#f8fafc',
        success: '#6ee7b7',
        warning: '#fcd34d',
        error: '#fca5a5'
    };
    el.className = 'toast-item';
    el.style.borderColor = borderColors[type] || borderColors.info;
    el.style.color = textColors[type] || textColors.info;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(-8px)';
        setTimeout(() => el.remove(), 250);
    }, 2200);
}

export function selectTool(toolId) {
    if (TRAP_TYPES[toolId] && isTrapDisabledForCurrentLevel(toolId)) {
        showToast('当前难度下该陷阱已禁用', 'error');
        return;
    }
    gameState.selectedTool = toolId;
    document.querySelectorAll('.trap-card').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tool === toolId);
    });
}

export function renderHotbar(onSelectTool) {
    const hotbar = document.getElementById('trap-hotbar');
    hotbar.innerHTML = '';

    Object.values(TRAP_TYPES).forEach(t => {
        const disabled = isTrapDisabledForCurrentLevel(t.id);
        const btn = document.createElement('button');
        btn.className = 'trap-card';
        if (disabled) btn.classList.add('disabled');
        btn.disabled = disabled;
        btn.dataset.tool = t.id;
        btn.title = `${t.name} (${t.cost}金币): ${t.desc}`;
        btn.innerHTML = `
            <div class="card-top">
                <kbd>${t.key}</kbd>
                <span style="font-weight:700;color:#fbbf24;">${t.cost}🪙</span>
            </div>
            <div class="card-icon">${t.icon}</div>
            <div class="card-name">${t.name}</div>
        `;
        btn.addEventListener('click', () => onSelectTool(t.id));
        hotbar.appendChild(btn);
    });
}

export function updateHUD() {
    document.getElementById('hud-rift').textContent = `${gameState.riftHp} / ${gameState.maxRiftHp}`;
    document.getElementById('hud-gold').textContent = gameState.gold;
    document.getElementById('hud-wave').textContent = gameState.endless
        ? `${gameState.wave} (无尽)`
        : `${gameState.wave} / ${gameState.maxWaves}`;

    const badge = document.getElementById('hud-phase-badge');
    const startBtn = document.getElementById('btn-start-wave');
    const sellRate = document.getElementById('sell-refund-rate');

    if (gameState.phase === 'BUILD') {
        badge.textContent = '准备阶段';
        badge.className = 'phase-badge phase-build';
        startBtn.disabled = false;
        document.getElementById('level-select').disabled = false;
        sellRate.textContent = '100%';
    } else {
        badge.textContent = '兽潮激战中';
        badge.className = 'phase-badge phase-combat';
        startBtn.disabled = true;
        document.getElementById('level-select').disabled = true;
        sellRate.textContent = '50%';
    }

    const previewList = document.getElementById('wave-preview-list');
    const waveCfg = WAVES_CONFIG[Math.min(gameState.wave - 1, WAVES_CONFIG.length - 1)];
    if (waveCfg) {
        previewList.innerHTML = waveCfg.groups
            .map(g => `<span>${BEAST_TYPES[g.type].icon}×${g.count}</span>`)
            .join('');
    }

    document.querySelectorAll('#trap-hotbar .trap-card').forEach(btn => {
        const cfg = TRAP_TYPES[btn.dataset.tool];
        if (cfg) {
            const disabledByLevel = isTrapDisabledForCurrentLevel(cfg.id);
            btn.disabled = disabledByLevel;
            btn.classList.toggle('disabled', disabledByLevel || gameState.gold < cfg.cost);
            btn.title = disabledByLevel
                ? `${cfg.name}：当前难度下已禁用`
                : `${cfg.name} (${cfg.cost}金币): ${cfg.desc}`;
        }
    });
}

export function renderUpgradeModal() {
    const list = document.getElementById('upgrade-list');
    list.innerHTML = '';

    gameState.upgrades.forEach(u => {
        const isMax = u.level >= u.maxLevel;
        const cost = Math.round(u.baseCost * Math.pow(u.costMult, u.level - 1));
        const canBuy = !isMax && gameState.gold >= cost;

        const row = document.createElement('div');
        row.className = 'upgrade-row';
        row.innerHTML = `
            <div>
                <div style="font-weight:800;font-size:14px;color:#fff;display:flex;align-items:center;gap:8px;">
                    <span>${u.name}</span>
                    <span style="font-size:11px;padding:1px 6px;border-radius:4px;background:rgba(245,158,11,0.2);color:#fcd34d;">Lv.${u.level}/${u.maxLevel}</span>
                </div>
                <div style="font-size:12px;color:#94a3b8;margin-top:3px;">${u.desc}</div>
            </div>
            <button ${!canBuy ? 'disabled' : ''} class="btn" style="background:${isMax ? '#334155' : canBuy ? '#d97706' : '#334155'};">
                ${isMax ? '已满级' : `升级 (${cost}🪙)`}
            </button>
        `;

        if (canBuy) {
            row.querySelector('button').addEventListener('click', () => {
                gameState.gold -= cost;
                u.level += 1;
                sfx.playCombo(3);
                updateHUD();
                renderUpgradeModal();
            });
        }
        list.appendChild(row);
    });
}

export function openGameOver(victory) {
    const modal = document.getElementById('modal-gameover');
    document.getElementById('gameover-icon').textContent = victory ? '🏆' : '💀';
    document.getElementById('gameover-title').textContent = victory ? '裂隙守卫大捷！' : '裂隙核心已崩溃！';
    document.getElementById('gameover-title').style.color = victory ? '#fbbf24' : '#ef4444';
    document.getElementById('gameover-desc').textContent = victory
        ? '你凭借精准的幕后狙击与精妙的陷阱杀戮走廊，彻底粉碎了狂暴兽潮！'
        : '太多的野兽冲破了你的防线，裂隙能量已耗尽。优化陷阱布局再来一次！';

    document.getElementById('stat-kills').textContent = gameState.kills;
    document.getElementById('stat-combo').textContent = `${gameState.maxCombo}x`;

    const endlessBtn = document.getElementById('btn-endless');
    if (victory) endlessBtn.classList.remove('hidden');
    else endlessBtn.classList.add('hidden');

    modal.classList.remove('hidden');
}