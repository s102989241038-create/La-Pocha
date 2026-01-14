/* CORE/GAMELOOP.JS
   Centralizes the game flow logic sequence.
   Coordinates Store, Domain Logic, and UI updates.
   Refactored to be DOM-agnostic (Logic Only).
*/

/**
 * @typedef {import('../types.js').GameState} GameState
 * @typedef {import('../types.js').RoundHistory} RoundHistory
 */

import { dispatch, getState } from '../state/store.js';
import {
    initGame,
    startRound,
    updateScores,
    addHistoryEntry,
    finishGame as finishGameAction,
    resetGame,
    restoreState,
    setGameMode,
    setDeck,
    setScoringRules,
    updateGlobalStats as updateGlobalStatsAction,
    setPlayers,
    setFirstDealer,
    updateHistoryEntry,
    updateSettings,
    pushActionHistory,
    setBid,
    setGameDirection,
    setOro,
    updateElapsedTime,
    toggleTimerPause
} from '../state/actions.js';

import {
    getValidDecks,
    computeTotalScores,
    calculateNewGlobalStats,
    calculateRoundPoints
} from '../domain/game-logic.js';

import {
    saveCurrentSession,
    getGameHistory,
    saveGameHistory,
    clearCurrentSession
} from '../infrastructure/persistence.js';

// UI Imports (to trigger updates - Side Effects)
import { showScreen, updateHeader, showToast } from '../ui/core.js';
import { setActiveBidder } from '../ui/bids.js';
import { registerConfiguredBots, getActionDispatcher, getAIController } from '../ai/index.js';
import { showResults, animateRoundFeedback } from '../ui/results.js';
import { updateScoreChart, updateHistory, showFinalResults } from '../ui/charts.js';
import { updateContinueModalMessage } from '../ui/modal.js';
import { formatDuration } from '../utils.js';
import { t } from '../infrastructure/i18n.js';
import { getAuthState } from '../infrastructure/auth.js';
import { state as legacyState } from '../state/game-state.js'; // Backward compatibility

// Helper proxies to state
const getGame = () => getState().game;
const getSettings = () => getState().settings;

// --- WAKE LOCK (Side Effect) ---
let wakeLock = null;

async function requestWakeLock() {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    try {
        if (document.visibilityState === 'visible') {
            wakeLock = await navigator.wakeLock.request('screen');
            if (wakeLock) {
                wakeLock.addEventListener('release', () => {
                    wakeLock = null;
                });
            }
        }
    } catch (err) {
        console.warn(`${err.name}, ${err.message}`);
    }
}

function releaseWakeLock() {
    if (wakeLock !== null) {
        wakeLock.release()
            .then(() => { wakeLock = null; })
            .catch(err => console.warn(err));
    }
}

if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', async () => {
        if (document.visibilityState === 'visible' && gameTimerInterval !== null) {
            await requestWakeLock();
        }
    });
}

// --- PERSISTENCE HELPERS (Delegated to infrastructure layer) ---
export { getGameHistory, saveCurrentSession, clearCurrentSession };

export function saveActionState(type) {
    const game = getGame();
    const cloneGame = JSON.parse(JSON.stringify(game));

    dispatch(pushActionHistory({
        type: type,
        round: game.round,
        cards: game.cards,
        deal: game.deal,
        bids: [...game.bids],
        scores: [...game.scores],
        gameHistory: cloneGame.gameHistory,
        gameMode: game.gameMode,
        activeBidderIndex: game.activeBidderIndex,
        direction: game.direction
    }));
}

export function handleUndoAction() {
    const game = getGame();
    if (game.round === 1 && (!game.actionHistory || game.actionHistory.length === 0)) {
        if (typeof window !== 'undefined' && confirm(t('confirm_undo_first_round'))) {
            showScreen('setup');
        }
        return;
    }

    const prevHistoryLen = game.actionHistory ? game.actionHistory.length : 0;

    dispatch({ type: 'UNDO_ACTION' });

    const newState = getGame();

    if (newState.actionHistory && newState.actionHistory.length < prevHistoryLen) {
        updateHeader();
        updateHistory();
        updateScoreChart();

        const lastAction = newState.actionHistory.length > 0
            ? newState.actionHistory[newState.actionHistory.length - 1]
            : null;

        if (!lastAction || lastAction.type === 'results') {
            // initBids(); // Deprecated, state drives UI
        } else {
            showResults({ made: newState.made, oro: newState.oro });
        }

        showToast(t('undo_aria'), 'info');
    } else {
        showToast("No se puede deshacer más", "warning");
    }
}

