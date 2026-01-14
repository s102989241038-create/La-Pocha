/* CARDS-UI.JS
   Interfaz de usuario para el sistema de cartas del Modo IA
   
   Componentes:
   - Mano del jugador (abanico inferior)
   - Mesa central (cartas de la baza)
   - Carta de triunfo (lateral)
   - Indicador de turno
*/

import { getState, dispatch } from '../state/store.js';
import { state as legacyState } from '../state/game-state.js';
import { $, $$ } from '../utils.js';
import { t } from '../infrastructure/i18n.js';
import { showToast } from './core.js';
import {
    SUIT_EMOJIS,
    SUIT_COLORS,
    getCardName,
    getLegalPlays,
    determineTrickWinner,
    sortHand
} from '../domain/deck.js';
import { playCard, endTrick, setCurrentPlayer } from '../state/actions.js';
import { getActionDispatcher } from '../ai/index.js';

// === CONSTANTES ===

const CARD_WIDTH = 70;
const CARD_HEIGHT = 100;

// === RENDERIZADO DE CARTAS ===

/**
 * Genera el HTML para una carta individual
 * @param {Card} card - La carta a renderizar
 * @param {Object} options - Opciones de renderizado
 * @returns {string} HTML de la carta
 */
export function renderCard(card, options = {}) {
    const {
        faceDown = false,
        selected = false,
        playable = true,
        onClick = null,
        size = 'normal' // 'small', 'normal', 'large'
    } = options;

    if (!card) return '';

    const sizeClasses = {
        small: 'card-small',
        normal: 'card-normal',
        large: 'card-large'
    };

    const suitEmoji = SUIT_EMOJIS[card.suit] || '🃏';
    const suitColor = SUIT_COLORS[card.suit] || '#333';

    // Nombres de valores especiales
    const valueDisplay = {
        1: 'A',
        10: 'S',  // Sota
        11: 'C',  // Caballo
        12: 'R'   // Rey
    }[card.value] || card.value;

    const classNames = [
        'playing-card',
        sizeClasses[size] || 'card-normal',
        `card-${card.suit}`,
        selected ? 'card-selected' : '',
        !playable ? 'card-disabled' : '',
        faceDown ? 'card-facedown' : ''
    ].filter(Boolean).join(' ');

    if (faceDown) {
        return `
            <div class="${classNames}" data-card-id="${card.id}">
                <div class="card-back">
                    <span class="card-back-pattern">🎴</span>
                </div>
            </div>
        `;
    }

    return `
        <div class="${classNames}" 
             data-card-id="${card.id}" 
             data-suit="${card.suit}" 
             data-value="${card.value}"
             style="--suit-color: ${suitColor}">
            <div class="card-face">
                <div class="card-corner card-corner-top">
                    <span class="card-value">${valueDisplay}</span>
                    <span class="card-suit">${suitEmoji}</span>
                </div>
                <div class="card-center">
                    <span class="card-center-suit">${suitEmoji}</span>
                </div>
                <div class="card-corner card-corner-bottom">
                    <span class="card-value">${valueDisplay}</span>
                    <span class="card-suit">${suitEmoji}</span>
                </div>
            </div>
        </div>
    `;
}

// === RENDERIZADO DE LA MANO DEL JUGADOR ===

/**
 * Renderiza la mano del jugador humano
 * @param {Card[]} hand - Cartas en la mano
 * @param {string|null} leadSuit - Palo de salida actual
 * @param {string} trumpSuit - Palo de triunfo
 * @param {boolean} isMyTurn - Si es el turno del jugador
 */
