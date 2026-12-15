import { COLS, ROWS, TILE, TRAP_TYPES } from './config.js';
import { gameState, sniper, input, view, getUpgradeMult } from './state.js';
import { getTrapAt, findArrowWallDirection, canPlaceTrap } from './combat.js';

function renderMapTiles(ctx) {
    const { tileSize } = view;
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            const x = c * tileSize;
            const y = r * tileSize;
            const tile = gameState.grid[r][c];

            if (tile === TILE.WALL) {
                ctx.fillStyle = '#1e293b';
                ctx.fillRect(x, y, tileSize, tileSize);
                ctx.fillStyle = '#334155';
                ctx.beginPath();
                ctx.roundRect(x + 2, y + 2, tileSize - 4, tileSize - 6, 4);
                ctx.fill();
                ctx.strokeStyle = '#0f172a';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(x, y, tileSize, tileSize);
            } else {
                const isAlt = (r + c) % 2 === 0;
                ctx.fillStyle = isAlt ? '#171d27' : '#141922';
                ctx.fillRect(x, y, tileSize, tileSize);
                ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
                ctx.lineWidth = 1;
                ctx.strokeRect(x, y, tileSize, tileSize);

                if (gameState.phase === 'BUILD' && tile === TILE.FLOOR) {
                    const cell = gameState.flowField[r] && gameState.flowField[r][c];
                    if (cell && cell.nextC !== -1 && cell.dist < 30) {
                        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
                        ctx.beginPath();
                        ctx.arc(x + tileSize * 0.5, y + tileSize * 0.5, 2.3, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
            }
        }
    }
}

function renderPortalsAndRift(ctx) {
    const { tileSize } = view;
    const time = performance.now() * 0.003;

    for (const sp of gameState.spawners) {
        const cx = (sp.c + 0.5) * tileSize;
        const cy = (sp.r + 0.5) * tileSize;
        const rad = tileSize * 0.42;

        const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.45, '#ef4444');
        grad.addColorStop(1, 'rgba(127, 29, 29, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, rad * (1 + Math.sin(time * 2) * 0.08), 0, Math.PI * 2);
        ctx.fill();

        ctx.font = `${Math.floor(tileSize * 0.5)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🔥', cx, cy);
    }

    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (gameState.grid[r][c] === TILE.RIFT) {
                const cx = (c + 0.5) * tileSize;
                const cy = (r + 0.5) * tileSize;
                const rad = tileSize * 0.48;

                const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad * 1.2);
                grad.addColorStop(0, '#e0f2fe');
                grad.addColorStop(0.5, '#3b82f6');
                grad.addColorStop(1, 'rgba(29, 78, 216, 0)');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(cx, cy, rad * (1 + Math.cos(time * 2) * 0.1), 0, Math.PI * 2);
                ctx.fill();

                ctx.font = `${Math.floor(tileSize * 0.55)}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('💠', cx, cy);
            }
        }
    }
}