export function saveGameToHistory(isFinished = false, stateOverride = null) {
    const game = stateOverride || getGame();
    const currentSettings = getSettings();

    if (!currentSettings.autosave) {
        if (isFinished && game.currentGameId) {
            let currentHistory = getGameHistory();
            currentHistory = currentHistory.filter(g => g.id !== game.currentGameId);
            saveGameHistory(currentHistory);
            if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('pocha:game-saved'));
        }
        return;
    }
    if (!game.currentGameId) return;

    let currentHistory = getGameHistory();
    const gameToSave = JSON.parse(JSON.stringify(game));

    gameToSave.isFinished = isFinished;

    let winnerNames;
    if (isFinished) {
        const sorted = game.players.map((p, i) => ({ ...p, score: game.scores[i] })).sort((a, b) => b.score - a.score);
        if (sorted.length > 0) {
            const maxScore = sorted[0].score;
            winnerNames = sorted.filter(p => p.score === maxScore).map(w => w.name).join(', ');
        }
    }

    const gameData = {
        ...gameToSave,
        id: game.currentGameId,
        date: game.gameStartTime || Date.now(),
        players: [...game.players],
        deck: game.deck,
        gameMode: game.gameMode,
        rapidType: game.rapidType,
        scores: [...game.scores],
        gameHistory: [...game.gameHistory],
        finalScores: isFinished ? [...game.scores] : undefined,
        winner: winnerNames,
        duration: game.elapsedTime,
        isFinished: gameToSave.isFinished,
        scoringRules: game.scoringRules,
        direction: game.gameMode === 'normal' ? game.direction : null,
        round: isFinished ? undefined : game.round,
        cards: isFinished ? undefined : game.cards,
        deal: isFinished ? undefined : game.deal,
        maxRoundsPlayed: isFinished ? undefined : game.maxRoundsPlayed,
        actionHistory: isFinished ? undefined : [...game.actionHistory],
        activeBidderIndex: isFinished ? undefined : game.activeBidderIndex
    };

    const existingIndex = currentHistory.findIndex(g => g.id === gameData.id);
    if (existingIndex !== -1) {
        currentHistory[existingIndex] = gameData;
    } else {
        currentHistory.push(gameData);
    }

    const limit = currentSettings.historyLimit === 'Infinity' ? Infinity : parseInt(currentSettings.historyLimit);
    if (currentHistory.length > limit) {
        currentHistory.sort((a, b) => a.id - b.id).splice(0, currentHistory.length - limit);
    }

    const authState = getAuthState();
    const userId = (authState.isAuthenticated && authState.user) ? authState.user.uid : null;

    saveGameHistory(currentHistory, userId);
}

// --- GAME FLOW FUNCTIONS ---

// --- GAME FLOW FUNCTIONS ---

/**
 * Initializes and starts a new game session.
 * Resets state but preserves players/config.
 */
