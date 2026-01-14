
// TABLE-UI.JS
// Módulo centralizado para renderizado de la mesa y avatares
import { calculatePlayerPositions } from './table-positioning.js';
import { getActionDispatcher } from '../ai/index.js';
import { avatarColors } from '../state/game-state.js';
import { getBiddingOrder } from '../domain/game-logic.js';
import { PlayerAvatar } from './components/PlayerAvatar.js';
import { $ } from '../utils.js';

/**
 * Renderiza la mesa completa con los avatares de los jugadores.
 * @param {object} state - Estado actual del juego (players, bids, deal, hands?)
 * @param {HTMLElement} container - Contenedor donde renderizar (.game-table-players)
 * @param {function} onAvatarClick - Callback al hacer click en un avatar (opcional)
 */
export function renderTable(state, container, onAvatarClick = null) {
    if (!container) return;

    // container.innerHTML = ''; // NO MORE clearing everything!

    const players = state.players || [];
    const playerCount = players.length;
    const currentBids = state.bids || [];
    const dealerIndex = state.deal;
    // const currentPlayerIndex = state.currentPlayer; 

    // El contenedor .game-table-players tiene tamaño fijo de 550x550 en CSS
    const containerSize = 550;

    // Obtener forma de mesa guardada
    const tableShape = localStorage.getItem('pochaTableShape') || 'round';

    // Aplicar clase de forma al padre (.game-table) si es posible
    const tableElement = container.closest('.game-table');
    if (tableElement) {
        if (tableShape === 'square') {
            if (!tableElement.classList.contains('square-table')) tableElement.classList.add('square-table');
        } else {
            if (tableElement.classList.contains('square-table')) tableElement.classList.remove('square-table');
        }
    }

    // Calcular posiciones
    const positions = calculatePlayerPositions(playerCount, tableShape, containerSize);

    // Obtener orden visual
    const orderedIndexes = getBiddingOrder(players, dealerIndex);

    // --- RECONCILIATION & RENDERING ---

    // 1. Identify which players should be on the board
    const activePlayerIndexes = new Set();

    orderedIndexes.forEach((originalIndex, orderIndex) => {
        const p = players[originalIndex];
        const position = positions[orderIndex];

        if (!p || !position) return;

        activePlayerIndexes.add(originalIndex.toString());

        // Prepare Props
        const avatarColor = avatarColors[originalIndex % avatarColors.length];
        const currentBidVal = currentBids[originalIndex];
        const isDealer = originalIndex === dealerIndex;
        const dispatcher = getActionDispatcher();
        const isBot = dispatcher.isBot(originalIndex);

        const props = {
            index: originalIndex,
            name: p.name,
            color: avatarColor,
            isDealer,
            isBot,
            bid: currentBidVal,
            position,
            onClick: onAvatarClick // Passed only to create, generally not updated dynamically
        };

        // Check if element exists
        let avatarElement = container.querySelector(`.game-table-avatar[data-index="${originalIndex}"]`);

        if (avatarElement) {
            // UDPATE existing (Fast)
            PlayerAvatar.update(avatarElement, props);
        } else {
            // CREATE new (Slower)
            avatarElement = PlayerAvatar.create(props);
            container.appendChild(avatarElement);
        }
    });

    // 2. Cleanup (Remove players that are no longer in the game - rare but possible on reset)
    const existingAvatars = container.querySelectorAll('.game-table-avatar');
    existingAvatars.forEach(el => {
        if (!activePlayerIndexes.has(el.dataset.index)) {
            el.remove();
        }
    });
}
