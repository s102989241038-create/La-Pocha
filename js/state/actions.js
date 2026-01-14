/* ACTIONS.JS
   Action types and action creators for the central state store.
   Actions are plain objects that describe what happened.
*/

// ============================================
// ACTION TYPES
// ============================================

export const ACTION_TYPES = {
    // === Game Setup ===
    INIT_GAME: 'INIT_GAME',
    SET_PLAYERS: 'SET_PLAYERS',
    SET_DECK: 'SET_DECK',
    SET_GAME_MODE: 'SET_GAME_MODE',
    SET_SCORING_RULES: 'SET_SCORING_RULES',
    SET_FIRST_DEALER: 'SET_FIRST_DEALER',

    // === Round Flow ===
    START_ROUND: 'START_ROUND',
    SET_BID: 'SET_BID',
    SET_ALL_BIDS: 'SET_ALL_BIDS',
    SET_MADE: 'SET_MADE',
    SET_ALL_MADE: 'SET_ALL_MADE',
    SET_TEMP_MADE: 'SET_TEMP_MADE',
    END_ROUND: 'END_ROUND',

    // === Scoring ===
    UPDATE_SCORES: 'UPDATE_SCORES',
    ADD_HISTORY_ENTRY: 'ADD_HISTORY_ENTRY',
    UPDATE_HISTORY_ENTRY: 'UPDATE_HISTORY_ENTRY',

    // === Game Flow ===
    FINISH_GAME: 'FINISH_GAME',
    RESET_GAME: 'RESET_GAME',
    RESTORE_STATE: 'RESTORE_STATE',

    // === Undo System ===
    PUSH_ACTION_HISTORY: 'PUSH_ACTION_HISTORY',
    POP_ACTION_HISTORY: 'POP_ACTION_HISTORY',
    UNDO_ACTION: 'UNDO_ACTION',

    // === Auction (Rapid Mode) ===
    SET_AUCTION_BID: 'SET_AUCTION_BID',
    SET_AUCTION_WINNER: 'SET_AUCTION_WINNER',
    SET_AUCTION_SUIT: 'SET_AUCTION_SUIT',
    CLEAR_AUCTION: 'CLEAR_AUCTION',

    // === Session ===
    SET_GAME_ID: 'SET_GAME_ID',
    SET_GAME_START_TIME: 'SET_GAME_START_TIME',
    UPDATE_ELAPSED_TIME: 'UPDATE_ELAPSED_TIME',
    TOGGLE_TIMER_PAUSE: 'TOGGLE_TIMER_PAUSE',

    // === UI State ===
    SET_ACTIVE_BIDDER: 'SET_ACTIVE_BIDDER',
    SET_PRE_EDIT_STATE: 'SET_PRE_EDIT_STATE',

    // === Settings ===
    UPDATE_SETTINGS: 'UPDATE_SETTINGS',
    LOAD_SETTINGS: 'LOAD_SETTINGS',
    RESET_SETTINGS: 'RESET_SETTINGS',

    // === Global Stats ===
    UPDATE_GLOBAL_STATS: 'UPDATE_GLOBAL_STATS',
    LOAD_GLOBAL_STATS: 'LOAD_GLOBAL_STATS',

    // === Card Play (AI Mode) ===
    DEAL_CARDS: 'DEAL_CARDS',
    SET_TRUMP: 'SET_TRUMP',
    PLAY_CARD: 'PLAY_CARD',
    END_TRICK: 'END_TRICK',
    SET_CURRENT_PLAYER: 'SET_CURRENT_PLAYER',
    SET_CURRENT_PLAYER: 'SET_CURRENT_PLAYER',
    RESET_TRICK: 'RESET_TRICK',

    // === UI Bindings (Formerly DOM reads) ===
    SET_GAME_DIRECTION: 'SET_GAME_DIRECTION',
    SET_ORO: 'SET_ORO'
};

// ============================================
// ACTION CREATORS - Game Setup
// ============================================

/**
 * Initialize a new game with players and configuration
 */
export function initGame({ players, deck, gameMode, rapidType, scoringRules, firstDealer }) {
    return {
        type: ACTION_TYPES.INIT_GAME,
        payload: { players, deck, gameMode, rapidType, scoringRules, firstDealer }
    };
}

export function setPlayers(players) {
    return { type: ACTION_TYPES.SET_PLAYERS, payload: players };
}

export function setDeck(deck) {
    return { type: ACTION_TYPES.SET_DECK, payload: deck };
}

export function setGameMode(gameMode, rapidType = null) {
    return { type: ACTION_TYPES.SET_GAME_MODE, payload: { gameMode, rapidType } };
}

export function setScoringRules(rules) {
    return { type: ACTION_TYPES.SET_SCORING_RULES, payload: rules };
}

export function setFirstDealer(dealerIndex) {
    return { type: ACTION_TYPES.SET_FIRST_DEALER, payload: dealerIndex };
}

export function setGameDirection(direction) {
    return { type: ACTION_TYPES.SET_GAME_DIRECTION, payload: direction };
}

export function setOro(isOro) {
    return { type: ACTION_TYPES.SET_ORO, payload: isOro };
}

// ============================================
// ACTION CREATORS - Round Flow
// ============================================

export function startRound(roundNumber, cards, dealerIndex) {
    return {
        type: ACTION_TYPES.START_ROUND,
        payload: { round: roundNumber, cards, deal: dealerIndex }
    };
}

export function setBid(playerIndex, bid) {
    return { type: ACTION_TYPES.SET_BID, payload: { playerIndex, bid } };
}

export function setAllBids(bids) {
    return { type: ACTION_TYPES.SET_ALL_BIDS, payload: bids };
}