export function startGame() {
    // CRÍTICO: Capturar jugadores y configuración ANTES de resetear
    const preResetGame = getGame();
    const preservedPlayers = preResetGame.players || [];
    const preservedDeck = preResetGame.deck || 40;
    const preservedGameMode = preResetGame.gameMode || 'normal';
    const preservedScoringRules = preResetGame.scoringRules;

    console.log('[GameLoop] 🎮 Iniciando juego con', preservedPlayers.length, 'jugadores:',
        preservedPlayers.map(p => p.name));

    // Ahora resetear el estado del juego
    dispatch(resetGame());

    // Restaurar inmediatamente los datos que necesitamos
    dispatch(setPlayers(preservedPlayers));
    dispatch(setDeck(preservedDeck));
    dispatch(setGameMode(preservedGameMode));
    if (preservedScoringRules) {
        dispatch(setScoringRules(preservedScoringRules));
    }

    const game = getGame();
    const players = game.players || [];

    if (players.length < 2) {
        if (players.length === 0) {
            console.warn("[GameLoop] ⚠️ startGame called with no players in state");
        }
        return; // No continuar si no hay suficientes jugadores
    }

    if (typeof localStorage !== 'undefined') localStorage.setItem('pochaPlayers', JSON.stringify(players));

    // Shake to Shuffle Logic (Async/UI)
    import('../infrastructure/shake-shuffle.js').then(({ showShakeModal, initShakeShuffle }) => {
        if (initShakeShuffle()) {
            showShakeModal(() => {
                continueStartGame();
            });
        } else {
            const deal = Math.floor(Math.random() * players.length);
            dispatch(setFirstDealer(deal));
            continueStartGame();
        }
    });
}

export function continueStartGame() {
    const game = getGame();
    // Re-dispatch initGame to formalize the start with current state params
    dispatch(initGame({
        players: game.players,
        deck: game.deck,
        gameMode: game.gameMode,
        rapidType: game.rapidType,
        scoringRules: game.scoringRules, // Should be in state
        firstDealer: game.deal
    }));

    const initializedGame = getGame();
    registerConfiguredBots();

    import('../domain/moment-system.js').then(({ clearMomentsHistory }) => clearMomentsHistory());
    import('../state/replay-system.js').then(({ clearReplayEvents, saveReplayEvent, EVENT_TYPES }) => {
        clearReplayEvents();
        saveReplayEvent(EVENT_TYPES.GAME_STARTED, {
            players: initializedGame.players.map(p => ({ name: p.name })),
            deck: initializedGame.deck,
            max: initializedGame.max,
            gameMode: initializedGame.gameMode
        });
        saveReplayEvent(EVENT_TYPES.ROUND_STARTED, {
            round: 1,
            cards: initializedGame.cards,
            deal: initializedGame.deal
        });
    });

    import('../domain/moment-system.js').then(({ detectMoments }) => detectMoments({ type: 'game_start' }));

    saveActionState('init');
    saveGameToHistory(false);
    saveCurrentSession(initializedGame);
    startGameTimer();
    requestWakeLock();

    if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('pocha:game-started'));

    import('../infrastructure/audio.js').then(({ startBackgroundMusic }) => startBackgroundMusic());

    // Setup AI Mode
    import('../ui/bot-setup.js').then(async ({ getBotConfig }) => {
        const botConfig = getBotConfig();

        if (botConfig && botConfig.enabled) {
            const { createDeck, shuffleDeck, dealCards } = await import('../domain/deck.js');
            const { dealCards: dealCardsAction } = await import('../state/actions.js');

            const currentGame = getState().game;

            const deck = createDeck(currentGame.deck);
            const shuffled = shuffleDeck(deck);
            const { hands, trumpCard } = dealCards(shuffled, currentGame.players.length, currentGame.cards);

            dispatch(dealCardsAction(hands, trumpCard));

            // Sync legacy state
            legacyState.hands = hands;
            legacyState.trumpCard = trumpCard;
            legacyState.trumpSuit = trumpCard?.suit || null;

            showToast(`Triunfo: ${trumpCard?.suit || 'sin triunfo'} 🎴`, 'info', 2000);

            const { showAIInterface, renderHumanHand } = await import('../ui/ai-ui.js');
            showAIInterface();
            renderHumanHand(hands[0]);
        }

        updateHeader();
        updateHistory();
        updateScoreChart();

        // Sync legacy state completely (until legacy is removed)
        const gameData = getState().game;
        Object.assign(legacyState, {
            players: gameData.players || [],
            round: gameData.round,
            cards: gameData.cards,
            deal: gameData.deal,
            deck: gameData.deck,
            max: gameData.max,
            bids: gameData.bids || [],
            scores: gameData.scores || [],
            gameMode: gameData.gameMode,
            scoringRules: gameData.scoringRules,
            currentGameId: gameData.currentGameId
        });

        showScreen('game');

        // CRÍTICO: Renderizar la UI de bids (mesa y keypad de bazas)
        import('../ui/bids.js').then(({ renderBids }) => {
            const bidsContainer = document.getElementById('bids');
            if (bidsContainer) {
                bidsContainer.classList.remove('hidden');
                renderBids(bidsContainer, getState());
                console.log('[GameLoop] ✅ UI de bazas renderizada');
            }
        });
    });
}

