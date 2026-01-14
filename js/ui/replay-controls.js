/* REPLAY-CONTROLS.JS
   Controles de UI para el sistema de replay
   Wrapper sobre replay-engine.js
*/

import { getReplayState, getReplayEventCount, getReplayEvent } from '../state/replay/replay-engine.js';
import { applyEvent } from '../state/events/event-reducer.js';

/**
 * Estado del reproductor de replay
 */
let replayState = {
    isActive: false,
    currentIndex: -1,
    isPlaying: false,
    speed: 1, // x1, x2, x5
    intervalId: null
};

/**
 * Callbacks para actualizar la UI
 */
let uiUpdateCallbacks = {
    onStateChange: null,
    onEventChange: null,
    onPlayStateChange: null
};

/**
 * Inicializa el sistema de replay
 * @param {Array<GameEvent>} events - Eventos a reproducir
 * @param {object} callbacks - Callbacks para actualizar UI
 */
export async function initReplay(events, callbacks = {}) {
    if (!events || events.length === 0) {
        throw new Error('No events provided for replay');
    }

    replayState.isActive = true;
    replayState.currentIndex = -1;
    replayState.isPlaying = false;
    replayState.speed = 1;

    uiUpdateCallbacks = {
        onStateChange: callbacks.onStateChange || null,
        onEventChange: callbacks.onEventChange || null,
        onPlayStateChange: callbacks.onPlayStateChange || null
    };

    // Importar eventos
    const { importReplayEvents } = await import('../state/replay/replay-engine.js');
    importReplayEvents(events);

    // Renderizar estado inicial
    renderCurrentState();
}

/**
 * Reproduce el siguiente evento
 */
export function replayNext() {
    const eventCount = getReplayEventCount();

    if (replayState.currentIndex >= eventCount - 1) {
        return; // Ya estamos al final
    }

    replayState.currentIndex++;
    renderCurrentState();

    if (uiUpdateCallbacks.onEventChange) {
        const event = getReplayEvent(replayState.currentIndex);
        uiUpdateCallbacks.onEventChange(event, replayState.currentIndex);
    }
}

/**
 * Retrocede al evento anterior
 */
export function replayPrevious() {
    if (replayState.currentIndex <= -1) {
        return; // Ya estamos al inicio
    }

    replayState.currentIndex--;
    renderCurrentState();

    if (uiUpdateCallbacks.onEventChange) {
        const event = replayState.currentIndex >= 0
            ? getReplayEvent(replayState.currentIndex)
            : null;
        uiUpdateCallbacks.onEventChange(event, replayState.currentIndex);
    }
}

/**
 * Inicia la reproducción automática
 */
export function replayPlay() {
    if (replayState.isPlaying) {
        return;
    }

    replayState.isPlaying = true;

    if (uiUpdateCallbacks.onPlayStateChange) {
        uiUpdateCallbacks.onPlayStateChange(true);
    }

    // Reproducir automáticamente
    const interval = 1000 / replayState.speed; // ms entre eventos
    replayState.intervalId = setInterval(async () => {
        const { getReplayEventCount } = await import('../state/replay/replay-engine.js');
        const eventCount = getReplayEventCount();
        if (replayState.currentIndex >= eventCount - 1) {
            replayPause(); // Llegamos al final
            return;
        }
        replayNext();
    }, interval);
}

/**
 * Pausa la reproducción
 */
export function replayPause() {
    if (!replayState.isPlaying) {
        return;
    }

    replayState.isPlaying = false;

    if (replayState.intervalId) {
        clearInterval(replayState.intervalId);
        replayState.intervalId = null;
    }

    if (uiUpdateCallbacks.onPlayStateChange) {
        uiUpdateCallbacks.onPlayStateChange(false);
    }
}

/**
 * Alterna play/pause
 */
export function replayTogglePlayPause() {
    if (replayState.isPlaying) {
        replayPause();
    } else {
        replayPlay();
    }
}

/**
 * Establece la velocidad de reproducción
 * @param {number} speed - Velocidad (1, 2, 5)
 */
export function setReplaySpeed(speed) {
    if (![1, 2, 5].includes(speed)) {
        console.warn('Invalid replay speed, using 1');
        speed = 1;
    }

    replayState.speed = speed;

    // Si está reproduciendo, reiniciar con nueva velocidad
    if (replayState.isPlaying) {
        replayPause();
        replayPlay();
    }
}

/**
 * Va al inicio del replay
 */
export function replayGoToStart() {
    replayPause();
    replayState.currentIndex = -1;
    renderCurrentState();
}

/**
 * Va al final del replay
 */
export function replayGoToEnd() {
    replayPause();
    const eventCount = getReplayEventCount();
    replayState.currentIndex = eventCount - 1;
    renderCurrentState();
}

/**
 * Finaliza el replay
 */
export function endReplay() {
    replayPause();
    replayState.isActive = false;
    replayState.currentIndex = -1;

    if (uiUpdateCallbacks.onPlayStateChange) {
        uiUpdateCallbacks.onPlayStateChange(false);
    }
}

/**
 * Obtiene el estado actual del reproductor
 * @returns {Promise<object>} Estado del reproductor
 */
export async function getReplayPlayerState() {
    const { getReplayEventCount } = await import('../state/replay/replay-engine.js');
    const totalEvents = getReplayEventCount();

    return {
        isActive: replayState.isActive,
        currentIndex: replayState.currentIndex,
        isPlaying: replayState.isPlaying,
        speed: replayState.speed,
        totalEvents,
        progress: replayState.currentIndex >= 0
            ? ((replayState.currentIndex + 1) / totalEvents) * 100
            : 0
    };
}

/**
 * Renderiza el estado actual
 */
function renderCurrentState() {
    const state = getReplayState(replayState.currentIndex);

    if (uiUpdateCallbacks.onStateChange) {
        uiUpdateCallbacks.onStateChange(state, replayState.currentIndex);
    }
}

