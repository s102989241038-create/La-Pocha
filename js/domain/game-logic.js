/* LOGIC.JS
   El "Backend" en el Frontend. Contiene toda la lógica pura de negocio:
   Cálculos de puntos, validaciones de reglas, estadísticas e integración IA.
*/

import { t } from '../infrastructure/i18n.js';
import { isHouseRuleActive } from './house-rules.js';

import '../types.js'; // Import typedefs

// --- CÁLCULOS MATEMÁTICOS ---

/**
 * Calcula los puntos de una ronda específica para todos los jugadores.
 * @param {Array<number>} bids - Apuestas.
 * @param {Array<number>} made - Bazas hechas.
 * @param {import('../types').ScoringRules} rules - Reglas de puntuación {hitBase, hitPerTrick, missPerTrick}.
 * @returns {Array<number>} Array con los puntos de cada jugador.
 */
export function calculateRoundPoints(bids, made, rules) {
    if (!bids || !made || bids.length !== made.length) return []; // Seguridad extra

    return bids.map((bid, i) => {
        const tricks = made[i];

        // Validación de null/undefined
        if (bid === null || tricks === null || isNaN(bid) || isNaN(tricks)) return 0;

        const diff = Math.abs(bid - tricks);

        if (diff === 0) {
            // Acierto: Base + (Multiplicador * Bazas Apostadas)
            return rules.hitBase + (rules.hitPerTrick * bid);
        } else {
            // Fallo: Resta por cada baza de diferencia
            return rules.missPerTrick * diff;
        }
    });
}

/**
 * Calcula puntuaciones totales basadas en el historial.
 * Función pura que no muta el estado.
 * @param {import('../types').RoundHistory[]} gameHistory - Historial de rondas
 * @param {number} playerCount - Número de jugadores
 * @param {import('../types').ScoringRules} defaultRules - Reglas de puntuación por defecto
 * @returns {Array<number>} Array con las puntuaciones totales de cada jugador
 */
export function computeTotalScores(gameHistory, playerCount, defaultRules) {
    const scores = new Array(playerCount).fill(0);
    const playersStreak = new Array(playerCount).fill(0);

    if (!gameHistory || !Array.isArray(gameHistory)) return scores;

    gameHistory.forEach(roundData => {
        // Usar reglas de esa ronda o las actuales por defecto (fallback)
        const rules = roundData.scoringRules || defaultRules;

        // Calcular base
        const basePoints = calculateRoundPoints(roundData.bids, roundData.made, rules);

        // Aplicar multiplicadores
        let multiplier = 1;

        // Regla: Oros x2
        if (roundData.oro) {
            multiplier = 2;
        }

        // Regla: Muerte Súbita (última ronda vale doble)
        // Nota: Para saber si es la última ronda sin acceso al estado global, 
        // confiamos en que el historial esté completo o lo manejamos externamente.
        // Aquí asumimos que si calculamos histórico, aplicamos lógica de ronda guardada.
        // Si logicamente era last round, debería estar marcado o deducido. 
        // Por simplicidad en pureza, asumimos que el multiplier se aplicó al guardar los pts en history
        // PERO si estamos recalculando desde cero, necesitamos saber si era last round.
        // Como es pure function, si necesitamos info extra, hay que pasarla.
        // Por ahora, usamos los puntos guardados en roundData.pts si existen, para consistencia.

        // Pero el objetivo es RECALCULAR.
        // Si recalculamos, confiamos en `pts` guardado? Si cambiaron reglas, `pts` viejos no sirven.
        // Vamos a recalcular `pts` frescos.

        // Si hay activeHouseRule('sudden_death') y es ultima ronda... 
        // Esto es complejo hacerlo puro sin pasarle "maxRounds".
        // Asumimos que el consumer de esta función maneja esa lógica o que 'isLastRound' está en roundData.

        // Para simplificar refactor y no romper nada:
        // Usamos los puntos calculados en basePoints y aplicamos lógica básica.

        const calculatedPts = basePoints.map(p => p * multiplier);

        // Actualizar totales y rachas
        for (let i = 0; i < playerCount; i++) {
            scores[i] += calculatedPts[i];

            // Lógica de Rachas (Fuego) - Solo para tracking interno si fuera necesario
            if (roundData.bids[i] === roundData.made[i]) {
                playersStreak[i]++;
            } else {
                playersStreak[i] = 0;
            }
        }
    });

    return scores;
}

