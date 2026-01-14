/* UI-BIDS.JS
   Pantalla de Apuestas - Layout Compacto 100% Responsive
   VERSIÓN 4: Estructura HTML para Grid Overlay (Mesa | Controles | Vacío)
*/

import { dispatch } from '../state/store.js';
import { t } from '../infrastructure/i18n.js';
import { showToast } from './core.js';
import { isHouseRuleActive } from '../domain/house-rules.js';
import { getForbiddenBid, getBiddingOrder, calculateTensionState } from '../domain/game-logic.js';

/**
 * Renderiza la pantalla de apuestas en modo Overlay Compacto.
 * @param {HTMLElement} container - El contenedor (#bids)
 * @param {Object} state - El estado completo del juego
 */
export function renderBids(container, state) {
    if (!container || !state.game) return;

    const game = state.game;
    const players = game.players || [];

    if (players.length < 2) {
        container.innerHTML = '<div class="text-center p-4">Esperando jugadores...</div>';
        return;
    }

    // Asegurar visibilidad
    container.classList.remove('hidden');
    container.innerHTML = '';

    // --- DATOS ---
    const dealIndex = game.deal || 0;
    const bids = game.bids || Array(players.length).fill(null);
    const cards = game.cards || 1;
    const orderedIndexes = getBiddingOrder(players, dealIndex);

    let activeIndex = game.activeBidderIndex;
    if (activeIndex === null || activeIndex === undefined) {
        activeIndex = orderedIndexes.find(idx => bids[idx] === null);
    }

    const currentTotalBids = bids.reduce((a, b) => (b !== null ? a + b : a), 0);
    const allBidsComplete = bids.every(b => b !== null);

    // --- HTML PRINCIPAL (Estructura Grid 3 Columnas) ---
    // Columna 1: Mesa
    // Columna 2: Panel Central (Header + Tensión + Keypad)
    // Columna 3: Sidebar (para futuro uso o relleno)

    container.innerHTML = `
        <div class="bids-main-grid">
            
            <!-- ÁREA 1: MESA (Izquierda) -->
            <div class="bids-table-area">
                ${buildPlayerRing(players, orderedIndexes, bids, dealIndex, activeIndex, currentTotalBids, cards)}
            </div>

            <!-- ÁREA 2: PANEL CENTRAL (Header + Controles) -->
            <div class="bids-center-panel">
                
                <!-- Header Info -->
                <div class="bids-header-bar">
                    <div class="stat-item">
                        <strong class="${currentTotalBids === cards ? 'text-red shake' : ''}">${currentTotalBids}</strong>
                        <span>apuestas</span>
                    </div>
                    <div class="stat-item">
                        <strong>${cards}</strong>
                        <span>cartas</span>
                    </div>
                    <label class="oro-toggle ${game.oro ? 'active' : ''}">
                        <input type="checkbox" class="oro-input" ${game.oro ? 'checked' : ''}>
                        <span style="margin-left:4px">X2</span>
                    </label>
                </div>

                <!-- Medidor de Tensión -->
                ${buildTensionMeter(bids, cards, activeIndex, players)}

                <!-- Keypad -->
                <div class="keypad-container">
                    ${buildKeypadContent(players, activeIndex, bids, cards, dealIndex, orderedIndexes, allBidsComplete, currentTotalBids)}
                </div>

            </div>

            <!-- ÁREA 3: SIDEBAR (Derecha - Opcional) -->
            <div class="bids-sidebar">
                <!-- Aquí podríamos clonar el gráfico de evolución si quisiéramos -->
                <div class="text-center" style="opacity:0.5; font-size:0.8rem">
                    <p>Ronda ${game.round || 1}</p>
                </div>
            </div>

        </div>
    `;

    // --- EVENT LISTENERS ---
    setupEventListeners(container, activeIndex, bids, orderedIndexes);
}

/**
 * Configura listeners
 */
function setupEventListeners(container, activeIndex, bids, orderedIndexes) {
    // Oros
    container.querySelector('.oro-input')?.addEventListener('change', (e) => {
        dispatch({ type: 'SET_ORO', payload: e.target.checked });
    });

    // Avatares
    container.querySelectorAll('.player-slot').forEach(slot => {
        slot.addEventListener('click', () => {
            const idx = parseInt(slot.dataset.playerIndex);
            if (!isNaN(idx)) {
                dispatch({ type: 'SET_ACTIVE_BIDDER', payload: idx });
                reRender();
            }
        });
    });

    // Keypad - delegación
    const keypad = container.querySelector('.keypad-container');
    if (keypad) {
        keypad.addEventListener('click', (e) => {
            const btn = e.target.closest('.key');
            if (btn && !btn.disabled) {
                const val = parseInt(btn.dataset.bid);
                handleBidSelection(val, activeIndex, bids, orderedIndexes);
            }
        });

        // Botón continuar
        const contBtn = keypad.querySelector('.btn-continue');
        if (contBtn) {
            contBtn.addEventListener('click', () => {
                document.dispatchEvent(new CustomEvent('pocha:finish-bidding'));
            });
        }
    }
}

/**
 * Lógica de selección de bid
 */
