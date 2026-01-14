/* PERSISTENCE.JS
   Infrastructure layer for handling data persistence (localStorage, etc).
   Decouples storage logic from domain and core logic.
*/

/**
 * Saves the current game session state.
 * @param {Object} state - The complete state object to save.
 */
export function saveCurrentSession(state) {
    try {
        // We might want to filter what gets saved here if the state is too large
        // But for now, we save the game slice as in the original code
        // and potentially settings/stats if needed, though they usually have their own keys.
        // aligning with original `pocha_current_session` usage which seemed to be the game object.
        localStorage.setItem('pocha_current_session', JSON.stringify(state));
    } catch (e) {
        console.warn('Persistence: Save session failed', e);
    }
}

/**
 * Clears the current game session.
 */
export function clearCurrentSession() {
    localStorage.removeItem('pocha_current_session');
}

/**
 * Retrieves the current session if it exists.
 * @returns {Object|null} The saved state or null.
 */
export function getCurrentSession() {
    try {
        const data = localStorage.getItem('pocha_current_session');
        return data ? JSON.parse(data) : null;
    } catch (e) {
        console.warn('Persistence: Load session failed', e);
        return null;
    }
}

/**
 * Retrieves the game history, optionally filtered by user ID.
 * @param {string|null} userId - The user ID to namespace history (optional).
 * @returns {Array} The list of past games.
 */
export function getGameHistory(userId = null) {
    try {
        const key = userId ? `pochaGameHistory_${userId}` : 'pochaGameHistory';
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : [];
    } catch (e) {
        console.warn('Persistence: Get history failed', e);
        return [];
    }
}

/**
 * Saves the game history.
 * @param {Array} history - The history array to save.
 * @param {string|null} userId - The user ID (optional).
 */
export function saveGameHistory(history, userId = null) {
    try {
        const key = userId ? `pochaGameHistory_${userId}` : 'pochaGameHistory';
        localStorage.setItem(key, JSON.stringify(history));
    } catch (e) {
        console.warn('Persistence: Save history failed', e);
    }
}

/**
 * Saves specific item to local storage.
 * @param {string} key 
 * @param {any} value 
 */
export function saveItem(key, value) {
    try {
        const val = typeof value === 'object' ? JSON.stringify(value) : value;
        localStorage.setItem(key, val);
    } catch (e) {
        console.warn(`Persistence: Save ${key} failed`, e);
    }
}

/**
 * Gets item from local storage.
 * @param {string} key 
 * @returns {any}
 */
export function getItem(key) {
    return localStorage.getItem(key);
}