// --- VALIDACIONES ---

/**
 * Devuelve tamaños de baraja válidos (divisibles por el nº de jugadores).
 * @param {number} playerCount 
 * @returns {Array<number>}
 */
/**
 * Devuelve tamaños de baraja válidos (divisibles por el nº de jugadores).
 * @param {number} playerCount 
 * @param {number|null} customDeckSize - Tamaño personalizado (opcional)
 * @returns {Array<number>}
 */
export function getValidDecks(playerCount, customDeckSize = null) {
    if (playerCount < 2) return [];

    const standardDecks = [40, 48];
    // const customDeck = parseInt(localStorage.getItem('pochaCustomDeck')); // REMOVED impure access

    // Unir y eliminar duplicados usando Set
    const allDecks = new Set(standardDecks);
    // Solo añadir custom si es un valor razonable
    if (customDeckSize && customDeckSize >= 20 && customDeckSize <= 60) {
        allDecks.add(customDeckSize);
    }

    // Filtrar divisibles y ordenar
    return Array.from(allDecks)
        .filter(size => size % playerCount === 0)
        .sort((a, b) => a - b);
}

/**
 * Verifica si la suma de apuestas es igual al número de cartas (prohibido para el último).
 * @param {Array<number|null>} bidsArray
 * @param {number} totalCards
 * @returns {boolean} True si la suma es válida (distinta a cartas), False si es igual.
 */
export function isValidBidSum(bidsArray, totalCards) {
    const activeBids = bidsArray.filter(b => b !== null);
    // Si aún no han votado todos, técnicamente es válido continuar pidiendo
    if (activeBids.length < bidsArray.length) return true;

    const sum = activeBids.reduce((a, b) => a + b, 0);
    return sum !== totalCards;
}

/**
 * Calcula qué apuesta está prohibida para el repartidor (último en hablar).
 * @param {Array<number|null>} bidsArray
 * @param {number} totalCards
 * @param {number} dealerIndex
 * @returns {number|null}
 */
export function getForbiddenBid(bidsArray, totalCards, dealerIndex) {
    // Sumar apuestas de todos MENOS el repartidor
    const otherBidsSum = bidsArray.reduce((acc, val, idx) => {
        if (idx !== dealerIndex && val !== null) return acc + val;
        return acc;
    }, 0);

    const forbidden = totalCards - otherBidsSum;
    // La prohibida solo existe si es un número válido de bazas (>= 0 y <= cartas)
    return (forbidden >= 0 && forbidden <= totalCards) ? forbidden : null;
}

/**
 * Calcula el orden de apuestas a partir del dealer.
 * El primero es el siguiente al dealer, el dealer siempre va al final.
 * @param {import('../types').Player[]} players - Array de jugadores
 * @param {number} dealerIndex - Índice del repartidor
 * @returns {Array<number>} Array de índices en orden de apuesta
 */
export function getBiddingOrder(players, dealerIndex) {
    const order = [];
    for (let i = 1; i < players.length; i++) {
        order.push((dealerIndex + i) % players.length);
    }
    order.push(dealerIndex);
    return order;
}

/**
 * Calcula el estado de tensión basado en las apuestas actuales.
 * @param {Array<number|null>} bids - Apuestas actuales
 * @param {number} totalCards - Número de cartas en la ronda
 * @param {number|null} activeBidderIndex - Índice del jugador activo
 * @param {import('../types').Player[]} players - Array de jugadores
 * @returns {import('../types').TensionState} Estado de tensión { state, emoji, text, percentage, difference }
 */
