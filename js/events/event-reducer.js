/* EVENT-REDUCER.JS
   Reductor de eventos (función pura)
   Aplica eventos al estado de forma inmutable
   NO modifica el estado original
*/

import { EVENT_TYPES } from './event-types.js';

/**
 * Estado inicial vacío del juego
 */
export function getInitialState() {
    return {
        players: [],
        deck: 40,
        max: 0,
        round: 1,
        deal: 0,
        cards: 0,
        firstDealer: 0,
        maxRoundsPlayed: 0,
        bids: [],
        made: [],
        scores: [],
        gameHistory: [],
        gameMode: 'normal',
        scoringRules: { hitBase: 10, hitPerTrick: 5, missPerTrick: -5 },
        currentLeader: null,
        leaderName: null,
        isFinished: false,
        winner: null,
        winnerScore: 0,
        moments: []
    };
}

/**
 * Función pura: Aplica un evento al estado y retorna nuevo estado
 * @param {object} currentState - Estado actual (no se modifica)
 * @param {GameEvent} event - Evento a aplicar
 * @returns {object} Nuevo estado (inmutable)
 */
export function applyEvent(currentState, event) {
    // Deep clone del estado para garantizar inmutabilidad
    const newState = JSON.parse(JSON.stringify(currentState));
    
    switch (event.type) {
        case EVENT_TYPES.GAME_STARTED:
            return applyGameStarted(newState, event.payload);
            
        case EVENT_TYPES.ROUND_STARTED:
            return applyRoundStarted(newState, event.payload);
            
        case EVENT_TYPES.BID_PLACED:
        case EVENT_TYPES.BID_UPDATED:
            return applyBidPlaced(newState, event.payload);
            
        case EVENT_TYPES.ROUND_WON:
        case EVENT_TYPES.ROUND_FINISHED:
            return applyRoundWon(newState, event.payload);
            
        case EVENT_TYPES.SCORE_UPDATED:
            return applyScoreUpdated(newState, event.payload);
            
        case EVENT_TYPES.LEADER_CHANGED:
            return applyLeaderChanged(newState, event.payload);
            
        case EVENT_TYPES.GAME_FINISHED:
            return applyGameFinished(newState, event.payload);
            
        case EVENT_TYPES.MOMENT_DETECTED:
            return applyMomentDetected(newState, event.payload);
            
        default:
            // Evento desconocido, retornar estado sin cambios
            console.warn(`Unknown event type: ${event.type}`);
            return newState;
    }
}

/**
 * Aplica evento GAME_STARTED
 */
function applyGameStarted(state, payload) {
    state.players = payload.players || [];
    state.deck = payload.deck || 40;
    state.max = payload.max || 0;
    state.gameMode = payload.gameMode || 'normal';
    state.scoringRules = payload.scoringRules || { hitBase: 10, hitPerTrick: 5, missPerTrick: -5 };
    state.scores = new Array(state.players.length).fill(0);
    state.round = 1;
    state.gameHistory = [];
    state.isFinished = false;
    state.winner = null;
    state.winnerScore = 0;
    state.moments = [];
    return state;
}

/**
 * Aplica evento ROUND_STARTED
 */
function applyRoundStarted(state, payload) {
    state.round = payload.round || state.round;
    state.cards = payload.cards || 0;
    state.deal = payload.deal !== undefined ? payload.deal : state.deal;
    state.bids = new Array(state.players.length).fill(null);
    state.made = [];
    return state;
}

/**
 * Aplica evento BID_PLACED
 */
function applyBidPlaced(state, payload) {
    if (!state.bids) {
        state.bids = new Array(state.players.length).fill(null);
    }
    const playerIndex = payload.playerIndex;
    if (playerIndex !== undefined && playerIndex < state.bids.length) {
        state.bids[playerIndex] = payload.bid;
    }
    return state;
}

/**
 * Aplica evento ROUND_WON
 */
function applyRoundWon(state, payload) {
    if (!state.gameHistory) {
        state.gameHistory = [];
    }
    
    // Añadir ronda al historial
    const roundData = {
        round: payload.round,
        cards: payload.cards,
        deal: payload.deal,
        bids: payload.bids || [],
        made: payload.made || [],
        pts: payload.points || [],
        oro: payload.oro || false
    };
    state.gameHistory.push(roundData);
    
    // Actualizar puntuaciones
    if (payload.points && payload.points.length === state.players.length) {
        state.scores = state.scores.map((score, i) => 
            score + (payload.points[i] || 0)
        );
    }
    
    // Actualizar ronda
    state.round = (payload.round || state.round) + 1;
    state.maxRoundsPlayed = Math.max(state.maxRoundsPlayed, state.round - 1);
    
    return state;
}

/**
 * Aplica evento SCORE_UPDATED
 */
function applyScoreUpdated(state, payload) {
    if (payload.scores && payload.scores.length === state.players.length) {
        state.scores = payload.scores;
    }
    return state;
}

/**
 * Aplica evento LEADER_CHANGED
 */
function applyLeaderChanged(state, payload) {
    state.currentLeader = payload.leaderIndex;
    state.leaderName = payload.leaderName;
    return state;
}

/**
 * Aplica evento GAME_FINISHED
 */
function applyGameFinished(state, payload) {
    state.isFinished = true;
    state.winner = payload.winner;
    state.winnerScore = payload.winnerScore || 0;
    return state;
}

/**
 * Aplica evento MOMENT_DETECTED
 */
function applyMomentDetected(state, payload) {
    if (!state.moments) {
        state.moments = [];
    }
    state.moments.push({
        type: payload.momentType,
        data: payload.data,
        timestamp: payload.timestamp || Date.now()
    });
    return state;
}

/**
 * Reconstruye el estado aplicando una secuencia de eventos
 * @param {Array<GameEvent>} events - Array de eventos en orden cronológico
 * @param {number} upToIndex - Índice hasta el cual aplicar eventos (por defecto todos)
 * @returns {object} Estado reconstruido
 */
export function reconstructState(events, upToIndex = null) {
    const finalIndex = upToIndex !== null ? Math.min(upToIndex, events.length - 1) : events.length - 1;
    let state = getInitialState();
    
    for (let i = 0; i <= finalIndex; i++) {
        state = applyEvent(state, events[i]);
    }
    
    return state;
}









