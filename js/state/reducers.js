/* REDUCERS.JS
   Pure reducer functions for the central state store.
   Reducers are pure functions: (state, action) => newState
   
   Rules:
   - No side effects
   - No DOM manipulation
   - No async operations
   - Must return new state object (immutable updates)
*/

import { ACTION_TYPES } from './actions.js';
import { defaultSettings } from './game-state.js';

// ============================================
// INITIAL STATE
// ============================================

export const initialGameState = {
    // Game Setup
    players: [],
    deck: 40,
    max: 0,
    gameMode: 'normal',
    rapidType: 'normal',
    rapidRoundCount: 0,
    scoringRules: { hitBase: 10, hitPerTrick: 5, missPerTrick: -5 },
    setupOrigin: 'new-game-submenu',
    firstDealer: 0,

    // Round State
    round: 1,
    deal: 0,
    cards: 0,
    bids: [],
    made: [],
    tempMade: [],
    scores: [],

    // History
    gameHistory: [],
    actionHistory: [],
    log: [],
    maxRoundsPlayed: 0,

    // Auction (Rapid Mode)
    auctionBids: [],
    auctionWinner: null,
    auctionSuit: null,
    auctionOrosX2: false,

    // Session
    currentGameId: null,
    gameStartTime: null,
    elapsedTime: 0,
    isTimerPaused: false,
    isFinished: false,

    // UI Helpers (non-serializable excluded)
    activeBidderIndex: null,
    preEditState: null,

    // Card Play State (AI Mode)
    hands: [],              // Manos de cada jugador [[Card, ...], ...]
    trumpCard: null,        // Carta que determina el triunfo
    trumpSuit: null,        // Palo de triunfo
    currentTrick: [],       // Cartas jugadas en la baza actual [{playerIndex, card}, ...]
    leadSuit: null,         // Palo de salida de la baza actual
    tricksWon: [],          // Bazas ganadas por cada jugador [n, n, ...]
    currentPlayer: 0,       // Índice del jugador con turno
    trickLeader: 0,          // Quién abrió la baza

    // UI Bindings moved to state
    direction: 'down',      // 'up' or 'down' (was #direction value)
    oro: false              // 'Oros' checkbox state
};

export const initialSettingsState = { ...defaultSettings };

export const initialGlobalStatsState = {
    players: {},
    records: {
        highestScoreEver: { score: 0, playerName: '-', date: null }
    }
};

// ============================================
// GAME REDUCER
// ============================================

