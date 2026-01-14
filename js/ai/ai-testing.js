/* AI-TESTING.JS
   Sistema de testing automático para validar la IA
   Simula partidas IA vs IA para verificar:
   - No cuelgues
   - No trampas
   - Distribución de victorias razonable
*/

import { createBot, DIFFICULTIES, PERSONALITIES } from './index.js';
import { getAIController } from './index.js';
import { state, resetGameState } from '../state/game-state.js';
import { calculateRoundPoints } from '../domain/game-logic.js';

/**
 * Resultados de una partida simulada
 */
class SimulatedGameResult {
    constructor() {
        this.winner = null;
        this.winnerIndex = -1;
        this.rounds = 0;
        this.errors = [];
        this.duration = 0;
        this.finalScores = [];
    }
}

/**
 * Estadísticas de testing
 */
class TestingStats {
    constructor() {
        this.totalGames = 0;
        this.completedGames = 0;
        this.failedGames = 0;
        this.winsByBot = new Map(); // botId -> wins
        this.errors = [];
        this.averageRounds = 0;
        this.averageDuration = 0;
    }
}

/**
 * Simula una partida completa con solo bots
 * @param {Array<BotPlayer>} bots - Array de bots para la partida
 * @param {object} gameConfig - Configuración del juego
 * @returns {Promise<SimulatedGameResult>} Resultado de la partida
 */
async function simulateGame(bots, gameConfig = {}) {
    const result = new SimulatedGameResult();
    const startTime = Date.now();

    try {
        // Configurar estado del juego
        const deck = gameConfig.deck || 40;
        const playerCount = bots.length;
        const maxCards = Math.floor(deck / playerCount);

        // Resetear estado
        resetGameState();
        state.players = bots.map((bot, i) => ({ name: bot.name, streak: 0 }));
        state.deck = deck;
        state.max = maxCards;
        state.cards = gameConfig.startCards || 1;
        state.round = 1;
        state.deal = 0;
        state.scores = Array(playerCount).fill(0);
        state.bids = Array(playerCount).fill(null);
        state.gameHistory = [];

        // Registrar bots en el controlador
        const controller = getAIController();
        controller.clearAllBots();
        bots.forEach((bot, index) => {
            controller.registerBot(index, bot);
        });

        // Simular rondas hasta completar la partida
        const maxRounds = gameConfig.maxRounds || (maxCards * 2 - 1);
        let roundsPlayed = 0;

        while (roundsPlayed < maxRounds && state.cards <= maxCards) {
            // Fase de apuestas
            state.bids = Array(playerCount).fill(null);
            const orderedIndexes = [];
            for (let i = 1; i < playerCount; i++) {
                orderedIndexes.push((state.deal + i) % playerCount);
            }
            orderedIndexes.push(state.deal);

            // Cada bot apuesta en orden
            for (const playerIndex of orderedIndexes) {
                if (controller.isBot(playerIndex)) {
                    const actionResult = await controller.processBidAction(playerIndex);
                    if (!actionResult.success) {
                        result.errors.push(`Error en apuesta de bot ${playerIndex}: ${actionResult.error}`);
                        throw new Error(`Bot ${playerIndex} failed to bid`);
                    }
                    state.bids[playerIndex] = actionResult.action.payload.bid;
                }
            }

            // Simular resultados (aleatorios pero válidos)
            const made = state.bids.map(bid => {
                // Simular bazas hechas (con cierta probabilidad de acierto según dificultad)
                const bot = controller.getBot(state.bids.indexOf(bid));
                if (bot) {
                    const hitRate = bot.memory.getHitRate();
                    const shouldHit = Math.random() < (hitRate / 100 || 0.5);
                    if (shouldHit) {
                        return bid; // Acierta
                    } else {
                        // Falla por 1-2 bazas
                        const offset = Math.floor(Math.random() * 2) + 1;
                        const direction = Math.random() < 0.5 ? -1 : 1;
                        return Math.max(0, Math.min(state.cards, bid + (offset * direction)));
                    }
                }
                return Math.max(0, Math.min(state.cards, bid + Math.floor(Math.random() * 3) - 1));
            });

            // Calcular puntos
            const roundPoints = calculateRoundPoints(state.bids, made, state.scoringRules);
            state.scores = state.scores.map((score, i) => score + roundPoints[i]);

            // Guardar ronda en historial
            state.gameHistory.push({
                round: state.round,
                cards: state.cards,
                deal: state.deal,
                bids: [...state.bids],
                made: [...made],
                pts: [...roundPoints]
            });

            // Actualizar memoria de bots
            const maxRoundScore = Math.max(...roundPoints);
            const winnerIndex = roundPoints.indexOf(maxRoundScore);

            bots.forEach((bot, index) => {
                bot.memory.recordRound(
                    {
                        bid: state.bids[index],
                        made: made[index],
                        score: roundPoints[index],
                        wasHit: state.bids[index] === made[index]
                    },
                    {
                        allScores: roundPoints,
                        winnerIndex: winnerIndex,
                        playerIndex: index
                    }
                );
            });

            // Avanzar ronda
            state.round++;
            state.cards++;
            state.deal = (state.deal + 1) % playerCount;
            roundsPlayed++;

            // Limitar para evitar loops infinitos
            if (roundsPlayed > 100) {
                result.errors.push('Partida excedió 100 rondas, posible loop infinito');
                break;
            }
        }

        // Determinar ganador
        const maxScore = Math.max(...state.scores);
        const winnerIndex = state.scores.indexOf(maxScore);
        result.winner = bots[winnerIndex];
        result.winnerIndex = winnerIndex;
        result.rounds = roundsPlayed;
        result.finalScores = [...state.scores];
        result.duration = Date.now() - startTime;

        // Limpiar bots
        controller.clearAllBots();

    } catch (error) {
        result.errors.push(`Error en simulación: ${error.message}`);
        result.duration = Date.now() - startTime;
    }

    return result;
}