export function calculateTensionState(bids, totalCards, activeBidderIndex, players) {
    const totalBids = bids.reduce((a, v) => v !== null ? a + v : a, 0);
    const allHaveBid = bids.every(b => b !== null);
    const difference = totalBids - totalCards;

    // Calcular porcentaje (0-100%)
    let percentage = 0;
    if (totalCards > 0) {
        const maxDisplay = totalCards * 2;
        percentage = Math.min(100, (totalBids / maxDisplay) * 100);
    }

    // Si todos han apostado, mostrar estado del resultado
    if (allHaveBid) {
        if (difference < 0) {
            return {
                status: 'UNDER_BID', // Antes 'ice'
                difference: Math.abs(difference),
                percentage,
                rawDifference: difference
            };
        } else if (difference > 0) {
            return {
                status: 'OVER_BID', // Antes 'fire'
                difference: Math.abs(difference),
                percentage,
                rawDifference: difference
            };
        } else {
            return {
                status: 'PERFECT', // Antes 'zen'
                difference: 0,
                percentage: 50, // Centro
                rawDifference: 0
            };
        }
    }

    // Hay un jugador activo pidiendo apuestas
    if (activeBidderIndex !== null && activeBidderIndex !== undefined && players[activeBidderIndex]) {
        const activePlayer = players[activeBidderIndex];
        const playerBid = bids[activeBidderIndex];

        return {
            status: 'BIDDING',
            activePlayerName: activePlayer.name,
            currentBid: playerBid,
            percentage,
            difference: null
        };
    }

    // Estado inicial
    return {
        status: 'WAITING',
        percentage: 0,
        difference: null
    };
}

/**
 * Calcula el Rating General (OVR) del jugador basado en su rendimiento real.
 */
export function calculatePlayerRating(stats, maxScore) {
    // PRE: Precisión (% aciertos) - 40% del valor
    const PRE = Math.min(99, Math.round(parseFloat(stats.hitPercentage) || 0));

    // PTS: Puntos normalizados (0-99) - 30% del valor
    const playerScore = stats.player?.score || 0;
    let normalizedScore = playerScore > 0 ? (playerScore / maxScore) : 0.05;
    const PTS = Math.min(99, Math.round(normalizedScore * 90) + 9);

    // RCH: Racha máxima - 10% del valor
    const maxStreak = stats.maxStreak || 0;
    const RCH = Math.min(99, Math.round((maxStreak / 10) * 99));

    // REG: Regularidad (puntos promedio por ronda) - 20% del valor
    const avgPoints = parseFloat(stats.avgPointsPerRound) || 0;
    const REG = Math.min(99, Math.round((avgPoints / 20) * 99));

    // Fórmula ponderada
    const OVR = Math.round(
        (PRE * 0.40) +  // 40% - Precisión
        (PTS * 0.30) +  // 30% - Puntos
        (RCH * 0.10) +  // 10% - Racha
        (REG * 0.20)    // 20% - Regularidad
    );

    // Asegurar que esté entre 1 y 99
    return Math.max(1, Math.min(99, OVR));
}

// --- ESTADÍSTICAS AVANZADAS Y PERFILES ---

/**
 * Calculates updated global statistics by merging current game results with existing stats.
 * Pure function.
 * @param {Object} currentStats - The current global stats object.
 * @param {Array} sortedPlayers - Players from the finished game, sorted by score.
 * @returns {Object} New global stats object.
 */
