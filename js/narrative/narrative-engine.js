/* NARRATIVE-ENGINE.JS
   Motor de generación narrativa
   Funciones puras que analizan datos del juego y generan narrativas
*/

import { getNarrativeTemplates } from './templates.js';

/**
 * Analiza los datos del juego y genera una narrativa
 * @param {object} gameData - Datos del juego (inmutables)
 * @returns {object} Narrativa generada
 */
export function generateNarrative(gameData) {
    if (!gameData || !gameData.gameHistory || gameData.gameHistory.length === 0) {
        return getEmptyNarrative();
    }
    
    // Análisis del juego (función pura)
    const analysis = analyzeGame(gameData);
    
    // Ordenar jugadores por puntuación
    const sortedPlayers = gameData.players.map((p, i) => ({
        ...p,
        score: gameData.finalScores[i] || 0,
        index: i
    })).sort((a, b) => b.score - a.score);
    
    // Generar componentes narrativos
    const title = generateTitle(sortedPlayers, analysis);
    const summary = generateSummary(sortedPlayers, analysis, gameData);
    const highlightPlayer = determineHighlightPlayer(sortedPlayers, analysis);
    
    return {
        title,
        summary,
        highlightPlayer,
        analysis,
        metadata: {
            totalRounds: gameData.gameHistory.length,
            totalPlayers: gameData.players.length,
            duration: gameData.duration || 0
        }
    };
}

/**
 * Analiza el juego y extrae insights (función pura)
 * @param {object} gameData - Datos del juego
 * @returns {object} Análisis del juego
 */
function analyzeGame(gameData) {
    const analysis = {
        dominantPlayer: null,
        comebackPlayer: null,
        streaks: [],
        turningPoints: [],
        leadershipChanges: 0,
        closeGame: false,
        dominantFromStart: false,
        finalComeback: false
    };
    
    const totalRounds = gameData.gameHistory.length;
    if (totalRounds === 0) return analysis;
    
    // Calcular liderazgo por ronda
    const roundLeaders = calculateRoundLeaders(gameData);
    
    // Encontrar jugador dominante
    const dominantData = findDominantPlayer(roundLeaders, totalRounds, gameData.players);
    if (dominantData) {
        analysis.dominantPlayer = dominantData;
        analysis.dominantFromStart = roundLeaders[0] === dominantData.index;
    }
    
    // Detectar remontada final
    const comebackData = detectFinalComeback(gameData);
    if (comebackData) {
        analysis.finalComeback = true;
        analysis.comebackPlayer = comebackData;
    }
    
    // Detectar cambios de liderazgo
    const leadershipData = analyzeLeadershipChanges(roundLeaders, gameData.players);
    analysis.leadershipChanges = leadershipData.changes;
    analysis.turningPoints = leadershipData.turningPoints;
    
    // Detectar partida ajustada
    analysis.closeGame = detectCloseGame(gameData);
    
    // Detectar rachas
    analysis.streaks = detectStreaks(gameData);
    
    return analysis;
}

/**
 * Calcula quién lideró cada ronda (función pura)
 */
function calculateRoundLeaders(gameData) {
    const roundLeaders = [];
    const numPlayers = gameData.players.length;
    
    gameData.gameHistory.forEach((round, idx) => {
        const scoresAtRound = calculateScoresAtRound(gameData.gameHistory, idx + 1, numPlayers);
        const leaderIndex = scoresAtRound.indexOf(Math.max(...scoresAtRound));
        roundLeaders.push(leaderIndex);
    });
    
    return roundLeaders;
}

/**
 * Encuentra el jugador dominante (función pura)
 */