/**
 * Advances the game to the next round.
 * Handles logic for dealing, card count, and AI setup for the new round.
 */
export function nextRound() {
    const game = getGame();

    import('../state/replay-system.js').then(({ saveReplayEvent, EVENT_TYPES }) => {
        saveReplayEvent(EVENT_TYPES.ROUND_STARTED, {
            round: game.round + 1,
            cards: game.cards,
            deal: game.deal
        });
    });

    import('../infrastructure/audio.js').then(({ adjustMusicIntensity }) => {
        const totalRounds = game.gameMode === 'rapid' ? game.rapidRoundCount : (game.max * 2 - 1);
        adjustMusicIntensity(game.round, totalRounds);
    });

    const nextRoundNum = game.round + 1;
    let newCards = game.cards;

    const direction = game.direction;

    if (game.gameMode === 'normal') {
        if (direction === 'up') {
            if (game.cards < game.max) newCards++;
        } else {
            if (game.cards > 1) newCards--;
        }
    }

    const newDeal = (game.deal + 1) % game.players.length;

    dispatch(startRound(nextRoundNum, newCards, newDeal));

    // Async tasks
    import('../ui/bot-setup.js').then(async ({ getBotConfig }) => {
        const botConfig = getBotConfig();
        if (botConfig && botConfig.enabled) {
            const { createDeck, shuffleDeck, dealCards } = await import('../domain/deck.js');
            const { dealCards: dealCardsAction } = await import('../state/actions.js');

            const currentGame = getState().game;

            const deck = createDeck(currentGame.deck);
            const shuffled = shuffleDeck(deck);
            const { hands, trumpCard } = dealCards(shuffled, currentGame.players.length, currentGame.cards);

            dispatch(dealCardsAction(hands, trumpCard));

            legacyState.hands = hands;
            legacyState.trumpCard = trumpCard;
            legacyState.trumpSuit = trumpCard?.suit || null;

            showToast(`Triunfo: ${trumpCard?.suit || 'sin triunfo'} 🎴`, 'info', 2000);
        }

        const gameData = getState().game;
        legacyState.round = gameData.round;
        legacyState.cards = gameData.cards;
        legacyState.deal = gameData.deal;

        updateHeader();

        saveGameToHistory(false);
        saveCurrentSession(getGame());
    });
}

/**
 * Finalizes the current round.
 * Calculates points, updates history, and determines if game should continue or end.
 */