function handleBidSelection(bidValue, activeIndex, bids, orderedIndexes) {
    if (activeIndex === null || activeIndex === undefined) return;

    dispatch({ type: 'SET_BID', payload: { playerIndex: activeIndex, bid: bidValue } });

    // Auto-avance
    const tempBids = [...bids];
    tempBids[activeIndex] = bidValue;
    const nextPlayer = orderedIndexes.find(idx => tempBids[idx] === null);

    dispatch({ type: 'SET_ACTIVE_BIDDER', payload: nextPlayer !== undefined ? nextPlayer : null });

    reRender();
}

/**
 * Re-render seguro
 */
function reRender() {
    import('../state/store.js').then(({ getState }) => {
        setTimeout(() => {
            const container = document.getElementById('bids');
            if (container) renderBids(container, getState());
        }, 30);
    });
}

/**
 * Construye Medidor Tensión
 */
function buildTensionMeter(bids, cards, activeIndex, players) {
    const tensionData = calculateTensionState(bids, cards, activeIndex, players);
    let text = 'Esperando...';
    let fillClass = '';
    let percent = tensionData.percentage;

    if (tensionData.status === 'UNDER_BID') { text = `Sobran ${tensionData.difference}`; fillClass = 'ice'; }
    else if (tensionData.status === 'OVER_BID') { text = `Faltan ${tensionData.difference}`; fillClass = 'fire'; }
    else if (tensionData.status === 'PERFECT') { text = '¡Cuadra!'; fillClass = 'zen'; }
    else if (tensionData.status === 'BIDDING') {
        text = tensionData.activePlayerName ? `Pide ${tensionData.activePlayerName}` : 'Tu turno';
    }

    return `
        <div class="tension-meter">
            <div class="label ${fillClass === 'fire' ? 'text-red' : ''}">${text}</div>
            <div class="bar" style="background:rgba(255,255,255,0.1); height:6px; border-radius:3px; overflow:hidden">
                <div class="fill ${fillClass}" style="width:${percent}%; height:100%; background:var(--primary, #d4af37); transition:width 0.3s"></div>
            </div>
        </div>
    `;
}

/**
 * Construye Anillo Jugadores (CSS Porcentajes)
 */
function buildPlayerRing(players, orderedIndexes, bids, dealIndex, activeIndex, totalBids, cards) {
    const slotsHTML = orderedIndexes.map((pIndex) => {
        const player = players[pIndex];
        const isActive = activeIndex === pIndex;
        const bidVal = bids[pIndex];
        const hasBid = bidVal !== null;

        // Iniciales (máx 2 letras)
        const initial = player.name.substring(0, 2).toUpperCase();

        return `
            <div class="player-slot ${isActive ? 'active' : ''}" data-player-index="${pIndex}">
                <div class="avatar">
                    ${initial}
                    ${pIndex === dealIndex ? '<span style="position:absolute; bottom:-2px; left:-2px; font-size:10px">D</span>' : ''}
                </div>
                <!-- Badge Flotante para el Bid -->
                <div class="bid-badge ${hasBid ? '' : 'pending'}">
                    ${hasBid ? bidVal : '?'}
                </div>
                <div class="player-name">${player.name}</div>
            </div>
        `;
    }).join('');

    return `
        <div class="player-ring-container">
            <div class="table-visual">
                <div class="center-info text-center">
                    <div class="bids-count">${totalBids}/${cards}</div>
                    <div class="bids-label">BAZAS</div>
                </div>
            </div>
            <div class="player-ring" data-players="${players.length}">
                ${slotsHTML}
            </div>
        </div>
    `;
}

/**
 * Construye Keypad
 */
function buildKeypadContent(players, activeIndex, bids, cards, dealIndex, orderedIndexes, allComplete, totalBids) {
    if (allComplete) {
        const canContinue = totalBids !== cards;
        return `
            <div class="text-center p-2">
                <div style="font-size:1.5rem; margin-bottom:0.5rem">✅</div>
                <div style="font-size:0.9rem; opacity:0.8; margin-bottom:1rem">Apuestas completas</div>
                ${totalBids === cards ? '<div class="warning-message text-red">⚠️ Suma igual a cartas</div>' : ''}
                <button class="btn-continue" ${canContinue ? '' : 'disabled'}>CONTINUAR</button>
            </div>
        `;
    }

    if (activeIndex === null) return '<div class="text-center opacity-50 p-4">Selecciona jugador</div>';

    // Dealer rule
    const dealerPardon = isHouseRuleActive('dealer_pardon');
    let forbiddenBid = null;
    if (activeIndex === dealIndex && !dealerPardon) {
        const othersPending = bids.some((b, idx) => idx !== activeIndex && b === null);
        if (!othersPending) forbiddenBid = getForbiddenBid(bids, cards, dealIndex);
    }

    let keysHTML = '';
    for (let i = 0; i <= cards; i++) {
        const disabled = i === forbiddenBid;
        keysHTML += `<button class="key" data-bid="${i}" ${disabled ? 'disabled style="opacity:0.3"' : ''}>${i}</button>`;
    }

    const activeName = players[activeIndex]?.name || '';

    return `
        <div class="keypad-header text-center mb-2">
            <div class="active-player text-primary font-bold">${activeName}</div>
        </div>
        <div class="bid-keypad display-grid" style="display:grid; grid-template-columns:repeat(4, 1fr); gap:0.5rem">
            ${keysHTML}
        </div>
    `;
}

// Deprecated
export function initBids() { }
export function setActiveBidder(i) { dispatch({ type: 'SET_ACTIVE_BIDDER', payload: i }); }