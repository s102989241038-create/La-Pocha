
// js/ui/ai-ui.js
import { getCardHTML } from './ai-resources.js';
import { renderTable } from './table-ui.js';
import { $ } from '../utils.js';

/**
 * Activa la interfaz de modo IA agregando la clase .ai-mode al contenedor del juego
 * y mostrando los elementos relevantes.
 */
export async function showAIInterface() {
    const gameDiv = document.getElementById('game');
    if (gameDiv) {
        gameDiv.classList.add('ai-mode');

        // Asegurar visibilidad de contenedores base
        const elementsToShow = [
            'ai-bidding-status',
            'trick-area',
            'player-hand-area'
        ];

        elementsToShow.forEach(id => {
            const el = document.getElementById(id);
            if (el) el.classList.remove('hidden');
        });

        const bidArea = document.getElementById('human-bid-area');
        if (bidArea) bidArea.classList.add('hidden');

        // Inicializar Mesa
        initAITable();
    }
}

/**
 * Renderiza e inicializa la MESA VISUAL (Jugadores) en Modo IA.
 */
export async function initAITable() {
    const { getState } = await import('../state/store.js');
    const state = getState().game;

    // Inyectar contenedor si no existe
    let aiTable = document.getElementById('ai-table-layer');
    if (!aiTable) {
        aiTable = document.createElement('div');
        aiTable.id = 'ai-table-layer';
        aiTable.className = 'game-table-players ai-table-layer';
        // Estilos inline críticos para posicionamiento
        aiTable.style.position = 'absolute';
        aiTable.style.top = '100px';
        aiTable.style.left = '50%';
        aiTable.style.transform = 'translateX(-50%)';
        aiTable.style.width = '550px';
        aiTable.style.height = '500px';
        aiTable.style.pointerEvents = 'none'; // Avatares con pointer-events:auto
        aiTable.style.zIndex = '5';

        const gameStack = document.querySelector('#game .stack');
        if (gameStack) gameStack.appendChild(aiTable);
    }

    renderTable(state, aiTable);
}

/**
 * Desactiva la interfaz de modo IA.
 */
export function hideAIInterface() {
    const gameDiv = document.getElementById('game');
    if (gameDiv) {
        gameDiv.classList.remove('ai-mode');
    }
    const aiTable = document.getElementById('ai-table-layer');
    if (aiTable) aiTable.remove();
}

/**
 * Renderiza la mano del jugador humano usando los recursos SVG.
 */
export function renderHumanHand(cards, containerId = 'player-hand', options = {}) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = '';

    if (!cards || !Array.isArray(cards) || cards.length === 0) {
        return;
    }

    cards.forEach((card, index) => {
        const cardDiv = document.createElement('div');
        cardDiv.className = 'card';
        if (options.playable) {
            cardDiv.dataset.action = 'play-card';
            cardDiv.dataset.index = index;
            cardDiv.style.cursor = 'pointer';
        } else {
            cardDiv.style.cursor = 'default';
        }

        cardDiv.innerHTML = getCardHTML(card);
        container.appendChild(cardDiv);
    });
}

/**
 * Muestra la interfaz de apuestas para el humano.
 */
export function showBiddingUI(hand, allowedBids) {
    const bidArea = document.getElementById('human-bid-area');
    if (!bidArea) return;

    bidArea.classList.remove('hidden');

    renderHumanHand(hand, 'bid-hand-display', { playable: false });

    const optionsContainer = document.getElementById('bid-options');
    if (optionsContainer) {
        optionsContainer.innerHTML = '';
        const sortedBids = [...allowedBids].sort((a, b) => a - b);

        sortedBids.forEach(bid => {
            const btn = document.createElement('button');
            btn.className = 'btn-num glass-btn';
            btn.textContent = bid;
            btn.dataset.action = 'submit-bid';
            btn.dataset.bid = bid;
            optionsContainer.appendChild(btn);
        });
    }

    // Asegurar mesa visible
    initAITable();
}

export function hideBiddingUI() {
    const bidArea = document.getElementById('human-bid-area');
    if (bidArea) bidArea.classList.add('hidden');
}

/**
 * Actualiza la barra de estado y refresca mesa (para ver apuestas de bots).
 */
export function updateBiddingStatus(text) {
    const statusContainer = document.getElementById('ai-bidding-status');
    if (statusContainer) {
        statusContainer.innerText = text;
        statusContainer.classList.remove('hidden');
    }
    // Refrescar mesa para mostrar burbujas de apuesta actualizadas
    initAITable();
}

/**
 * Renderiza el TRICK actual (cartas en mesa).
 */
export function renderTrick(trick) {
    const trickArea = document.getElementById('trick-area');
    if (!trickArea) return;

    trickArea.innerHTML = '';
    trickArea.classList.remove('hidden');

    if (!trick || trick.length === 0) return;

    trick.forEach(play => {
        const div = document.createElement('div');
        div.className = 'played-card-container';
        // Usar un nombre corto para el jugador
        const label = play.playerId === 0 ? 'Tú' : `P${play.playerId + 1}`;
        div.innerHTML = `<div class="played-card">${getCardHTML(play.card)}</div><div class="player-name">${label}</div>`;
        trickArea.appendChild(div);
    });
}