export function finishRound() {
    updateBotMemoryAfterRound();
    // Removed direct button disable. UI should handle it based on state 'processing' or similar.

    saveActionState('results');

    const game = getGame();
    const roundData = {
        round: game.round,
        cards: game.cards,
        deal: game.deal,
        dealer: game.players[game.deal].name,
        bids: [...game.bids],
        made: [...game.tempMade],
        pts: [],
        oro: game.oro,
        scoringRules: { ...game.scoringRules }
    };

    roundData.pts = calculateRoundPoints(roundData.bids, roundData.made, roundData.scoringRules);

    dispatch(addHistoryEntry(roundData));

    const updatedGame = getGame();
    const newScores = computeTotalScores(updatedGame.gameHistory, updatedGame.players.length, updatedGame.scoringRules);
    dispatch(updateScores(newScores));

    import('../domain/moment-system.js').then(({ detectMoments }) => detectMoments({ type: 'round_end' }));

    animateRoundFeedback(roundData);

    setTimeout(() => {
        updateHistory();
        updateScoreChart();
        if (typeof document !== 'undefined' && document.getElementById('game')?.classList.contains('active')) {
            import('../ui/sidebars.js').then(({ updateSidebars }) => updateSidebars('game'));
        }

        let endGame = false, showContinueModal = false;

        const currentGame = getGame();

        if (currentGame.gameMode === 'normal') {
            const direction = currentGame.direction;
            if (currentGame.cards === currentGame.max) {
                dispatch(restoreState({ maxRoundsPlayed: currentGame.maxRoundsPlayed + 1 }));
                const updatedMaxRoundsPlayed = currentGame.maxRoundsPlayed + 1;

                if (direction === 'up' && updatedMaxRoundsPlayed >= currentGame.players.length) {
                    showContinueModal = true;
                    updateContinueModalMessage();
                }
            }
            if (direction === 'down' && currentGame.cards === 1) endGame = true;
        } else if (currentGame.gameMode === 'rapid') {
            const newRapidCount = currentGame.rapidRoundCount + 1;
            dispatch(restoreState({ rapidRoundCount: newRapidCount }));
            if (newRapidCount >= currentGame.players.length) {
                showContinueModal = true;
                updateContinueModalMessage();
                dispatch(restoreState({ rapidRoundCount: 0 }));
            }
        }

        if (endGame) finalizeGame();
        else if (showContinueModal) {
            // Decoupled UI: Dispatch generic event or state change?
            // keeping direct UI class toggle as "UI Glue" for now, as refactor focused on IO.
            if (typeof document !== 'undefined') document.getElementById('continue-modal').classList.remove('hidden');
        }
        else nextRound();

    }, getSettings().animations ? 1600 : 100);
}

/**
 * Ends the game session.
 * Calculats final standings and saves to history.
 */
export function finalizeGame() {
    const game = getGame();

    stopTimer();

    if (game.gameHistory && game.gameHistory.length > 0) {
        const scores = computeTotalScores(game.gameHistory, game.players.length, game.scoringRules);
        dispatch(updateScores(scores));
    }

    const finalGame = getGame();

    import('../domain/moment-system.js').then(({ detectMoments }) => detectMoments({ type: 'game_end' }));

    const sortedPlayers = finalGame.players.map((p, i) => ({ ...p, score: finalGame.scores[i] })).sort((a, b) => b.score - a.score);

    import('../state/replay-system.js').then(({ saveReplayEvent, EVENT_TYPES }) => {
        saveReplayEvent(EVENT_TYPES.GAME_FINISHED, {
            winner: sortedPlayers[0].name,
            winnerScore: sortedPlayers[0].score,
            duration: finalGame.elapsedTime
        });
    });

    dispatch(finishGameAction());

    const newGlobalStats = calculateNewGlobalStats(getState().globalStats, sortedPlayers);
    dispatch(updateGlobalStatsAction(newGlobalStats));

    saveGameToHistory(true);
    saveCurrentSession(getGame());

    import('../domain/achievements.js').then(({ checkAchievements }) => checkAchievements());

    // Dispatch Event, UI should listen
    if (typeof document !== 'undefined') {
        document.dispatchEvent(new CustomEvent('pocha:game-finished'));
        // Direct manipulation removed here (UI controller subscribes to event) or kept minimal?
        // User requested removing specific IDs. 
        // We will trust the event 'pocha:game-finished' is handled by UI/Main.
    }

    releaseWakeLock();
    showFinalResults();
}

export function finishEditingRound(editContext) {
    const { roundNum, source, originalState } = editContext;
    const game = getGame();

    const updatedRoundData = {
        made: [...game.tempMade],
        bids: [...game.bids]
    };

    // Removed direct ID read. 'oro' should be in state from SET_ORO action during edit.
    updatedRoundData.oro = game.oro;

    dispatch(updateHistoryEntry(roundNum - 1, updatedRoundData));

    // Recalculate everything
    const updatedGame = getGame();
    const entry = updatedGame.gameHistory[roundNum - 1];
    entry.pts = calculateRoundPoints(entry.bids, entry.made, entry.scoringRules);
    dispatch(updateHistoryEntry(roundNum - 1, entry));

    const finalGame = getGame();
    const newScores = computeTotalScores(finalGame.gameHistory, finalGame.players.length, finalGame.scoringRules);
    dispatch(updateScores(newScores));

    showToast(`Ronda ${roundNum} actualizada`, "success");

    if (source === 'final') {
        showScreen('menu');
    } else {
        if (originalState) {
            dispatch(restoreState(originalState));
        }

        showScreen('game');
        updateHistory();
        updateScoreChart();
    }
    const finalSavedGame = getGame();
    saveCurrentSession(finalSavedGame);
    saveGameToHistory(source === 'final', finalSavedGame);
}