export function renderPlayerHand(hand, leadSuit, trumpSuit, isMyTurn) {
    const container = $('#player-hand-container');
    if (!container) return;

    // Obtener cartas legales
    const legalCards = isMyTurn
        ? getLegalPlays(hand, leadSuit, trumpSuit)
        : [];

    const legalCardIds = new Set(legalCards.map(c => c.id));

    // Ordenar mano por palo
    const sortedHand = sortHand(hand, legacyState.deck);

    // Calcular rotación del abanico
    const totalCards = sortedHand.length;
    const maxRotation = Math.min(totalCards * 5, 30); // Max 30 grados total

    let html = '<div class="player-hand">';

    sortedHand.forEach((card, index) => {
        const isPlayable = legalCardIds.has(card.id);
        const rotation = totalCards > 1
            ? -maxRotation / 2 + (index * maxRotation / (totalCards - 1))
            : 0;
        const translateY = Math.abs(rotation) * 0.5; // Arco sutil

        const cardHtml = renderCard(card, {
            playable: isMyTurn && isPlayable,
            size: 'large'
        });

        html += `
            <div class="hand-card-wrapper" 
                 style="--rotation: ${rotation}deg; --translate-y: ${translateY}px"
                 data-card-id="${card.id}">
                ${cardHtml}
            </div>
        `;
    });

    html += '</div>';
    container.innerHTML = html;

    // Añadir event listeners
    if (isMyTurn) {
        container.querySelectorAll('.hand-card-wrapper').forEach(wrapper => {
            const cardId = wrapper.dataset.cardId;
            const card = hand.find(c => c.id === cardId);

            if (card && legalCardIds.has(cardId)) {
                wrapper.addEventListener('click', () => handleCardClick(card));
                wrapper.classList.add('clickable');
            }
        });
    }
}

/**
 * Maneja el click en una carta
 * @param {Card} card - Carta clickeada
 */
function handleCardClick(card) {
    const game = getState().game;

    // Verificar que es nuestro turno
    if (game.currentPlayer !== 0) {
        showToast('No es tu turno', 'warning');
        return;
    }

    // Jugar la carta
    dispatch(playCard(0, card));

    // Actualizar UI
    updateGameUI();

    // Verificar si la baza está completa
    checkTrickComplete();
}

// === RENDERIZADO DE LA MESA (BAZA ACTUAL) ===

/**
 * Renderiza las cartas en la mesa (baza actual)
 * @param {Array<{playerIndex: number, card: Card}>} trick - Cartas jugadas
 * @param {Array} players - Lista de jugadores
 */
export function renderTrickTable(trick, players) {
    const container = $('#trick-table-container');
    if (!container) return;

    // Posiciones para cada jugador (4 jugadores max)
    const positions = ['bottom', 'left', 'top', 'right'];

    let html = '<div class="trick-table">';

    // Renderizar slots vacíos o con cartas
    players.forEach((player, index) => {
        const position = positions[index % 4];
        const playedCard = trick.find(t => t.playerIndex === index);

        html += `
            <div class="trick-slot trick-slot-${position}" data-player-index="${index}">
                <div class="trick-player-name">${player.name}</div>
                <div class="trick-card-slot">
                    ${playedCard
                ? renderCard(playedCard.card, { size: 'normal' })
                : '<div class="empty-card-slot"></div>'
            }
                </div>
            </div>
        `;
    });

    html += '</div>';
    container.innerHTML = html;
}

// === RENDERIZADO DE LA CARTA DE TRIUNFO ===

/**
 * Renderiza la carta de triunfo
 * @param {Card} trumpCard - Carta que determina el triunfo
 */
export function renderTrumpCard(trumpCard) {
    const container = $('#trump-card-container');
    if (!container) return;

    if (!trumpCard) {
        container.innerHTML = '<div class="no-trump">Sin triunfo</div>';
        return;
    }

    const suitEmoji = SUIT_EMOJIS[trumpCard.suit];

    container.innerHTML = `
        <div class="trump-card-display">
            <div class="trump-label">Triunfo: ${suitEmoji}</div>
            <div class="trump-card-wrapper">
                ${renderCard(trumpCard, { size: 'small' })}
            </div>
        </div>
    `;
}

// === RENDERIZADO PRINCIPAL ===

/**
 * Inicializa la UI de cartas para una ronda
 */
