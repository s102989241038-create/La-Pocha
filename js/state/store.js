/* STORE.JS
   Central state store with dispatch and subscribe pattern.
   Single source of truth for all application state.
   
   Usage:
   - getState() - Get current state (immutable copy)
   - dispatch(action) - Only way to modify state
   - subscribe(listener) - React to state changes
*/

import { rootReducer, initialGameState, initialSettingsState, initialGlobalStatsState } from './reducers.js';

// ============================================
// STORE SINGLETON
// ============================================

let currentState = {
    game: { ...initialGameState },
    settings: { ...initialSettingsState },
    globalStats: { ...initialGlobalStatsState }
};

const listeners = new Set();

// ============================================
// PUBLIC API
// ============================================

/**
 * Get the current state (returns a shallow copy to prevent external mutations)
 * @returns {Object} Current application state
 */
// Helper for Deep Copy
function deepClone(obj) {
    if (typeof structuredClone === 'function') {
        try {
            return structuredClone(obj);
        } catch (e) {
            console.warn('[Store] structuredClone failed (likely non-serializable data), falling back to JSON', e);
        }
    }
    return JSON.parse(JSON.stringify(obj));
}

/**
 * Get the current state (returns a DEEP copy to prevent external mutations)
 * @returns {Object} Current application state
 */
export function getState() {
    return deepClone(currentState);
}

/**
 * Get a specific slice of state
 * @param {string} slice - 'game', 'settings', or 'globalStats'
 * @returns {Object} The requested state slice
 */
export function getSlice(slice) {
    if (!currentState[slice]) {
        console.warn(`Unknown state slice: ${slice}`);
        return null;
    }
    return deepClone(currentState[slice]);
}

/**
 * Dispatch an action to modify state
 * @param {Object} action - Action object with type and optional payload
 * @returns {Object} The new state after reduction
 */
export function dispatch(action) {
    if (!action || typeof action.type !== 'string') {
        console.error('Invalid action dispatched:', action);
        return currentState;
    }

    // Logging for debugging (can be disabled in production)
    if (typeof window !== 'undefined' && window.__POCHA_DEBUG__) {
        if (action.type !== 'UPDATE_ELAPSED_TIME' && action.type !== 'SET_TIMER_STATUS') {
            console.log('[Store] Dispatch:', action.type, action.payload);
        }
    }

    // Apply reducer
    const previousState = currentState;
    currentState = rootReducer(currentState, action);

    // Notify listeners if state changed
    if (currentState !== previousState) {
        listeners.forEach(listener => {
            try {
                listener(currentState, action, previousState);
            } catch (error) {
                console.error('Error in store listener:', error);
            }
        });
    }

    return currentState;
}

/**
 * Subscribe to state changes
 * @param {Function} listener - Callback (newState, action, prevState) => void
 * @returns {Function} Unsubscribe function
 */
export function subscribe(listener) {
    if (typeof listener !== 'function') {
        console.error('Listener must be a function');
        return () => { };
    }

    listeners.add(listener);

    // Return unsubscribe function
    return () => {
        listeners.delete(listener);
    };
}

/**
 * Replace the entire state (for hydration/restore purposes)
 * @param {Object} newState - Complete state object
 */
export function replaceState(newState) {
    if (!newState) return;

    currentState = {
        game: { ...initialGameState, ...(newState.game || {}) },
        settings: { ...initialSettingsState, ...(newState.settings || {}) },
        globalStats: { ...initialGlobalStatsState, ...(newState.globalStats || {}) }
    };

    // Notify listeners of hydration
    listeners.forEach(listener => {
        try {
            listener(currentState, { type: '__HYDRATE__' }, null);
        } catch (error) {
            console.error('Error in store listener during hydration:', error);
        }
    });
}

/**
 * Reset store to initial state
 */
export function resetStore() {
    currentState = {
        game: { ...initialGameState },
        settings: { ...initialSettingsState },
        globalStats: { ...initialGlobalStatsState }
    };

    listeners.forEach(listener => {
        try {
            listener(currentState, { type: '__RESET__' }, null);
        } catch (error) {
            console.error('Error in store listener during reset:', error);
        }
    });
}

// ============================================
// MIDDLEWARE SUPPORT
// ============================================

const middlewares = [];

/**
 * Add middleware for dispatch interception
 * @param {Function} middleware - (store) => (next) => (action) => result
 */
export function applyMiddleware(middleware) {
    middlewares.push(middleware);
}

// ============================================
// DEBUG HELPERS
// ============================================

/**
 * Enable debug mode
 */
export function enableDebug() {
    if (typeof window !== 'undefined') {
        window.__POCHA_DEBUG__ = true;
        window.__POCHA_STORE__ = {
            getState,
            getSlice,
            dispatch,
            subscribe
        };
        console.log('[Store] Debug mode enabled. Access store via window.__POCHA_STORE__');
    }
}

/**
 * Get state history for debugging (if middleware enabled)
 */
export function getStateHistory() {
    // Will be implemented if history middleware is added
    return [];
}

// ============================================
// SELECTORS (convenience getters)
// ============================================

export const selectors = {
    // Game selectors
    getPlayers: () => currentState.game.players,
    getScores: () => currentState.game.scores,
    getCurrentRound: () => currentState.game.round,
    getBids: () => currentState.game.bids,
    getMade: () => currentState.game.made,
    getGameHistory: () => currentState.game.gameHistory,
    isGameFinished: () => currentState.game.isFinished,
    getGameMode: () => currentState.game.gameMode,
    getDeck: () => currentState.game.deck,
    getMax: () => currentState.game.max,
    getDealer: () => currentState.game.deal,

    // Settings selectors
    getTheme: () => currentState.settings.theme,
    getAtmosphere: () => currentState.settings.atmosphere,
    getLanguage: () => currentState.settings.language,
    getScoringSettings: () => currentState.settings.scoring,

    // Global stats selectors
    getPlayerStats: (playerName) => currentState.globalStats.players[playerName] || null,
    getRecords: () => currentState.globalStats.records
};