function updateBotMemoryAfterRound() {
    const dispatcher = getActionDispatcher();
    const game = getGame();

    const roundPoints = calculateRoundPoints(game.bids, game.tempMade, game.scoringRules);
    const maxRoundScore = Math.max(...roundPoints);
    const winnerIndex = roundPoints.indexOf(maxRoundScore);

    const allBotsInfo = dispatcher.getAllBotsInfo();
    allBotsInfo.forEach(({ playerIndex }) => {
        const bot = dispatcher.getBot(playerIndex);
        if (!bot) return;
        const bid = game.bids[playerIndex];
        const made = game.tempMade[playerIndex];
        const score = roundPoints[playerIndex];
        const wasHit = bid === made;

        bot.memory.recordRound(
            { bid, made, score, wasHit },
            {
                allScores: roundPoints,
                winnerIndex: winnerIndex,
                playerIndex: playerIndex
            }
        );
    });
}

// --- TIMER LOGIC ---
let gameTimerInterval = null;
let timerStartTime = 0;

export function startGameTimer() {
    if (gameTimerInterval) clearInterval(gameTimerInterval);

    const game = getGame();
    timerStartTime = Date.now() - ((game.elapsedTime || 0) * 1000);

    // Initial update
    dispatch(updateElapsedTime(game.elapsedTime || 0));

    gameTimerInterval = setInterval(() => {
        const now = Date.now();
        const currentElapsed = Math.floor((now - timerStartTime) / 1000);

        // Dispatch action to update store (Reactive UI will handle display)
        dispatch(updateElapsedTime(currentElapsed));
    }, 1000);

    dispatch(toggleTimerPause(false));
}

export function toggleGameTimer() {
    if (gameTimerInterval) {
        pauseGameTimer();
    } else {
        startGameTimer();
    }
}

export function stopTimer() {
    if (gameTimerInterval) {
        clearInterval(gameTimerInterval);
        gameTimerInterval = null;
    }
    dispatch(toggleTimerPause(true));
}

export function pauseGameTimer() {
    stopTimer();
    const now = Date.now();
    const finalElapsed = Math.floor((now - timerStartTime) / 1000);
    dispatch(restoreState({ elapsedTime: finalElapsed }));
}

// updateTimerDisplay removed. State updates drive UI.

export async function handleHumanBidInput(bid) {
    const { setBid } = await import('../state/actions.js');
    const { hideBiddingUI } = await import('../ui/ai-ui.js');

    // Human bid
    dispatch(setBid(0, bid));

    // Legacy sync
    if (typeof legacyState !== 'undefined') {
        if (!legacyState.bids) legacyState.bids = [];
        legacyState.bids[0] = bid;
    }

    hideBiddingUI();

    // Dispatch generic status update if needed, or let UI react to SetBid
    // We removed direct DOM access

    const storeState = getState();
    const players = storeState.game.players;
    const aiController = getAIController();

    // Process Bot Bids
    for (let i = 1; i < players.length; i++) {
        // Optional: UI feedback that bot is thinking? 
        // The AIController has simulation delay, so UI might hang if we await?
        // No, await frees the loop for other things? No, JS is single threaded.
        // But AIController uses setTimeout inside simulate, so it's non-blocking.

        // AI Controller integration
        const result = await aiController.processBidAction(i);

        if (result.success && result.action) {
            const botBid = result.action.payload.bid;

            dispatch(setBid(i, botBid));

            if (typeof legacyState !== 'undefined') legacyState.bids[i] = botBid;
        } else {
            console.error(`Error in Bot ${i} bid:`, result.error);
            // Fallback just in case
            const fallbackBid = Math.floor(Math.random() * 2);
            dispatch(setBid(i, fallbackBid));
        }
    }
}