function findDominantPlayer(roundLeaders, totalRounds, players) {
    const leaderCounts = new Array(players.length).fill(0);
    roundLeaders.forEach(leaderIndex => {
        if (leaderIndex !== -1 && leaderIndex < leaderCounts.length) {
            leaderCounts[leaderIndex]++;
        }
    });
    
    const maxLeaderRounds = Math.max(...leaderCounts);
    const dominantThreshold = totalRounds * 0.5;
    
    if (maxLeaderRounds > dominantThreshold) {
        const dominantIndex = leaderCounts.indexOf(maxLeaderRounds);
        return {
            index: dominantIndex,
            name: players[dominantIndex].name,
            roundsLed: maxLeaderRounds,
            percentage: (maxLeaderRounds / totalRounds) * 100
        };
    }
    
    return null;
}

/**
 * Detecta remontada final (función pura)
 */
function detectFinalComeback(gameData) {
    if (gameData.gameHistory.length < 3) return null;
    
    const midPoint = Math.floor(gameData.gameHistory.length / 2);
    const earlyScores = calculateScoresAtRound(gameData.gameHistory, midPoint, gameData.players.length);
    const finalScores = gameData.finalScores || [];
    const winnerIndex = finalScores.indexOf(Math.max(...finalScores));
    
    if (winnerIndex === -1) return null;
    
    const earlyRank = getRank(earlyScores, winnerIndex);
    const finalRank = getRank(finalScores, winnerIndex);
    
    if (earlyRank > 2 && (earlyRank - finalRank) >= 2) {
        return {
            index: winnerIndex,
            name: gameData.players[winnerIndex].name,
            earlyRank,
            finalRank,
            improvement: finalScores[winnerIndex] - earlyScores[winnerIndex]
        };
    }
    
    return null;
}

/**
 * Analiza cambios de liderazgo (función pura)
 */
function analyzeLeadershipChanges(roundLeaders, players) {
    const turningPoints = [];
    let changes = 0;
    let previousLeader = roundLeaders[0];
    
    roundLeaders.forEach((currentLeader, idx) => {
        if (idx > 0 && previousLeader !== currentLeader) {
            changes++;
            turningPoints.push({
                round: idx + 1,
                previousLeader: players[previousLeader]?.name || 'Desconocido',
                newLeader: players[currentLeader]?.name || 'Desconocido'
            });
        }
        previousLeader = currentLeader;
    });
    
    return { changes, turningPoints };
}

/**
 * Detecta si la partida fue ajustada (función pura)
 */
function detectCloseGame(gameData) {
    const scores = gameData.finalScores || [];
    if (scores.length < 2) return false;
    
    const sorted = [...scores].sort((a, b) => b - a);
    const winner = sorted[0];
    const second = sorted[1];
    
    const scoreDiff = winner - second;
    const percentageDiff = (scoreDiff / winner) * 100;
    
    return scoreDiff < 10 || percentageDiff < 10;
}

/**
 * Detecta rachas de aciertos (función pura)
 */
function detectStreaks(gameData) {
    const streaks = [];
    const numPlayers = gameData.players.length;
    
    gameData.players.forEach((player, i) => {
        let currentStreak = 0;
        let maxStreak = 0;
        
        gameData.gameHistory.forEach(round => {
            if (round.bids && round.made && round.bids[i] === round.made[i]) {
                currentStreak++;
                maxStreak = Math.max(maxStreak, currentStreak);
            } else {
                currentStreak = 0;
            }
        });
        
        if (maxStreak >= 3) {
            streaks.push({
                playerIndex: i,
                playerName: player.name,
                streak: maxStreak
            });
        }
    });
    
    return streaks;
}

/**
 * Genera el título narrativo (función pura)
 */
function generateTitle(sortedPlayers, analysis) {
    const templates = getNarrativeTemplates();
    
    if (analysis.finalComeback && analysis.comebackPlayer) {
        return templates.title.comeback;
    }
    
    if (analysis.dominantPlayer && analysis.dominantPlayer.percentage > 70) {
        return templates.title.domination;
    }
    
    if (analysis.closeGame) {
        return templates.title.close;
    }
    
    if (analysis.leadershipChanges >= 3) {
        return templates.title.battle;
    }
    
    const bestStreak = analysis.streaks.sort((a, b) => b.streak - a.streak)[0];
    if (bestStreak && bestStreak.streak >= 5) {
        return templates.title.streak;
    }
    
    return templates.title.default.replace('{winner}', sortedPlayers[0].name);
}