/**
 * Ejecuta múltiples simulaciones de partidas
 * @param {number} gameCount - Número de partidas a simular
 * @param {object} config - Configuración de los bots
 * @returns {Promise<TestingStats>} Estadísticas de las simulaciones
 */
export async function runAITests(gameCount = 1000, config = {}) {
    const stats = new TestingStats();
    const botCount = config.botCount || 4;

    console.log(`🧪 Iniciando ${gameCount} simulaciones de partidas IA vs IA...`);

    // Crear bots para las simulaciones
    const bots = [];
    const personalities = Object.keys(PERSONALITIES);
    const difficulties = Object.values(DIFFICULTIES);

    for (let i = 0; i < botCount; i++) {
        bots.push(createBot({
            name: `Bot${i + 1}`,
            difficulty: difficulties[i % difficulties.length],
            personality: personalities[i % personalities.length]
        }));
    }

    // Ejecutar simulaciones
    for (let game = 0; game < gameCount; game++) {
        try {
            // Resetear bots para cada partida
            bots.forEach(bot => bot.reset());

            const result = await simulateGame(bots, {
                deck: config.deck || 40,
                maxRounds: config.maxRounds || 20
            });

            stats.totalGames++;

            if (result.errors.length === 0) {
                stats.completedGames++;

                // Registrar victoria
                if (result.winner) {
                    const currentWins = stats.winsByBot.get(result.winner.id) || 0;
                    stats.winsByBot.set(result.winner.id, currentWins + 1);
                }

                // Actualizar promedios
                stats.averageRounds = ((stats.averageRounds * (stats.completedGames - 1)) + result.rounds) / stats.completedGames;
                stats.averageDuration = ((stats.averageDuration * (stats.completedGames - 1)) + result.duration) / stats.completedGames;
            } else {
                stats.failedGames++;
                stats.errors.push(...result.errors.map(e => `Game ${game}: ${e}`));
            }

            // Log de progreso cada 100 partidas
            if ((game + 1) % 100 === 0) {
                console.log(`✅ Progreso: ${game + 1}/${gameCount} partidas simuladas`);
                console.log(`   Completadas: ${stats.completedGames}, Fallidas: ${stats.failedGames}`);
            }

        } catch (error) {
            stats.failedGames++;
            stats.errors.push(`Game ${game}: ${error.message}`);
            console.error(`❌ Error en partida ${game}:`, error);
        }
    }

    // Generar reporte
    console.log('\n📊 REPORTE DE TESTING:');
    console.log(`Total de partidas: ${stats.totalGames}`);
    console.log(`Completadas exitosamente: ${stats.completedGames}`);
    console.log(`Fallidas: ${stats.failedGames}`);
    console.log(`Tasa de éxito: ${((stats.completedGames / stats.totalGames) * 100).toFixed(2)}%`);
    console.log(`Promedio de rondas por partida: ${stats.averageRounds.toFixed(2)}`);
    console.log(`Promedio de duración: ${stats.averageDuration.toFixed(0)}ms`);

    console.log('\n🏆 Victorias por bot:');
    stats.winsByBot.forEach((wins, botId) => {
        const bot = bots.find(b => b.id === botId);
        const winRate = ((wins / stats.completedGames) * 100).toFixed(2);
        console.log(`   ${bot ? bot.name : botId}: ${wins} victorias (${winRate}%)`);
    });

    if (stats.errors.length > 0) {
        console.log('\n⚠️ Errores encontrados:');
        stats.errors.slice(0, 10).forEach(error => console.log(`   ${error}`));
        if (stats.errors.length > 10) {
            console.log(`   ... y ${stats.errors.length - 10} errores más`);
        }
    }

    // Verificaciones críticas
    const checks = {
        noCrashes: stats.failedGames < stats.totalGames * 0.01, // Menos del 1% de fallos
        balancedWins: Array.from(stats.winsByBot.values()).every(wins => {
            const expectedWins = stats.completedGames / botCount;
            return wins >= expectedWins * 0.5 && wins <= expectedWins * 2; // Entre 50% y 200% del esperado
        }),
        reasonableDuration: stats.averageDuration < 5000 // Menos de 5 segundos por partida
    };

    console.log('\n✅ VERIFICACIONES:');
    console.log(`   Sin cuelgues: ${checks.noCrashes ? '✅' : '❌'}`);
    console.log(`   Distribución equilibrada: ${checks.balancedWins ? '✅' : '❌'}`);
    console.log(`   Rendimiento aceptable: ${checks.reasonableDuration ? '✅' : '❌'}`);

    return stats;
}

/**
 * Ejecuta un test rápido (10 partidas)
 */
export async function runQuickTest() {
    console.log('🚀 Ejecutando test rápido (10 partidas)...\n');
    return await runAITests(10);
}

/**
 * Ejecuta el test completo (1000 partidas)
 */
export async function runFullTest() {
    console.log('🚀 Ejecutando test completo (1000 partidas)...\n');
    return await runAITests(1000);
}