export function initCardsUI() {
    const game = getState().game;

    // Sincronizar con legacy state
    legacyState.hands = game.hands;
    legacyState.trumpCard = game.trumpCard;
    legacyState.trumpSuit = game.trumpSuit;
    legacyState.currentTrick = game.currentTrick;
    legacyState.tricksWon = game.tricksWon;
    legacyState.currentPlayer = game.currentPlayer;

    // Crear contenedor si no existe
    let cardsScreen = $('#cards-play-section');
    if (!cardsScreen) {
        cardsScreen = document.createElement('div');
        cardsScreen.id = 'cards-play-section';
        cardsScreen.className = 'cards-play-section hidden';

        cardsScreen.innerHTML = `
            <div class="cards-play-layout">
                <!-- Info de ronda -->
                <div class="round-info-bar">
                    <span class="round-number">Baza <span id="current-trick-num">1</span>/${game.cards}</span>
                    <span class="turn-indicator" id="turn-indicator">Tu turno</span>
                </div>
                
                <!-- Carta de triunfo -->
                <div id="trump-card-container" class="trump-card-container"></div>
                
                <!-- Mesa central (baza) -->
                <div id="trick-table-container" class="trick-table-container"></div>
                
                <!-- Bazas ganadas -->
                <div id="tricks-won-display" class="tricks-won-display"></div>
                
                <!-- Mano del jugador -->
                <div id="player-hand-container" class="player-hand-container"></div>
            </div>
        `;

        // Insertar después de #bids
        const bidsSection = $('#bids');
        if (bidsSection) {
            bidsSection.parentNode.insertBefore(cardsScreen, bidsSection.nextSibling);
        }
    }

    // Renderizar componentes
    updateGameUI();
}

/**
 * Actualiza toda la UI del juego
 */
export function updateGameUI() {
    const game = getState().game;
    const isMyTurn = game.currentPlayer === 0;
    const myHand = game.hands[0] || [];

    // Renderizar mano
    renderPlayerHand(myHand, game.leadSuit, game.trumpSuit, isMyTurn);

    // Renderizar mesa
    renderTrickTable(game.currentTrick, game.players);

    // Renderizar triunfo
    renderTrumpCard(game.trumpCard);

    // Actualizar bazas ganadas
    renderTricksWon(game.tricksWon, game.players, game.bids);

    // Actualizar indicador de turno
    updateTurnIndicator(game.currentPlayer, game.players);

    // Actualizar número de baza
    const trickNum = game.tricksWon.reduce((a, b) => a + b, 0) + 1;
    const trickNumEl = $('#current-trick-num');
    if (trickNumEl) trickNumEl.textContent = trickNum;
}

/**
 * Renderiza el contador de bazas ganadas
 */
function renderTricksWon(tricksWon, players, bids) {
    const container = $('#tricks-won-display');
    if (!container) return;

    let html = '<div class="tricks-won-list">';

    players.forEach((player, index) => {
        const won = tricksWon[index] || 0;
        const bid = bids[index] || 0;
        const status = won === bid ? '✓' : (won > bid ? '↑' : '');

        html += `
            <div class="tricks-won-item ${index === 0 ? 'is-me' : ''}">
                <span class="tw-name">${player.name}</span>
                <span class="tw-count">${won}/${bid} ${status}</span>
            </div>
        `;
    });

    html += '</div>';
    container.innerHTML = html;
}

/**
 * Actualiza el indicador de turno
 */
function updateTurnIndicator(currentPlayer, players) {
    const indicator = $('#turn-indicator');
    if (!indicator) return;

    if (currentPlayer === 0) {
        indicator.textContent = '🎯 Tu turno';
        indicator.className = 'turn-indicator my-turn';
    } else {
        const playerName = players[currentPlayer]?.name || 'Bot';
        indicator.textContent = `⏳ Turno de ${playerName}`;
        indicator.className = 'turn-indicator waiting';
    }
}

// === LÓGICA DE BAZAS ===

/**
 * Verifica si la baza está completa y procesa el resultado
 */
function checkTrickComplete() {
    const game = getState().game;

    // Si todos han jugado
    if (game.currentTrick.length === game.players.length) {
        // Determinar ganador
        const result = determineTrickWinner(
            game.currentTrick,
            game.trumpSuit,
            game.deck
        );

        // Pequeña pausa para mostrar las cartas
        setTimeout(() => {
            // Dispatch endTrick
            dispatch(endTrick(result.winner));

            // Mostrar quién ganó
            const winnerName = game.players[result.winner]?.name || 'Jugador';
            showToast(`${winnerName} gana la baza`, 'info', 1500);

            // Verificar si la ronda terminó
            setTimeout(() => {
                checkRoundComplete();
            }, 1500);

        }, 1000);
    } else {
        // Procesar turno del siguiente jugador (bot)
        processNextPlayer();
    }
}