/**
 * Genera el resumen narrativo (función pura)
 */
function generateSummary(sortedPlayers, analysis, gameData) {
    const templates = getNarrativeTemplates();
    const summary = [];
    
    // Aplicar plantillas según análisis
    if (analysis.dominantPlayer && analysis.dominantFromStart && 
        analysis.dominantPlayer.index === sortedPlayers[0].index) {
        summary.push(templates.summary.dominance
            .replace('{player}', analysis.dominantPlayer.name)
            .replace('{rounds}', analysis.dominantPlayer.roundsLed)
            .replace('{total}', gameData.gameHistory.length));
    } else if (analysis.finalComeback && analysis.comebackPlayer) {
        summary.push(templates.summary.comeback.start
            .replace('{player}', analysis.comebackPlayer.name));
        summary.push(templates.summary.comeback.turnaround
            .replace('{player}', analysis.comebackPlayer.name));
        summary.push(templates.summary.comeback.final);
    } else if (analysis.closeGame) {
        summary.push(templates.summary.close.intro);
        if (sortedPlayers[1]) {
            const diff = sortedPlayers[0].score - sortedPlayers[1].score;
            summary.push(templates.summary.close.result
                .replace('{winner}', sortedPlayers[0].name)
                .replace('{second}', sortedPlayers[1].name)
                .replace('{diff}', diff));
        }
        summary.push(templates.summary.close.final);
    } else if (analysis.leadershipChanges >= 3) {
        summary.push(templates.summary.leadership.intro
            .replace('{changes}', analysis.leadershipChanges));
        summary.push(templates.summary.leadership.final
            .replace('{winner}', sortedPlayers[0].name));
    } else {
        // Narrativa estándar
        summary.push(templates.summary.standard.start
            .replace('{winner}', sortedPlayers[0].name));
        if (sortedPlayers[1]) {
            const diff = sortedPlayers[0].score - sortedPlayers[1].score;
            summary.push(templates.summary.standard.second
                .replace('{second}', sortedPlayers[1].name)
                .replace('{diff}', diff));
        }
    }
    
    return summary;
}

/**
 * Determina el jugador destacado (función pura)
 */
function determineHighlightPlayer(sortedPlayers, analysis) {
    if (analysis.finalComeback && analysis.comebackPlayer) {
        return analysis.comebackPlayer.name;
    }
    
    if (analysis.dominantPlayer) {
        return analysis.dominantPlayer.name;
    }
    
    const bestStreak = analysis.streaks.sort((a, b) => b.streak - a.streak)[0];
    if (bestStreak && bestStreak.streak >= 4) {
        return bestStreak.playerName;
    }
    
    return sortedPlayers[0].name;
}

/**
 * Retorna narrativa vacía
 */
function getEmptyNarrative() {
    return {
        title: 'Partida sin historial',
        summary: ['Partida sin historial disponible.'],
        highlightPlayer: null,
        analysis: {},
        metadata: {}
    };
}

/**
 * Calcula puntuaciones hasta una ronda específica (función pura)
 */
function calculateScoresAtRound(gameHistory, roundNum, numPlayers) {
    const scores = new Array(numPlayers).fill(0);
    
    for (let i = 0; i < Math.min(roundNum, gameHistory.length); i++) {
        const round = gameHistory[i];
        if (round.pts && round.pts.length === numPlayers) {
            round.pts.forEach((pts, idx) => {
                scores[idx] += pts || 0;
            });
        }
    }
    
    return scores;
}

/**
 * Obtiene el ranking de un jugador (función pura)
 */
function getRank(scores, playerIndex) {
    if (playerIndex >= scores.length) return scores.length;
    const playerScore = scores[playerIndex];
    return scores.filter(s => s > playerScore).length + 1;
}









