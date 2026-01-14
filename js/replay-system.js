/* REPLAY-SYSTEM.JS (WRAPPER)
   Wrapper de compatibilidad para el sistema de replay refactorizado
   Mantiene la API antigua mientras usa los nuevos módulos
*/

// Re-exportar desde los nuevos módulos
export { EVENT_TYPES, createGameEvent } from './events/event-types.js';
export { applyEvent, reconstructState, getInitialState } from './events/event-reducer.js';
export {
    clearReplayEvents,
    saveReplayEvent,
    exportReplayEvents,
    importReplayEvents,
    getReplayState,
    getReplayEventCount,
    getReplayEvent,
    getReplayEventsByType,
    validateReplayEvents
} from './replay/replay-engine.js';

// Re-exportar controles (mantener compatibilidad con funciones antiguas)
export {
    replayNext,
    replayPrevious,
    replayPlay,
    replayPause,
    replayTogglePlayPause,
    setReplaySpeed,
    replayGoToStart,
    replayGoToEnd,
    endReplay,
    getReplayPlayerState
} from './replay/replay-controls.js';

// Importar initReplay para crear wrapper
import { initReplay } from './replay/replay-controls.js';

/**
 * Inicia el replay (compatibilidad con API antigua y nueva)
 * Acepta tanto un objeto con replayEvents como un array directo de eventos
 * @param {object|Array} gameDataOrEvents - Objeto con replayEvents o array de eventos
 */
export async function startReplay(gameDataOrEvents = null) {
    let events = null;

    // Manejar formato legacy (objeto con replayEvents)
    if (gameDataOrEvents && typeof gameDataOrEvents === 'object' && !Array.isArray(gameDataOrEvents)) {
        if (gameDataOrEvents.replayEvents) {
            events = gameDataOrEvents.replayEvents;
        }
    }
    // Manejar formato nuevo (array directo)
    else if (Array.isArray(gameDataOrEvents)) {
        events = gameDataOrEvents;
    }

    if (events && events.length > 0) {
        await initReplay(events, {
            onStateChange: (state, index) => {
                // Actualizar UI si es necesario
                updateReplayUI(state, index);
            }
        });
    } else {
        console.warn('No replay events provided');
    }
}


/**
 * Actualiza la UI del replay (función legacy)
 */
function updateReplayUI(state, index) {
    // Esta función puede ser implementada según necesidades de UI
    // Por ahora solo loguea
    console.log('Replay state updated:', { state, index });
}