/**
 * Procesa el turno del siguiente jugador (si es bot)
 */
async function processNextPlayer() {
    const game = getState().game;
    const currentPlayer = game.currentPlayer;

    // Si es el jugador humano (index 0), esperar input
    if (currentPlayer === 0) {
        updateGameUI();
        return;
    }

    // Es un bot - procesar su turno
    updateTurnIndicator(currentPlayer, game.players);

    // Pequeña demora para hacerlo más natural
    await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 400));

    // Obtener acción del bot
    const botCard = await getBotCardPlay(currentPlayer);

    if (botCard) {
        dispatch(playCard(currentPlayer, botCard));
        updateGameUI();

        // Pequeña pausa después de jugar
        await new Promise(resolve => setTimeout(resolve, 300));

        // Verificar si la baza está completa
        checkTrickComplete();
    }
}

/**
 * Obtiene la carta que un bot debe jugar
 * (TODO: Implementar estrategia real en Fase 5)
 */
async function getBotCardPlay(playerIndex) {
    const game = getState().game;
    const hand = game.hands[playerIndex];

    if (!hand || hand.length === 0) return null;

    // Obtener cartas legales
    const legalCards = getLegalPlays(hand, game.leadSuit, game.trumpSuit);

    if (legalCards.length === 0) return null;

    // Por ahora: estrategia simple
    // Si debo hacer bazas y puedo ganar, intento ganar
    // Si no debo hacer más, tiro la carta más alta

    const bid = game.bids[playerIndex] || 0;
    const won = game.tricksWon[playerIndex] || 0;
    const needMore = won < bid;

    if (needMore) {
        // Intentar ganar: jugar la carta más alta legal
        return legalCards[0]; // Ya están ordenadas por fuerza
    } else {
        // No necesito más bazas: jugar la carta más baja
        return legalCards[legalCards.length - 1];
    }
}

/**
 * Verifica si la ronda terminó
 */
function checkRoundComplete() {
    const game = getState().game;

    // Si todas las manos están vacías, la ronda terminó
    const allHandsEmpty = game.hands.every(h => h.length === 0);

    if (allHandsEmpty) {
        // Disparar evento de ronda completa
        document.dispatchEvent(new CustomEvent('pocha:tricks-complete', {
            detail: { tricksWon: game.tricksWon }
        }));

        // Ocultar UI de cartas
        const cardsSection = $('#cards-play-section');
        if (cardsSection) cardsSection.classList.add('hidden');

        // Mostrar resultados de la ronda
        showRoundResults();
    } else {
        // Nueva baza
        updateGameUI();

        // Si no es mi turno, procesar bot
        if (game.currentPlayer !== 0) {
            setTimeout(() => processNextPlayer(), 500);
        }
    }
}

/**
 * Muestra los resultados de la ronda
 */
function showRoundResults() {
    const game = getState().game;

    // Copiar bazas ganadas a tempMade para el sistema de puntuación
    legacyState.tempMade = [...game.tricksWon];
    legacyState.made = [...game.tricksWon];

    // TODO: Conectar con el flujo existente de resultados
    console.log('[CardsUI] Ronda completada. Bazas:', game.tricksWon);

    // Por ahora mostrar toast y disparar evento
    showToast('¡Ronda completada! Calculando puntos...', 'success');
}

/**
 * Muestra la sección de cartas y oculta bids
 */
export function showCardsPlaySection() {
    const bidsSection = $('#bids');
    const cardsSection = $('#cards-play-section');

    if (bidsSection) bidsSection.classList.add('hidden');
    if (cardsSection) cardsSection.classList.remove('hidden');

    // Iniciar el flujo si no es turno del humano
    const game = getState().game;
    if (game.currentPlayer !== 0) {
        processNextPlayer();
    }
}