export function gameReducer(state = initialGameState, action) {
    switch (action.type) {
        // === Game Setup ===
        case ACTION_TYPES.INIT_GAME: {
            const { players, deck, gameMode, rapidType, scoringRules, firstDealer } = action.payload;
            const max = Math.floor(deck / players.length);
            // En modo normal, ronda 1 tiene 1 carta; en modo rápido, siempre max cartas
            const isRapid = gameMode === 'rapid' || gameMode === 'rapid-normal' || gameMode === 'rapid-auction';
            const initialCards = isRapid ? max : 1;
            return {
                ...initialGameState,
                players: [...players],
                deck,
                max,
                round: 1,
                cards: initialCards,
                gameMode: gameMode || 'normal',
                rapidType: rapidType || 'normal',
                scoringRules: scoringRules || initialGameState.scoringRules,
                firstDealer: firstDealer || 0,
                deal: firstDealer || 0,
                scores: new Array(players.length).fill(0),
                bids: new Array(players.length).fill(null),
                made: new Array(players.length).fill(null),
                tempMade: new Array(players.length).fill(0),
                currentGameId: `game_${Date.now()}`,
                gameStartTime: Date.now()
            };
        }

        case ACTION_TYPES.SET_PLAYERS:
            return { ...state, players: [...action.payload] };

        case ACTION_TYPES.SET_DECK: {
            const deck = action.payload;
            const max = state.players.length > 0
                ? Math.floor(deck / state.players.length)
                : 0;
            return { ...state, deck, max };
        }

        case ACTION_TYPES.SET_GAME_MODE:
            return {
                ...state,
                gameMode: action.payload.gameMode,
                rapidType: action.payload.rapidType || state.rapidType
            };

        case ACTION_TYPES.SET_SCORING_RULES:
            return { ...state, scoringRules: { ...action.payload } };

        case ACTION_TYPES.SET_FIRST_DEALER:
            return { ...state, firstDealer: action.payload, deal: action.payload };

        case ACTION_TYPES.SET_GAME_DIRECTION:
            return { ...state, direction: action.payload };

        case ACTION_TYPES.SET_ORO:
            return { ...state, oro: action.payload };

        // === Round Flow ===
        case ACTION_TYPES.START_ROUND:
            return {
                ...state,
                round: action.payload.round,
                cards: action.payload.cards,
                deal: action.payload.deal,
                bids: new Array(state.players.length).fill(null),
                made: new Array(state.players.length).fill(null),
                tempMade: new Array(state.players.length).fill(0)
            };

        case ACTION_TYPES.SET_BID: {
            const newBids = [...state.bids];
            newBids[action.payload.playerIndex] = action.payload.bid;
            return { ...state, bids: newBids };
        }

        case ACTION_TYPES.SET_ALL_BIDS:
            return { ...state, bids: [...action.payload] };

        case ACTION_TYPES.SET_MADE: {
            const newMade = [...state.made];
            newMade[action.payload.playerIndex] = action.payload.made;
            return { ...state, made: newMade };
        }

        case ACTION_TYPES.SET_ALL_MADE:
            return { ...state, made: [...action.payload] };

        case ACTION_TYPES.SET_TEMP_MADE:
            return { ...state, tempMade: [...action.payload] };

        case ACTION_TYPES.END_ROUND:
            return {
                ...state,
                maxRoundsPlayed: Math.max(state.maxRoundsPlayed, state.round)
            };

        // === Scoring ===
        case ACTION_TYPES.UPDATE_SCORES:
            return { ...state, scores: [...action.payload] };

        case ACTION_TYPES.ADD_HISTORY_ENTRY:
            return {
                ...state,
                gameHistory: [...state.gameHistory, { ...action.payload }]
            };

        case ACTION_TYPES.UPDATE_HISTORY_ENTRY: {
            const { index, data } = action.payload;
            const newHistory = [...state.gameHistory];
            if (newHistory[index]) {
                newHistory[index] = { ...newHistory[index], ...data };
            }
            return {
                ...state,
                gameHistory: newHistory,
                log: newHistory // Ensure log is synced
            };
        }

        // === Game Flow ===
        case ACTION_TYPES.FINISH_GAME:
            return { ...state, isFinished: true };

        case ACTION_TYPES.RESET_GAME:
            return { ...initialGameState };

        case ACTION_TYPES.RESTORE_STATE:
            return { ...state, ...action.payload };

        // === Undo System ===
        case ACTION_TYPES.PUSH_ACTION_HISTORY:
            return {
                ...state,
                actionHistory: [...state.actionHistory, action.payload]
            };

        case ACTION_TYPES.POP_ACTION_HISTORY: {
            const newHistory = [...state.actionHistory];
            newHistory.pop();
            return { ...state, actionHistory: newHistory };
        }

        case ACTION_TYPES.UNDO_ACTION: {
            if (state.actionHistory.length === 0) return state;
            const lastSnapshot = state.actionHistory[state.actionHistory.length - 1];
            const newHistory = state.actionHistory.slice(0, -1);
            return {
                ...state,
                ...lastSnapshot,
                actionHistory: newHistory
            };
        }

        // === Auction ===
        case ACTION_TYPES.SET_AUCTION_BID: {
            const newAuctionBids = [...state.auctionBids];
            newAuctionBids[action.payload.playerIndex] = action.payload.bid;
            return { ...state, auctionBids: newAuctionBids };
        }

        case ACTION_TYPES.SET_AUCTION_WINNER:
            return { ...state, auctionWinner: action.payload };

        case ACTION_TYPES.SET_AUCTION_SUIT:
            return { ...state, auctionSuit: action.payload };

        case ACTION_TYPES.CLEAR_AUCTION:
            return {
                ...state,
                auctionBids: [],
                auctionWinner: null,
                auctionSuit: null,
                auctionOrosX2: false
            };

        // === Session ===
        case ACTION_TYPES.SET_GAME_ID:
            return { ...state, currentGameId: action.payload };

        case ACTION_TYPES.SET_GAME_START_TIME:
            return { ...state, gameStartTime: action.payload };

        case ACTION_TYPES.UPDATE_ELAPSED_TIME:
            return { ...state, elapsedTime: action.payload };

        case ACTION_TYPES.TOGGLE_TIMER_PAUSE:
            return { ...state, isTimerPaused: action.payload };

        // === UI State ===
        case ACTION_TYPES.SET_ACTIVE_BIDDER:
            return { ...state, activeBidderIndex: action.payload };

        case ACTION_TYPES.SET_PRE_EDIT_STATE:
            return { ...state, preEditState: action.payload };

        // === Card Play (AI Mode) ===
        case ACTION_TYPES.DEAL_CARDS: {
            const { hands, trumpCard } = action.payload;
            return {
                ...state,
                hands: hands.map(h => [...h]),
                trumpCard,
                trumpSuit: trumpCard?.suit || null,
                tricksWon: new Array(state.players.length).fill(0),
                currentTrick: [],
                leadSuit: null,
                currentPlayer: (state.deal + 1) % state.players.length,
                trickLeader: (state.deal + 1) % state.players.length
            };
        }

        case ACTION_TYPES.SET_TRUMP:
            return { ...state, trumpSuit: action.payload };

        case ACTION_TYPES.PLAY_CARD: {
            const { playerIndex, card } = action.payload;

            // Quitar carta de la mano del jugador
            const newHands = state.hands.map((hand, idx) =>
                idx === playerIndex
                    ? hand.filter(c => c.id !== card.id)
                    : [...hand]
            );

            // Añadir carta a la baza actual
            const newTrick = [...state.currentTrick, { playerIndex, card }];

            // Si es la primera carta, establecer palo de salida
            const newLeadSuit = state.currentTrick.length === 0
                ? card.suit
                : state.leadSuit;

            // Siguiente jugador
            const nextPlayer = (playerIndex + 1) % state.players.length;

            return {
                ...state,
                hands: newHands,
                currentTrick: newTrick,
                leadSuit: newLeadSuit,
                currentPlayer: nextPlayer
            };
        }

        case ACTION_TYPES.END_TRICK: {
            const winnerIndex = action.payload;
            const newTricksWon = [...state.tricksWon];
            newTricksWon[winnerIndex]++;

            return {
                ...state,
                tricksWon: newTricksWon,
                currentTrick: [],
                leadSuit: null,
                currentPlayer: winnerIndex,
                trickLeader: winnerIndex
            };
        }

        case ACTION_TYPES.SET_CURRENT_PLAYER:
            return { ...state, currentPlayer: action.payload };

        case ACTION_TYPES.RESET_TRICK:
            return {
                ...state,
                currentTrick: [],
                leadSuit: null
            };

        default:
            return state;
    }
}

// ============================================
// SETTINGS REDUCER
// ============================================

export function settingsReducer(state = initialSettingsState, action) {
    switch (action.type) {
        case ACTION_TYPES.UPDATE_SETTINGS:
            return { ...state, ...action.payload };

        case ACTION_TYPES.LOAD_SETTINGS:
            return { ...initialSettingsState, ...action.payload };

        case ACTION_TYPES.RESET_SETTINGS:
            return { ...initialSettingsState };

        default:
            return state;
    }
}

// ============================================
// GLOBAL STATS REDUCER
// ============================================

export function globalStatsReducer(state = initialGlobalStatsState, action) {
    switch (action.type) {
        case ACTION_TYPES.UPDATE_GLOBAL_STATS:
            return { ...state, ...action.payload };

        case ACTION_TYPES.LOAD_GLOBAL_STATS:
            return { ...initialGlobalStatsState, ...action.payload };

        default:
            return state;
    }
}

// ============================================
// ROOT REDUCER
// ============================================

export function rootReducer(state, action) {
    return {
        game: gameReducer(state?.game, action),
        settings: settingsReducer(state?.settings, action),
        globalStats: globalStatsReducer(state?.globalStats, action)
    };
}
