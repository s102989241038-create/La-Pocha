/* TITLES.JS
   Sistema de Títulos
   Funciones puras para cálculo de títulos deterministas
*/

/**
 * Definición de títulos disponibles
 */
export const TITLES = {
    THE_UNBEATABLE: {
        id: 'the_unbeatable',
        name: 'El Imbatible',
        description: '5 victorias seguidas',
        icon: '👑',
        condition: (playerStats) => playerStats.currentWinStreak >= 5,
        calculate: calculateUnbeatable
    },
    
    KING_OF_GOLDS: {
        id: 'king_of_golds',
        name: 'Rey del Oros',
        description: '+100 puntos en rondas con oros x2',
        icon: '🪙',
        condition: (playerStats) => playerStats.oroPoints >= 100,
        calculate: calculateKingOfGolds
    },
    
    NEMESIS: {
        id: 'nemesis',
        name: 'Nemesis',
        description: 'Ganar 10 veces al mismo jugador',
        icon: '⚔️',
        condition: (playerStats) => Object.values(playerStats.winsAgainst || {}).some(count => count >= 10),
        calculate: calculateNemesis
    },
    
    THE_CONSISTENT: {
        id: 'the_consistent',
        name: 'El Constante',
        description: 'Acertar 80%+ en 10 partidas',
        icon: '📊',
        condition: (playerStats) => playerStats.avgHitRate >= 80 && playerStats.gamesWithGoodHitRate >= 10,
        calculate: calculateConsistent
    },
    
    THE_COMEBACK_KING: {
        id: 'the_comeback_king',
        name: 'Rey de las Remontadas',
        description: 'Ganar 3 partidas remontando desde último lugar',
        icon: '🔥',
        condition: (playerStats) => playerStats.comebackWins >= 3,
        calculate: calculateComebackKing
    }
};

/**
 * Calcula todos los títulos de un jugador (función pura)
 * @param {string} playerName - Nombre del jugador
 * @param {Array} gameHistory - Historial de partidas
 * @returns {Array} Array de títulos desbloqueados
 */
export function calculatePlayerTitles(playerName, gameHistory) {
    const finishedGames = gameHistory.filter(g => g.isFinished);
    
    if (finishedGames.length === 0) return [];
    
    // Encontrar índice del jugador
    const playerIndex = findPlayerIndex(playerName, finishedGames);
    if (playerIndex === null) return [];
    
    const unlockedTitles = [];
    
    // Calcular cada título
    Object.values(TITLES).forEach(title => {
        try {
            const stats = title.calculate(finishedGames, playerIndex);
            if (title.condition(stats)) {
                unlockedTitles.push({
                    id: title.id,
                    name: title.name,
                    description: title.description,
                    icon: title.icon,
                    unlockedAt: Date.now()
                });
            }
        } catch (error) {
            console.error(`Error calculando título ${title.id}:`, error);
        }
    });
    
    return unlockedTitles;
}

/**
 * Encuentra el índice más común de un jugador (función pura)
 */
function findPlayerIndex(playerName, games) {
    const indexCounts = {};
    
    games.forEach(game => {
        if (!game.players) return;
        const idx = game.players.findIndex(p => 
            (typeof p === 'string' ? p : p.name) === playerName
        );
        if (idx !== -1) {
            indexCounts[idx] = (indexCounts[idx] || 0) + 1;
        }
    });
    
    if (Object.keys(indexCounts).length === 0) return null;
    
    return parseInt(Object.keys(indexCounts).reduce((a, b) => 
        indexCounts[a] > indexCounts[b] ? a : b
    ));
}

/**
 * Calcula estadísticas para "El Imbatible" (función pura)
 */
function calculateUnbeatable(gameHistory, playerIndex) {
    let winStreak = 0;
    const sortedGames = gameHistory
        .filter(g => g.isFinished)
        .sort((a, b) => (b.date || 0) - (a.date || 0));
    
    for (const game of sortedGames) {
        if (!game.finalScores || game.finalScores.length <= playerIndex) continue;
        const maxScore = Math.max(...game.finalScores);
        const playerScore = game.finalScores[playerIndex];
        
        if (playerScore === maxScore) {
            winStreak++;
        } else {
            break;
        }
    }
    
    return { currentWinStreak: winStreak };
}

/**
 * Calcula estadísticas para "Rey del Oros" (función pura)
 */