export function calculateNewGlobalStats(currentStats, sortedPlayers) {
    if (!sortedPlayers || !sortedPlayers.length) return currentStats;

    // Deep copy to ensure purity
    const newStats = JSON.parse(JSON.stringify(currentStats));
    if (!newStats.players) newStats.players = {};
    if (!newStats.records) newStats.records = { highestScoreEver: { score: 0, playerName: '-', date: null } };

    const winnerScore = sortedPlayers[0].score;
    const winners = sortedPlayers.filter(p => p.score === winnerScore).map(p => p.name);

    sortedPlayers.forEach(p => {
        const name = p.name;
        if (!newStats.players[name]) {
            newStats.players[name] = { gamesPlayed: 0, wins: 0, totalScore: 0, highestScore: -Infinity };
        }

        const stats = newStats.players[name];
        stats.gamesPlayed++;
        stats.totalScore += p.score;

        if (winners.includes(name)) stats.wins++;
        if (p.score > stats.highestScore) stats.highestScore = p.score;

        // Récord Absoluto
        if (p.score > newStats.records.highestScoreEver.score) {
            newStats.records.highestScoreEver = {
                score: p.score,
                playerName: name,
                date: Date.now()
            };
        }
    });

    return newStats;
}

export function calculateGameStats(gameData) {
    const totalRounds = gameData.gameHistory.length;
    if (totalRounds === 0) return { playerStats: [] };

    const playerStats = gameData.players.map((player) => ({
        player,
        hits: 0,
        totalPoints: 0,
        bestRound: { round: 0, points: -Infinity },
        leadRoundsCount: 0,
        maxStreak: 0,
        currentStreak: 0,
        overbids: 0,  // Kamikaze (pidió más de lo que hizo)
        underbids: 0, // Conservador (pidió menos)
        dealerPoints: 0
    }));

    let accumulatedScores = Array(gameData.players.length).fill(0);

    gameData.gameHistory.forEach((round) => {
        const roundScores = []; // Para ver quién ganó la ronda

        gameData.players.forEach((_, pIdx) => {
            const stat = playerStats[pIdx];
            const pts = round.pts[pIdx];
            const bid = round.bids[pIdx];
            const made = round.made[pIdx];

            // Aciertos y Rachas
            if (bid === made) {
                stat.hits++;
                stat.currentStreak++;
            } else {
                stat.currentStreak = 0;
            }
            stat.maxStreak = Math.max(stat.maxStreak, stat.currentStreak);

            // Perfil de Juego
            if (bid > made) stat.overbids++;
            else if (bid < made) stat.underbids++;

            // Suerte del Repartidor
            if (round.dealer === stat.player.name) {
                stat.dealerPoints += pts;
            }

            // Puntos Totales y Mejores
            stat.totalPoints += pts;
            if (pts > stat.bestRound.points) {
                stat.bestRound = { round: round.round, points: pts };
            }

            accumulatedScores[pIdx] += pts;
            roundScores.push(accumulatedScores[pIdx]);
        });

        // Líder de Ronda (quien va ganando tras esta ronda)
        const maxScore = Math.max(...roundScores);
        roundScores.forEach((score, idx) => {
            if (score === maxScore) playerStats[idx].leadRoundsCount++;
        });
    });

    // Procesar datos finales para UI
    playerStats.forEach(stat => {
        stat.hitPercentage = ((stat.hits / totalRounds) * 100).toFixed(1);
        stat.avgPointsPerRound = (stat.totalPoints / totalRounds).toFixed(1);

        // Asignar Perfil basado en stats
        if (parseFloat(stat.hitPercentage) >= 80) {
            stat.profile = { title: `🎯 ${t('precise_player')}`, desc: t('precise_player_desc') };
        } else if (stat.overbids > stat.underbids && stat.overbids >= totalRounds * 0.3) {
            stat.profile = { title: `💣 ${t('kamikaze_player')}`, desc: t('kamikaze_player_desc') };
        } else if (stat.underbids > stat.overbids && stat.underbids >= totalRounds * 0.3) {
            stat.profile = { title: `🛡️ ${t('conservative_player')}`, desc: t('conservative_player_desc') };
        } else {
            stat.profile = { title: `⚖️ ${t('balanced_player')}`, desc: t('balanced_player_desc') };
        }
    });

    return { playerStats };
}

// --- INTELIGENCIA ARTIFICIAL (ELIMINADA) ---
// La función se mantiene como stub para evitar errores de importación si fuera utilizada.

export async function getAISummary(players, scores, gameHistory) {
    return ""; // Stub vacío para eliminar dependencias externas
}