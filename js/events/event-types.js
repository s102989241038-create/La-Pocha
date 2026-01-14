/* EVENT-TYPES.JS
   Definición de tipos de eventos del sistema
   Todos los eventos deben ser inmutables y reproducibles
*/

/**
 * Tipos de eventos estándar del juego
 * Cada evento debe tener: id, timestamp, type, payload
 */
export const EVENT_TYPES = {
    // Eventos de juego
    GAME_STARTED: 'GAME_STARTED',
    GAME_FINISHED: 'GAME_FINISHED',
    GAME_PAUSED: 'GAME_PAUSED',
    GAME_RESUMED: 'GAME_RESUMED',
    
    // Eventos de ronda
    ROUND_STARTED: 'ROUND_STARTED',
    ROUND_FINISHED: 'ROUND_FINISHED',
    ROUND_WON: 'ROUND_WON',
    
    // Eventos de apuestas
    BID_PLACED: 'BID_PLACED',
    BID_UPDATED: 'BID_UPDATED',
    BID_CONFIRMED: 'BID_CONFIRMED',
    
    // Eventos de puntuación
    SCORE_UPDATED: 'SCORE_UPDATED',
    SCORE_RECALCULATED: 'SCORE_RECALCULATED',
    
    // Eventos de liderazgo
    LEADER_CHANGED: 'LEADER_CHANGED',
    
    // Eventos de momentos
    MOMENT_DETECTED: 'MOMENT_DETECTED',
    
    // Eventos de configuración
    SETTINGS_CHANGED: 'SETTINGS_CHANGED',
    RULES_CHANGED: 'RULES_CHANGED'
};

/**
 * Crea un evento inmutable
 * @param {string} type - Tipo de evento (EVENT_TYPES)
 * @param {object} payload - Datos del evento (será clonado profundamente)
 * @param {number} timestamp - Timestamp opcional (por defecto Date.now())
 * @param {string} id - ID opcional (por defecto generado)
 * @returns {GameEvent} Evento inmutable
 */
export function createGameEvent(type, payload, timestamp = null, id = null) {
    return {
        id: id || `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: timestamp || Date.now(),
        type,
        payload: JSON.parse(JSON.stringify(payload)) // Deep clone para inmutabilidad
    };
}

/**
 * Valida que un evento tenga la estructura correcta
 * @param {object} event - Evento a validar
 * @returns {boolean} true si es válido
 */
export function isValidEvent(event) {
    return event &&
           typeof event.id === 'string' &&
           typeof event.timestamp === 'number' &&
           typeof event.type === 'string' &&
           typeof event.payload === 'object' &&
           Object.values(EVENT_TYPES).includes(event.type);
}

/**
 * Serializa un evento a JSON
 * @param {GameEvent} event - Evento a serializar
 * @returns {string} JSON string
 */
export function serializeEvent(event) {
    return JSON.stringify(event);
}

/**
 * Deserializa un evento desde JSON
 * @param {string} jsonString - JSON string
 * @returns {GameEvent} Evento deserializado
 */
export function deserializeEvent(jsonString) {
    const event = JSON.parse(jsonString);
    if (!isValidEvent(event)) {
        throw new Error('Invalid event structure');
    }
    return event;
}









