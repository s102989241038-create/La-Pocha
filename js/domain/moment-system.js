/* MOMENT-SYSTEM.JS
   Sistema de Momentos - Detecta y celebra momentos clave del juego
   Crea memoria emocional con animaciones, sonidos y cambios de atmósfera
*/

import { state } from '../state/game-state.js';
import { playConfetti, vibrateAction } from '../utils.js';
import { playSound } from '../infrastructure/audio.js';

// Tipos de momentos
export const MOMENT_TYPES = {
    GAME_START: 'game_start',
    ROUND_CRITICAL: 'round_critical',
    LEADER_CHANGE: 'leader_change',
    DRAMATIC_FINAL: 'dramatic_final',
    PERFECT_ROUND: 'perfect_round',
    COMEBACK: 'comeback',
    STREAK_BREAK: 'streak_break',
    CLOSE_CALL: 'close_call'
};

// Historial de momentos de la partida actual
let momentsHistory = [];

/**
 * Detecta y registra momentos clave durante el juego
 */
export function detectMoments(context = {}) {
    const moments = [];

    // 1. INICIO DE PARTIDA
    if (context.type === 'game_start') {
        moments.push({
            type: MOMENT_TYPES.GAME_START,
            timestamp: Date.now(),
            data: {
                players: state.players.map(p => p.name),
                deck: state.deck,
                gameMode: state.gameMode
            }
        });
    }

    // 2. RONDA CRÍTICA (últimas rondas o cuando hay mucha diferencia)
    if (context.type === 'round_end' && state.gameHistory.length > 0) {
        const currentRound = state.gameHistory[state.gameHistory.length - 1];
        const totalRounds = state.max * 2 - 1; // Normal: sube y baja
        const roundProgress = state.gameHistory.length / totalRounds;

        // Ronda crítica: últimas 3 rondas o cuando hay mucha tensión
        if (roundProgress > 0.8 || state.gameHistory.length >= totalRounds - 2) {
            const scoreDiff = Math.max(...state.scores) - Math.min(...state.scores);
            const maxScore = Math.max(...state.scores);

            if (scoreDiff > maxScore * 0.3) { // Diferencia significativa
                moments.push({
                    type: MOMENT_TYPES.ROUND_CRITICAL,
                    timestamp: Date.now(),
                    data: {
                        round: state.gameHistory.length,
                        scoreDiff,
                        leader: state.players[state.scores.indexOf(Math.max(...state.scores))].name
                    }
                });
            }
        }
    }

    // 3. CAMBIO DE LÍDER
    if (context.type === 'round_end' && state.gameHistory.length > 1) {
        const previousRound = state.gameHistory[state.gameHistory.length - 2];
        const currentRound = state.gameHistory[state.gameHistory.length - 1];

        // Calcular líder anterior
        const prevScores = [...state.scores];
        const prevRoundPts = calculateRoundPoints(previousRound.bids, previousRound.made, previousRound.scoringRules || state.scoringRules);
        prevScores.forEach((score, i) => prevScores[i] -= prevRoundPts[i]);
        const prevLeaderIndex = prevScores.indexOf(Math.max(...prevScores));

        // Calcular líder actual
        const currentLeaderIndex = state.scores.indexOf(Math.max(...state.scores));

        if (prevLeaderIndex !== currentLeaderIndex && prevLeaderIndex !== -1) {
            moments.push({
                type: MOMENT_TYPES.LEADER_CHANGE,
                timestamp: Date.now(),
                data: {
                    round: state.gameHistory.length,
                    previousLeader: state.players[prevLeaderIndex].name,
                    newLeader: state.players[currentLeaderIndex].name,
                    previousScore: prevScores[prevLeaderIndex],
                    newScore: state.scores[currentLeaderIndex]
                }
            });
        }
    }

    // 4. RONDA PERFECTA (todos acertaron)
    if (context.type === 'round_end' && state.gameHistory.length > 0) {
        const lastRound = state.gameHistory[state.gameHistory.length - 1];
        const allHit = lastRound.bids.every((bid, i) => bid === lastRound.made[i]);

        if (allHit && lastRound.bids.length > 0) {
            moments.push({
                type: MOMENT_TYPES.PERFECT_ROUND,
                timestamp: Date.now(),
                data: {
                    round: state.gameHistory.length,
                    players: state.players.map((p, i) => ({
                        name: p.name,
                        bid: lastRound.bids[i]
                    }))
                }
            });
        }
    }

    // 5. REMONTADA (comeback)
    if (context.type === 'round_end' && state.gameHistory.length >= 3) {
        // Buscar si alguien estaba muy atrás y ahora está cerca del líder
        const currentLeaderScore = Math.max(...state.scores);
        const currentLeaderIndex = state.scores.indexOf(currentLeaderScore);

        // Revisar últimas 3 rondas para detectar remontada
        const recentRounds = state.gameHistory.slice(-3);
        recentRounds.forEach((round, roundIdx) => {
            state.players.forEach((player, playerIdx) => {
                // Calcular score antes de esta ronda
                let scoreBefore = state.scores[playerIdx];
                const roundPts = calculateRoundPoints(round.bids, round.made, round.scoringRules || state.scoringRules);
                scoreBefore -= roundPts[playerIdx];

                // Si estaba muy atrás (más del 30% del líder) y ahora está cerca (menos del 15%)
                const leaderBefore = Math.max(...state.players.map((_, i) => {
                    let s = state.scores[i];
                    if (i < state.gameHistory.length) {
                        const pts = calculateRoundPoints(
                            state.gameHistory[state.gameHistory.length - 1 - roundIdx].bids,
                            state.gameHistory[state.gameHistory.length - 1 - roundIdx].made,
                            state.gameHistory[state.gameHistory.length - 1 - roundIdx].scoringRules || state.scoringRules
                        );
                        s -= pts[i];
                    }
                    return s;
                }));

                const wasBehind = scoreBefore < leaderBefore * 0.7;
                const isCloseNow = state.scores[playerIdx] > currentLeaderScore * 0.85;

                if (wasBehind && isCloseNow && playerIdx !== currentLeaderIndex) {
                    moments.push({
                        type: MOMENT_TYPES.COMEBACK,
                        timestamp: Date.now(),
                        data: {
                            round: state.gameHistory.length,
                            player: player.name,
                            previousScore: scoreBefore,
                            currentScore: state.scores[playerIdx],
                            leaderScore: currentLeaderScore
                        }
                    });
                }
            });
        });
    }

    // 6. FINAL DRAMÁTICO
    if (context.type === 'game_end') {
        const sortedScores = [...state.scores].sort((a, b) => b - a);
        const scoreDiff = sortedScores[0] - sortedScores[1];
        const maxScore = sortedScores[0];
        const isClose = scoreDiff < maxScore * 0.1; // Diferencia menor al 10%

        if (isClose) {
            moments.push({
                type: MOMENT_TYPES.DRAMATIC_FINAL,
                timestamp: Date.now(),
                data: {
                    winner: state.players[state.scores.indexOf(sortedScores[0])].name,
                    second: state.players[state.scores.indexOf(sortedScores[1])].name,
                    scoreDiff,
                    finalScores: state.scores
                }
            });
        }
    }

    // Registrar y celebrar momentos
    moments.forEach(moment => {
        momentsHistory.push(moment);
        celebrateMoment(moment);
    });

    return moments;
}

