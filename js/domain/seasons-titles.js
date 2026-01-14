/* SEASONS-TITLES.JS (WRAPPER)
   Wrapper de compatibilidad para el sistema de temporadas y títulos refactorizado
*/

import { 
    getCurrentSeason as getCurrentSeasonFromModule, 
    getSeasonIdForDate, 
    filterGamesBySeason, 
    calculateSeasonRanking,
    getSeasonsHistory as getSeasonsHistoryFromModule,
    SEASON_TYPES,
    SEASON_DURATIONS
} from './metagame/seasons.js';

import { 
    calculatePlayerTitles,
    TITLES
} from './metagame/titles.js';

// Re-exportar constantes
export { SEASON_TYPES, SEASON_DURATIONS, TITLES };

/**
 * Obtiene la temporada actual (compatibilidad)
 */
export function getCurrentSeason(type = SEASON_TYPES.MONTHLY) {
    return getCurrentSeasonFromModule(type);
}

/**
 * Obtiene el ranking de la temporada actual (compatibilidad)
 */
export function getSeasonRanking(type = SEASON_TYPES.MONTHLY) {
    // Obtener partidas del historial
    function getGameHistory() {
        try {
            const history = localStorage.getItem('pochaGameHistory');
            return history ? JSON.parse(history) : [];
        } catch (e) {
            return [];
        }
    }
    
    const currentSeason = getCurrentSeasonFromModule(type);
    const allGames = getGameHistory();
    const seasonGames = filterGamesBySeason(allGames, currentSeason.id);
    const ranking = calculateSeasonRanking(seasonGames);
    
    return {
        season: currentSeason,
        ranking,
        totalGames: seasonGames.length
    };
}

/**
 * Calcula todos los títulos de un jugador (compatibilidad)
 */
export function calculatePlayerTitles(playerName) {
    function getGameHistory() {
        try {
            const history = localStorage.getItem('pochaGameHistory');
            return history ? JSON.parse(history) : [];
        } catch (e) {
            return [];
        }
    }
    
    const gameHistory = getGameHistory();
    return calculatePlayerTitles(playerName, gameHistory);
}

/**
 * Obtiene el historial de temporadas (compatibilidad)
 */
export function getSeasonsHistory(type = SEASON_TYPES.MONTHLY) {
    function getGameHistory() {
        try {
            const history = localStorage.getItem('pochaGameHistory');
            return history ? JSON.parse(history) : [];
        } catch (e) {
            return [];
        }
    }
    
    const allGames = getGameHistory();
    return getSeasonsHistoryFromModule(allGames, type);
}