export function setMade(playerIndex, made) {
    return { type: ACTION_TYPES.SET_MADE, payload: { playerIndex, made } };
}

export function setAllMade(made) {
    return { type: ACTION_TYPES.SET_ALL_MADE, payload: made };
}

export function setTempMade(tempMade) {
    return { type: ACTION_TYPES.SET_TEMP_MADE, payload: tempMade };
}

export function endRound() {
    return { type: ACTION_TYPES.END_ROUND };
}

// ============================================
// ACTION CREATORS - Scoring
// ============================================

export function updateScores(scores) {
    return { type: ACTION_TYPES.UPDATE_SCORES, payload: scores };
}

export function addHistoryEntry(entry) {
    return { type: ACTION_TYPES.ADD_HISTORY_ENTRY, payload: entry };
}

export function updateHistoryEntry(index, data) {
    return { type: ACTION_TYPES.UPDATE_HISTORY_ENTRY, payload: { index, data } };
}

// ============================================
// ACTION CREATORS - Game Flow
// ============================================

export function finishGame() {
    return { type: ACTION_TYPES.FINISH_GAME };
}

export function resetGame() {
    return { type: ACTION_TYPES.RESET_GAME };
}

export function restoreState(savedState) {
    return { type: ACTION_TYPES.RESTORE_STATE, payload: savedState };
}

// ============================================
// ACTION CREATORS - Undo
// ============================================

export function pushActionHistory(snapshot) {
    return { type: ACTION_TYPES.PUSH_ACTION_HISTORY, payload: snapshot };
}

export function popActionHistory() {
    return { type: ACTION_TYPES.POP_ACTION_HISTORY };
}

export function undoAction() {
    return { type: ACTION_TYPES.UNDO_ACTION };
}

// ============================================
// ACTION CREATORS - Auction
// ============================================

export function setAuctionBid(playerIndex, bid) {
    return { type: ACTION_TYPES.SET_AUCTION_BID, payload: { playerIndex, bid } };
}

export function setAuctionWinner(winnerIndex) {
    return { type: ACTION_TYPES.SET_AUCTION_WINNER, payload: winnerIndex };
}

export function setAuctionSuit(suit) {
    return { type: ACTION_TYPES.SET_AUCTION_SUIT, payload: suit };
}

export function clearAuction() {
    return { type: ACTION_TYPES.CLEAR_AUCTION };
}

// ============================================
// ACTION CREATORS - Session
// ============================================

export function setGameId(gameId) {
    return { type: ACTION_TYPES.SET_GAME_ID, payload: gameId };
}

export function setGameStartTime(timestamp) {
    return { type: ACTION_TYPES.SET_GAME_START_TIME, payload: timestamp };
}

export function updateElapsedTime(elapsed) {
    return { type: ACTION_TYPES.UPDATE_ELAPSED_TIME, payload: elapsed };
}

export function toggleTimerPause(isPaused) {
    return { type: ACTION_TYPES.TOGGLE_TIMER_PAUSE, payload: isPaused };
}

// ============================================
// ACTION CREATORS - UI State
// ============================================

export function setActiveBidder(index) {
    return { type: ACTION_TYPES.SET_ACTIVE_BIDDER, payload: index };
}

export function setPreEditState(stateSnapshot) {
    return { type: ACTION_TYPES.SET_PRE_EDIT_STATE, payload: stateSnapshot };
}

// ============================================
// ACTION CREATORS - Settings
// ============================================

export function updateSettings(partialSettings) {
    return { type: ACTION_TYPES.UPDATE_SETTINGS, payload: partialSettings };
}

export function loadSettings(settings) {
    return { type: ACTION_TYPES.LOAD_SETTINGS, payload: settings };
}

export function resetSettings() {
    return { type: ACTION_TYPES.RESET_SETTINGS };
}

// ============================================
// ACTION CREATORS - Global Stats
// ============================================

export function updateGlobalStats(stats) {
    return { type: ACTION_TYPES.UPDATE_GLOBAL_STATS, payload: stats };
}

export function loadGlobalStats(stats) {
    return { type: ACTION_TYPES.LOAD_GLOBAL_STATS, payload: stats };
}

// ============================================
// ACTION CREATORS - Card Play (AI Mode)
// ============================================

/**
 * Reparte cartas a los jugadores
 * @param {Array<Card[]>} hands - Manos de cada jugador
 * @param {Card} trumpCard - Carta de triunfo
 */
export function dealCards(hands, trumpCard) {
    return {
        type: ACTION_TYPES.DEAL_CARDS,
        payload: { hands, trumpCard }
    };
}

/**
 * Establece el palo de triunfo
 * @param {string} suit - Palo de triunfo
 */
export function setTrump(suit) {
    return { type: ACTION_TYPES.SET_TRUMP, payload: suit };
}

/**
 * Un jugador juega una carta
 * @param {number} playerIndex - Índice del jugador
 * @param {Card} card - Carta jugada
 */
export function playCard(playerIndex, card) {
    return {
        type: ACTION_TYPES.PLAY_CARD,
        payload: { playerIndex, card }
    };
}

/**
 * Finaliza una baza y asigna el ganador
 * @param {number} winnerIndex - Índice del jugador que ganó la baza
 */
export function endTrick(winnerIndex) {
    return { type: ACTION_TYPES.END_TRICK, payload: winnerIndex };
}

/**
 * Establece quién tiene el turno actual
 * @param {number} playerIndex - Índice del jugador con turno
 */
export function setCurrentPlayer(playerIndex) {
    return { type: ACTION_TYPES.SET_CURRENT_PLAYER, payload: playerIndex };
}

/**
 * Reinicia la baza actual (para nueva baza)
 */
export function resetTrick() {
    return { type: ACTION_TYPES.RESET_TRICK };
}
