/* REPLAY-ENGINE.JS
   Motor de replay basado en eventos
   Funciones puras para reconstrucción de estado
*/

import { applyEvent, reconstructState, getInitialState } from '../events/event-reducer.js';
import { EVENT_TYPES, createGameEvent, isValidEvent } from '../events/event-types.js';

/**
 * Almacenamiento de eventos para replay
 */
let replayEvents = [];

/**
 * Limpia todos los eventos de replay
 */
export function clearReplayEvents() {
    replayEvents = [];
}

/**
 * Guarda un evento para el replay
 * @param {string} type - Tipo de evento
 * @param {object} payload - Datos del evento
 */
export function saveReplayEvent(type, payload) {
    const event = createGameEvent(type, payload);
    replayEvents.push(event);
    return event;
}

/**
 * Exporta todos los eventos guardados
 * @returns {Array<GameEvent>} Array de eventos
 */
export function exportReplayEvents() {
    return [...replayEvents]; // Retornar copia
}

/**
 * Importa eventos para replay
 * @param {Array<GameEvent>} events - Array de eventos
 */
export function importReplayEvents(events) {
    replayEvents = [...events]; // Clonar array
}

/**
 * Reconstruye el estado del juego hasta un índice específico
 * @param {number} upToIndex - Índice hasta el cual reconstruir (-1 = todos)
 * @returns {object} Estado reconstruido
 */
export function getReplayState(upToIndex = -1) {
    if (replayEvents.length === 0) {
        return getInitialState();
    }
    
    const finalIndex = upToIndex === -1 
        ? replayEvents.length - 1 
        : Math.min(upToIndex, replayEvents.length - 1);
    
    return reconstructState(replayEvents, finalIndex);
}

/**
 * Obtiene el número total de eventos
 * @returns {number}
 */
export function getReplayEventCount() {
    return replayEvents.length;
}

/**
 * Obtiene un evento específico por índice
 * @param {number} index - Índice del evento
 * @returns {GameEvent|null}
 */
export function getReplayEvent(index) {
    if (index < 0 || index >= replayEvents.length) {
        return null;
    }
    return replayEvents[index];
}

/**
 * Obtiene todos los eventos de un tipo específico
 * @param {string} eventType - Tipo de evento
 * @returns {Array<GameEvent>}
 */
export function getReplayEventsByType(eventType) {
    return replayEvents.filter(event => event.type === eventType);
}

/**
 * Valida que una secuencia de eventos sea válida para replay
 * @param {Array<GameEvent>} events - Array de eventos
 * @returns {boolean}
 */
export function validateReplayEvents(events) {
    if (!Array.isArray(events) || events.length === 0) {
        return false;
    }
    
    // Validar que todos los eventos sean válidos
    for (const event of events) {
        if (!isValidEvent(event)) {
            return false;
        }
    }
    
    // Validar que el primer evento sea GAME_STARTED
    if (events[0].type !== EVENT_TYPES.GAME_STARTED) {
        return false;
    }
    
    return true;
}

