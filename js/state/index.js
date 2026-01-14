/* STATE/INDEX.JS
   Central export file for the state layer.
   Contains global state, reducers, and event handling.
*/

// Main game state
export {
    avatarColors,
    gameModeRules,
    defaultSettings,
    state,
    settings,
    loadSettings,
    saveSettings,
    globalStats,
    loadGlobalStats,
    saveGlobalStats,
    saveCurrentSession,
    loadCurrentSession,
    clearCurrentSession,
    resetGameState,
    updateGameState
} from './game-state.js';

// Event system
export {
    EVENT_TYPES,
    createEvent
} from './events/event-types.js';

export {
    getInitialState,
    applyEvent,
    reconstructState
} from './events/event-reducer.js';

// Replay system
export * from './replay-system.js';
export * from './replay/replay-engine.js';

// Central Store (New Architecture)
export {
    getState,
    getSlice,
    dispatch,
    subscribe,
    replaceState,
    resetStore,
    enableDebug,
    selectors
} from './store.js';

// Actions
export { ACTION_TYPES } from './actions.js';
export * from './actions.js';

// Reducers (for testing/extension)
export {
    gameReducer,
    settingsReducer,
    globalStatsReducer,
    rootReducer,
    initialGameState,
    initialSettingsState,
    initialGlobalStatsState
} from './reducers.js';