function renderTraps(ctx) {
    const { tileSize } = view;
    for (const trap of gameState.traps) {
        const x = trap.c * tileSize;
        const y = trap.r * tileSize;
        const pad = tileSize * 0.1;
        const w = tileSize - pad * 2;

        if (trap.type === 'tar') {
            ctx.fillStyle = '#090d16';
            ctx.beginPath();
            ctx.roundRect(x + pad * 0.6, y + pad * 0.6, tileSize - pad * 1.2, tileSize - pad * 1.2, 8);
            ctx.fill();
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.fillStyle = 'rgba(148, 163, 184, 0.25)';
            ctx.beginPath();
            ctx.arc(x + tileSize * 0.35, y + tileSize * 0.4, 3, 0, Math.PI * 2);
            ctx.arc(x + tileSize * 0.68, y + tileSize * 0.65, 2, 0, Math.PI * 2);
            ctx.fill();
        } else if (trap.type === 'spikes') {
            ctx.fillStyle = '#27303f';
            ctx.beginPath();
            ctx.roundRect(x + pad, y + pad, w, w, 6);
            ctx.fill();
            const active = trap.activeAnim > 0.1;
            ctx.fillStyle = active ? '#f8fafc' : '#64748b';
            for (let sr = 0; sr < 3; sr++) {
                for (let sc = 0; sc < 3; sc++) {
                    const sx = x + tileSize * (0.28 + sc * 0.22);
                    const sy = y + tileSize * (0.28 + sr * 0.22);
                    ctx.beginPath();
                    ctx.arc(sx, sy, active ? 4.2 : 2.2, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        } else if (trap.type === 'brimstone') {
            ctx.fillStyle = '#431407';
            ctx.beginPath();
            ctx.roundRect(x + pad, y + pad, w, w, 6);
            ctx.fill();
            ctx.strokeStyle = trap.cooldownTimer <= 0 ? '#f97316' : '#7c2d12';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = trap.cooldownTimer <= 0 ? '#fb923c' : '#9a3412';
            ctx.beginPath();
            ctx.arc(x + tileSize * 0.5, y + tileSize * 0.5, tileSize * 0.24, 0, Math.PI * 2);
            ctx.fill();
        } else if (trap.type === 'flip') {
            ctx.fillStyle = '#0c4a6e';
            ctx.beginPath();
            ctx.roundRect(x + pad, y + pad, w, w, 6);
            ctx.fill();
            ctx.strokeStyle = trap.cooldownTimer <= 0 ? '#38bdf8' : '#0369a1';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.font = `${Math.floor(tileSize * 0.45)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🌀', x + tileSize * 0.5, y + tileSize * 0.5);
        } else if (trap.type === 'barricade') {
            ctx.fillStyle = '#78350f';
            ctx.beginPath();
            ctx.roundRect(x + 3, y + 3, tileSize - 6, tileSize - 6, 6);
            ctx.fill();
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.font = `${Math.floor(tileSize * 0.5)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🧱', x + tileSize * 0.5, y + tileSize * 0.52);
        } else if (trap.type === 'arrowWall') {
            ctx.fillStyle = '#92400e';
            ctx.beginPath();
            ctx.roundRect(x + 4, y + 4, tileSize - 8, tileSize - 8, 6);
            ctx.fill();
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 2;
            ctx.stroke();

            if (trap.dir) {
                ctx.save();
                ctx.translate(x + tileSize * 0.5, y + tileSize * 0.5);
                ctx.rotate(Math.atan2(trap.dir.dr, trap.dir.dc));
                ctx.fillStyle = trap.cooldownTimer <= 0 ? '#fef08a' : '#78350f';
                ctx.beginPath();
                ctx.moveTo(tileSize * 0.35, 0);
                ctx.lineTo(-tileSize * 0.15, -tileSize * 0.22);
                ctx.lineTo(-tileSize * 0.15, tileSize * 0.22);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }
        }
    }
}

function renderPlacementPreview(ctx) {
    if (!gameState.hoverTile || !input.mouseInCanvas) return;
    const { c, r } = gameState.hoverTile;
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;

    const { tileSize } = view;
    const x = c * tileSize;
    const y = r * tileSize;

    if (gameState.selectedTool === 'sell') {
        const trap = getTrapAt(c, r);
        ctx.strokeStyle = trap ? '#ef4444' : 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
        return;
    }

    if (gameState.selectedTool !== 'combat' && TRAP_TYPES[gameState.selectedTool]) {
        const check = canPlaceTrap(gameState.selectedTool, c, r);
        ctx.fillStyle = check.ok ? 'rgba(16, 185, 129, 0.28)' : 'rgba(239, 68, 68, 0.28)';
        ctx.strokeStyle = check.ok ? '#10b981' : '#ef4444';
        ctx.lineWidth = 2;
        ctx.fillRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
        ctx.strokeRect(x + 2, y + 2, tileSize - 4, tileSize - 4);

        if (check.ok && gameState.selectedTool === 'arrowWall') {
            const dir = findArrowWallDirection(c, r);
            if (dir) {
                ctx.fillStyle = 'rgba(251, 191, 36, 0.15)';
                for (let step = 1; step <= 5; step++) {
                    const sc = c + dir.dc * step;
                    const sr = r + dir.dr * step;
                    if (sc < 0 || sc >= COLS || sr < 0 || sr >= ROWS || gameState.grid[sr][sc] === TILE.WALL) break;
                    ctx.fillRect(sc * tileSize + 4, sr * tileSize + 4, tileSize - 8, tileSize - 8);
                }
            }
        }
    }
}

function renderBeasts(ctx) {
    const { tileSize } = view;
    for (const b of gameState.beasts) {
        const cx = b.x * tileSize;
        const cy = b.y * tileSize;
        const rad = b.radius * tileSize;
        const bounceY = Math.abs(Math.sin(b.walkPhase)) * 3.5;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.ellipse(cx, cy + rad * 0.72, rad * 0.88, rad * 0.42, 0, 0, Math.PI * 2);
        ctx.fill();

        if (b.slowTimer > 0) {
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(cx, cy, rad + 3, 0, Math.PI * 2);
            ctx.stroke();
        }

        const drawY = cy - bounceY;

        ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : b.earColor;
        ctx.strokeStyle = '#090d16';
        ctx.lineWidth = 2;
        [-0.65, 0.65].forEach(side => {
            ctx.beginPath();
            ctx.arc(cx + side * rad * 0.68, drawY - rad * 0.68, rad * 0.34, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        });

        ctx.fillStyle = b.hitFlash > 0 ? '#ffffff' : b.bodyColor;
        ctx.beginPath();
        ctx.arc(cx, drawY, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = b.burnTimer > 0 ? '#f97316' : '#090d16';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        const eyeOffsetX = rad * 0.34;
        const eyeY = drawY - rad * 0.1;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx - eyeOffsetX, eyeY, rad * 0.22, 0, Math.PI * 2);
        ctx.arc(cx + eyeOffsetX, eyeY, rad * 0.22, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#090d16';
        ctx.beginPath();
        ctx.arc(cx - eyeOffsetX + 1, eyeY, rad * 0.11, 0, Math.PI * 2);
        ctx.arc(cx + eyeOffsetX + 1, eyeY, rad * 0.11, 0, Math.PI * 2);
        ctx.fill();

        if (b.type === 'boar' || b.type === 'bear') {
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.moveTo(cx - rad * 0.3, drawY + rad * 0.35);
            ctx.lineTo(cx - rad * 0.42, drawY + rad * 0.12);
            ctx.lineTo(cx - rad * 0.18, drawY + rad * 0.32);
            ctx.moveTo(cx + rad * 0.3, drawY + rad * 0.35);
            ctx.lineTo(cx + rad * 0.42, drawY + rad * 0.12);
            ctx.lineTo(cx + rad * 0.18, drawY + rad * 0.32);
            ctx.fill();
        }

        if (b.healer) {
            ctx.fillStyle = '#e879f9';
            ctx.beginPath();
            ctx.arc(cx, drawY - rad * 0.85, rad * 0.24, 0, Math.PI * 2);
            ctx.fill();
        }

        const hpRatio = Math.max(0, b.hp / b.maxHp);
        const barW = rad * 2.1;
        const barH = 4.5;
        const barX = cx - barW / 2;
        const barY = drawY - rad - 11;

        ctx.fillStyle = '#090d16';
        ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
        ctx.fillStyle = hpRatio > 0.5 ? '#22c55e' : hpRatio > 0.25 ? '#f59e0b' : '#ef4444';
        ctx.fillRect(barX, barY, barW * hpRatio, barH);
    }
}

function renderSniper(ctx) {
    const { tileSize } = view;
    const cx = sniper.x * tileSize;
    const cy = sniper.y * tileSize;
    const rad = tileSize * 0.34;
    const recoilPx = sniper.recoilAnim * 6;

    ctx.save();

    // 站位脚底光环
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.beginPath();
    ctx.arc(cx, cy + rad * 0.45, rad * 0.95, 0, Math.PI * 2);
    ctx.fill();

    // 狙击手圆润角色身体（Carbot 风格）
    ctx.fillStyle = '#0284c7';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 狙击兜帽/头盔高光
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(cx - rad * 0.12, cy - rad * 0.15, rad * 0.52, 0, Math.PI * 2);
    ctx.fill();

    // 随瞄准方向旋转的猎魔重弩
    ctx.translate(cx, cy);
    ctx.rotate(sniper.aimAngle);
    ctx.translate(-recoilPx, 0);

    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-rad * 0.2, 0);
    ctx.lineTo(rad * 1.05, 0);
    ctx.stroke();

    // 弩臂
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(rad * 0.65, -rad * 0.55);
    ctx.lineTo(rad * 0.85, 0);
    ctx.lineTo(rad * 0.65, rad * 0.55);
    ctx.stroke();

    ctx.restore();
}

function renderVolleyWaves(ctx) {
    const { tileSize } = view;
    for (const vw of gameState.volleyWaves) {
        const progress = 1 - vw.life / vw.maxLife;
        const cx = vw.x * tileSize;
        const cy = vw.y * tileSize;
        const maxR = vw.radius * tileSize;

        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - progress);
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 4 * (1 - progress) + 1;
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * (0.35 + progress * 0.65), 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
        ctx.beginPath();
        ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

function renderProjectiles(ctx) {
    const { tileSize } = view;
    for (const p of gameState.projectiles) {
        const x = p.x * tileSize;
        const y = p.y * tileSize;
        const ang = Math.atan2(p.vy, p.vx);

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);

        if (p.kind === 'sniperBolt') {
            const grad = ctx.createLinearGradient(-26, 0, 10, 0);
            grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
            grad.addColorStop(1, '#38bdf8');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(-26, 0);
            ctx.lineTo(10, 0);
            ctx.stroke();

            ctx.fillStyle = '#f8fafc';
            ctx.beginPath();
            ctx.moveTo(13, 0);
            ctx.lineTo(4, -4);
            ctx.lineTo(4, 4);
            ctx.closePath();
            ctx.fill();
        } else {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-10, 0);
            ctx.lineTo(8, 0);
            ctx.stroke();
        }

        ctx.restore();
    }
}

function renderSniperCrosshair(ctx) {
    if (!input.mouseInCanvas) return;

    const { tileSize } = view;
    const mx = input.mouseX;
    const my = input.mouseY;

    if (gameState.selectedTool !== 'combat') {
        ctx.save();
        ctx.strokeStyle = gameState.selectedTool === 'sell' ? '#ef4444' : '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(mx, my, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return;
    }

    const assistRadPx = sniper.baseAssistRadius * (1 + (getUpgradeMult('sniperRate') - 1) * 0.5) * tileSize;
    const recoilScale = 1 + sniper.recoilAnim * 0.28;

    ctx.save();

    ctx.strokeStyle = sniper.lockedBeast ? 'rgba(239, 68, 68, 0.55)' : 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(mx, my, assistRadPx, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const ringR = 12 * recoilScale;
    ctx.strokeStyle = sniper.lockedBeast ? '#ef4444' : '#38bdf8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(mx, my, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(mx - ringR - 6, my);
    ctx.lineTo(mx - ringR + 3, my);
    ctx.moveTo(mx + ringR - 3, my);
    ctx.lineTo(mx + ringR + 6, my);
    ctx.moveTo(mx, my - ringR - 6);
    ctx.lineTo(mx, my - ringR + 3);
    ctx.moveTo(mx, my + ringR - 3);
    ctx.lineTo(mx, my + ringR + 6);
    ctx.stroke();

    if (sniper.lockedBeast) {
        const bx = sniper.lockedBeast.x * tileSize;
        const by = sniper.lockedBeast.y * tileSize;
        const br = sniper.lockedBeast.radius * tileSize + 6;
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.stroke();
    }

    ctx.restore();
}

function renderEffects(ctx) {
    const { tileSize } = view;
    for (const pt of gameState.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x * tileSize, pt.y * tileSize, pt.size, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ft of gameState.floatingTexts) {
        ctx.globalAlpha = Math.min(1, ft.life * 1.5);
        ctx.font = `900 ${ft.size}px sans-serif`;
        ctx.fillStyle = '#090d16';
        ctx.fillText(ft.text, ft.x * tileSize + 1.5, ft.y * tileSize + 1.5);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x * tileSize, ft.y * tileSize);
    }
    ctx.globalAlpha = 1;
}

export function render(ctx, canvas) {
    ctx.save();

    if (gameState.screenShake > 0) {
        const mag = gameState.screenShake * 18;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    renderMapTiles(ctx);
    renderTraps(ctx);
    renderPlacementPreview(ctx);
    renderPortalsAndRift(ctx);
    renderBeasts(ctx);
    renderSniper(ctx);
    renderVolleyWaves(ctx);
    renderProjectiles(ctx);
    renderEffects(ctx);
    renderSniperCrosshair(ctx);

    ctx.restore();
}