/**
 * Celebra un momento con animaciones, sonidos y efectos visuales
 */
function celebrateMoment(moment) {
    const { type, data } = moment;

    switch (type) {
        case MOMENT_TYPES.GAME_START:
            playSound('game_start');
            showMomentNotification('🎮', '¡Partida iniciada!', 'Que comience el juego');
            vibrateAction([100, 50, 100]);
            break;

        case MOMENT_TYPES.ROUND_CRITICAL:
            playSound('critical');
            showMomentNotification('⚡', 'Ronda Crítica', `La tensión aumenta. ${data.leader} lidera con ${Math.round(data.scoreDiff)} puntos de ventaja`);
            // Cambio sutil de atmósfera (aumentar intensidad)
            adjustAtmosphere('intense');
            vibrateAction([200]);
            break;

        case MOMENT_TYPES.LEADER_CHANGE:
            playSound('leader_change');
            showMomentNotification('👑', '¡Cambio de Líder!', `${data.newLeader} toma el liderazgo`);
            playConfetti({ particleCount: 30, spread: 60 });
            vibrateAction([150, 50, 150]);
            break;

        case MOMENT_TYPES.PERFECT_ROUND:
            playSound('perfect');
            showMomentNotification('✨', 'Ronda Perfecta', '¡Todos acertaron sus apuestas!');
            playConfetti({ particleCount: 50, spread: 70 });
            vibrateAction([100, 50, 100, 50, 100]);
            break;

        case MOMENT_TYPES.COMEBACK:
            playSound('comeback');
            showMomentNotification('🔥', '¡Remontada!', `${data.player} está remontando desde atrás`);
            playConfetti({ particleCount: 40, spread: 65 });
            vibrateAction([200, 100, 200]);
            break;

        case MOMENT_TYPES.DRAMATIC_FINAL:
            playSound('dramatic_final');
            showMomentNotification('🎯', 'Final Dramático', `¡Solo ${data.scoreDiff} puntos de diferencia!`);
            playConfetti({ particleCount: 100, spread: 80 });
            vibrateAction([300, 100, 300, 100, 300]);
            break;
    }
}

/**
 * Muestra una notificación de momento
 */
function showMomentNotification(icon, title, message) {
    const notification = document.createElement('div');
    notification.className = 'moment-notification';
    notification.innerHTML = `
        <div class="moment-icon">${icon}</div>
        <div class="moment-content">
            <div class="moment-title">${title}</div>
            <div class="moment-message">${message}</div>
        </div>
    `;

    document.body.appendChild(notification);

    // Animación de entrada
    setTimeout(() => notification.classList.add('show'), 10);

    // Remover después de 4 segundos
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 300);
    }, 4000);
}

/**
 * Ajusta la atmósfera según la intensidad
 */
function adjustAtmosphere(intensity) {
    const body = document.body;
    body.classList.remove('atmosphere-intense', 'atmosphere-calm');

    if (intensity === 'intense') {
        body.classList.add('atmosphere-intense');
        // Cambiar temporalmente el color de fondo para crear tensión
        setTimeout(() => body.classList.remove('atmosphere-intense'), 3000);
    }
}

/**
 * Obtiene el historial de momentos
 */
export function getMomentsHistory() {
    return [...momentsHistory];
}

/**
 * Limpia el historial de momentos (nueva partida)
 */
export function clearMomentsHistory() {
    momentsHistory = [];
}

/**
 * Calcula puntos de una ronda (helper)
 */
function calculateRoundPoints(bids, made, rules) {
    if (!bids || !made || bids.length !== made.length) return [];

    return bids.map((bid, i) => {
        const tricks = made[i];
        if (bid === null || tricks === null || isNaN(bid) || isNaN(tricks)) return 0;

        const diff = Math.abs(bid - tricks);
        if (diff === 0) {
            return rules.hitBase + (rules.hitPerTrick * bid);
        } else {
            return rules.missPerTrick * diff;
        }
    });
}







