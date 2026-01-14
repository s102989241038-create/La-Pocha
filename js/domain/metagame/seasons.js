/* SEASONS.JS
   Sistema de Temporadas
   Funciones puras para cálculo de temporadas y rankings
*/

// Duración de temporadas (en milisegundos)
export const SEASON_DURATIONS = {
    MONTHLY: 30 * 24 * 60 * 60 * 1000,  // 30 días
    QUARTERLY: 90 * 24 * 60 * 60 * 1000  // 90 días
};

// Tipos de temporadas
export const SEASON_TYPES = {
    MONTHLY: 'monthly',
    QUARTERLY: 'quarterly'
};

/**
 * Obtiene la temporada actual (función pura)
 * @param {string} type - Tipo de temporada (SEASON_TYPES)
 * @param {number} currentTime - Timestamp actual (por defecto Date.now())
 * @returns {object} Información de la temporada
 */
export function getCurrentSeason(type = SEASON_TYPES.MONTHLY, currentTime = Date.now()) {
    const duration = type === SEASON_TYPES.MONTHLY 
        ? SEASON_DURATIONS.MONTHLY 
        : SEASON_DURATIONS.QUARTERLY;
    
    const seasonStart = getSeasonStart(type, currentTime);
    const seasonEnd = seasonStart + duration;
    
    return {
        id: getSeasonId(seasonStart, type),
        type,
        start: seasonStart,
        end: seasonEnd,
        isActive: currentTime >= seasonStart && currentTime < seasonEnd,
        progress: Math.min(100, ((currentTime - seasonStart) / duration) * 100)
    };
}

/**
 * Obtiene el inicio de la temporada (función pura)
 */
function getSeasonStart(type, currentTime) {
    const now = new Date(currentTime);
    
    if (type === SEASON_TYPES.MONTHLY) {
        return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    } else {
        // Trimestral: enero, abril, julio, octubre
        const quarter = Math.floor(now.getMonth() / 3);
        return new Date(now.getFullYear(), quarter * 3, 1).getTime();
    }
}

/**
 * Genera un ID único para la temporada (función pura)
 */
function getSeasonId(startTime, type) {
    const date = new Date(startTime);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    
    if (type === SEASON_TYPES.MONTHLY) {
        return `${year}-${String(month).padStart(2, '0')}`;
    } else {
        const quarter = Math.floor(month / 3) + 1;
        return `${year}-Q${quarter}`;
    }
}

/**
 * Obtiene el ID de temporada para una fecha (función pura)
 */
export function getSeasonIdForDate(timestamp, type = SEASON_TYPES.MONTHLY) {
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    
    if (type === SEASON_TYPES.MONTHLY) {
        return `${year}-${String(month).padStart(2, '0')}`;
    } else {
        const quarter = Math.floor(month / 3) + 1;
        return `${year}-Q${quarter}`;
    }
}

/**
 * Filtra partidas por temporada (función pura)
 * @param {Array} games - Array de partidas
 * @param {string} seasonId - ID de temporada
 * @returns {Array} Partidas de la temporada
 */
export function filterGamesBySeason(games, seasonId) {
    return games.filter(game => {
        if (!game.isFinished || !game.date) return false;
        const gameSeasonId = getSeasonIdForDate(game.date);
        return gameSeasonId === seasonId;
    });
}

/**
 * Calcula el ranking de una temporada (función pura)
 * @param {Array} games - Partidas de la temporada
 * @returns {Array} Ranking ordenado
 */
export function calculateSeasonRanking(games) {
    const playerStats = {};
    
    games.forEach(game => {
        if (!game.isFinished || !game.finalScores || !game.players) return;
        
        game.players.forEach((player, index) => {
            const playerName = player.name || player;
            if (!playerStats[playerName]) {
                playerStats[playerName] = {
                    name: playerName,
                    wins: 0,
                    totalGames: 0,
                    totalScore: 0,
                    avgScore: 0,
                    bestScore: -Infinity
                };
            }
            
            const stats = playerStats[playerName];
            stats.totalGames++;
            stats.totalScore += game.finalScores[index] || 0;
            stats.avgScore = stats.totalScore / stats.totalGames;
            stats.bestScore = Math.max(stats.bestScore, game.finalScores[index] || 0);
            
            // Verificar si ganó
            const maxScore = Math.max(...game.finalScores);
            if (game.finalScores[index] === maxScore) {
                stats.wins++;
            }
        });
    });
    
    // Ordenar por wins (prioridad) y luego por avgScore
    return Object.values(playerStats).sort((a, b) => {
        if (b.wins !== a.wins) return b.wins - a.wins;
        return b.avgScore - a.avgScore;
    });
}

/**
 * Obtiene el historial de temporadas (función pura)
 * @param {Array} games - Todas las partidas
 * @param {string} type - Tipo de temporada
 * @returns {Array} Array de temporadas con sus partidas
 */
export function getSeasonsHistory(games, type = SEASON_TYPES.MONTHLY) {
    const finishedGames = games.filter(g => g.isFinished && g.date);
    
    if (finishedGames.length === 0) return [];
    
    // Agrupar por temporada
    const seasonsMap = new Map();
    
    finishedGames.forEach(game => {
        const seasonId = getSeasonIdForDate(game.date, type);
        if (!seasonsMap.has(seasonId)) {
            seasonsMap.set(seasonId, {
                id: seasonId,
                games: [],
                start: new Date(game.date).setDate(1),
                end: null
            });
        }
        seasonsMap.get(seasonId).games.push(game);
    });
    
    // Convertir a array y ordenar
    return Array.from(seasonsMap.values())
        .map(season => {
            const dates = season.games.map(g => g.date).sort((a, b) => a - b);
            season.start = dates[0];
            season.end = dates[dates.length - 1];
            return season;
        })
        .sort((a, b) => b.start - a.start);
}







