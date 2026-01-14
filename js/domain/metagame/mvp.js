/* MVP.JS
   Sistema de cálculo de MVP (Most Valuable Player)
   Funciones puras para determinar el jugador más valioso
*/

/**
 * Calcula el MVP de una partida (función pura)
 * @param {object} gameData - Datos de la partida
 * @param {function} calculateGameStats - Función para calcular estadísticas (inyectada)
 * @returns {object|null} MVP o null si no hay datos
 */
export function calculateMVP(gameData, calculateGameStats) {
    if (!gameData || !gameData.gameHistory || gameData.gameHistory.length === 0) {
        return null;
    }
    
    const stats = calculateGameStats({
        players: gameData.players,
        gameHistory: gameData.gameHistory,
        finalScores: gameData.finalScores || [],
        scoringRules: gameData.scoringRules || { hitBase: 10, hitPerTrick: 5, missPerTrick: -5 }
    });
    
    if (!stats || !stats.playerStats || stats.playerStats.length === 0) {
        return null;
    }
    
    // Calcular score MVP (combinación de varios factores)
    const mvpScores = stats.playerStats.map(stat => {
        const hitRate = stat.totalRounds > 0 ? (parseFloat(stat.hitPercentage) / 100) : 0;
        const avgPoints = stat.totalRounds > 0 ? (stat.totalPoints / stat.totalRounds) : 0;
        const streakBonus = stat.maxStreak * 2;
        const leadershipBonus = stat.leadRoundsCount * 1.5;
        
        // Score MVP = hitRate * 30 + avgPoints * 0.5 + streakBonus + leadershipBonus
        return {
            player: stat.player,
            score: (hitRate * 30) + (avgPoints * 0.5) + streakBonus + leadershipBonus,
            stats: {
                hitRate: parseFloat(stat.hitPercentage),
                avgPoints,
                maxStreak: stat.maxStreak,
                roundsLed: stat.leadRoundsCount
            }
        };
    });
    
    // Ordenar por score MVP
    mvpScores.sort((a, b) => b.score - a.score);
    
    return {
        player: mvpScores[0].player.name,
        score: mvpScores[0].score,
        stats: mvpScores[0].stats
    };
}