function calculateKingOfGolds(gameHistory, playerIndex) {
    let oroPoints = 0;
    
    gameHistory.forEach(game => {
        if (!game.gameHistory) return;
        game.gameHistory.forEach(round => {
            if (round.oro && round.pts && round.pts[playerIndex]) {
                const points = round.pts[playerIndex];
                if (points > 0) {
                    oroPoints += points;
                }
            }
        });
    });
    
    return { oroPoints };
}

/**
 * Calcula estadísticas para "Nemesis" (función pura)
 */
function calculateNemesis(gameHistory, playerIndex) {
    const winsAgainst = {};
    
    gameHistory.forEach(game => {
        if (!game.isFinished || !game.finalScores || !game.players) return;
        const maxScore = Math.max(...game.finalScores);
        const playerScore = game.finalScores[playerIndex];
        
        if (playerScore === maxScore) {
            game.players.forEach((opponent, oppIndex) => {
                if (oppIndex !== playerIndex) {
                    const opponentName = opponent.name || opponent;
                    winsAgainst[opponentName] = (winsAgainst[opponentName] || 0) + 1;
                }
            });
        }
    });
    
    return { winsAgainst };
}

/**
 * Calcula estadísticas para "El Constante" (función pura)
 */
function calculateConsistent(gameHistory, playerIndex) {
    let gamesWithGoodHitRate = 0;
    let totalHitRate = 0;
    let gamesCount = 0;
    
    gameHistory.forEach(game => {
        if (!game.isFinished || !game.gameHistory) return;
        
        let hits = 0;
        let totalRounds = 0;
        
        game.gameHistory.forEach(round => {
            if (round.bids && round.made && round.bids[playerIndex] !== undefined) {
                totalRounds++;
                if (round.bids[playerIndex] === round.made[playerIndex]) {
                    hits++;
                }
            }
        });
        
        if (totalRounds > 0) {
            const hitRate = (hits / totalRounds) * 100;
            totalHitRate += hitRate;
            gamesCount++;
            if (hitRate >= 80) {
                gamesWithGoodHitRate++;
            }
        }
    });
    
    const avgHitRate = gamesCount > 0 ? totalHitRate / gamesCount : 0;
    
    return { avgHitRate, gamesWithGoodHitRate };
}

/**
 * Calcula estadísticas para "Rey de las Remontadas" (función pura)
 */
function calculateComebackKing(gameHistory, playerIndex) {
    let comebackWins = 0;
    
    gameHistory.forEach(game => {
        if (!game.isFinished || !game.gameHistory || game.gameHistory.length < 3) return;
        
        const midPoint = Math.floor(game.gameHistory.length / 2);
        const midScores = calculateScoresAtRound(game.gameHistory, midPoint, playerIndex);
        const finalScores = game.finalScores || [];
        
        if (midScores.length === 0 || finalScores.length === 0) return;
        
        const midRank = getRank(midScores, playerIndex);
        const finalRank = getRank(finalScores, playerIndex);
        const maxFinalScore = Math.max(...finalScores);
        const playerFinalScore = finalScores[playerIndex];
        
        if (midRank === midScores.length && finalRank === 1 && playerFinalScore === maxFinalScore) {
            comebackWins++;
        }
    });
    
    return { comebackWins };
}

/**
 * Helper: Calcula puntuaciones hasta una ronda (función pura)
 */
function calculateScoresAtRound(gameHistory, roundNum, playerIndex) {
    const scores = [];
    const numPlayers = gameHistory[0]?.pts?.length || 0;
    if (numPlayers === 0) return scores;
    
    scores.length = numPlayers;
    scores.fill(0);
    
    for (let i = 0; i < Math.min(roundNum, gameHistory.length); i++) {
        const round = gameHistory[i];
        if (round.pts && round.pts.length > playerIndex) {
            scores.forEach((_, idx) => {
                if (round.pts[idx]) {
                    scores[idx] += round.pts[idx];
                }
            });
        }
    }
    
    return scores;
}

/**
 * Helper: Obtiene el ranking de un jugador (función pura)
 */
function getRank(scores, playerIndex) {
    if (!scores || scores.length === 0 || playerIndex >= scores.length) return scores.length;
    const playerScore = scores[playerIndex];
    return scores.filter(s => s > playerScore).length + 1;
}







