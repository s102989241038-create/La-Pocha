/* DECISION-ENGINE.JS
   Motor de decisiones del bot: calcula qué acción tomar
   IMPORTANTE: No modifica el estado directamente, solo devuelve la acción
   
   FLUJO:
   1. Recibe estado visible
   2. Evalúa opciones legales
   3. Puntúa cada opción
   4. Aplica personalidad
   5. Aplica dificultad (errores)
   6. Emite acción
*/

import { state } from '../state/game-state.js';
import { getLegalBids, validateBid } from './legal-actions.js';

/**
 * Vista del juego visible para el bot (sin trampas)
 */
export class BotGameView {
    constructor(gameState, playerIndex) {
        // Información pública visible
        this.publicScores = gameState.scores || [];
        this.currentRound = gameState.round || 1;
        this.cards = gameState.cards || 0;
        this.bids = [...(gameState.bids || [])]; // Copia para no modificar original
        this.dealerIndex = gameState.deal || 0;
        this.playerIndex = playerIndex;
        this.players = gameState.players || [];

        // Eventos previos (historial visible)
        this.previousRounds = (gameState.gameHistory || []).slice(-5); // Últimas 5 rondas

        // Información conocida (no cartas ocultas, solo lo que todos ven)
        this.knownCards = this.cards; // Cartas en juego (público)

        // Calcular información derivada
        this.otherBids = this.bids.filter((bid, idx) => idx !== playerIndex && bid !== null);
        this.sumOfOthers = this.otherBids.reduce((a, b) => a + b, 0);
        this.playersWithoutBid = this.bids.filter((bid, idx) => idx !== playerIndex && bid === null).length;
        this.isDealer = playerIndex === this.dealerIndex;
    }
}

/**
 * Motor de decisiones del bot
 */
export class BotDecisionEngine {
    constructor(bot, gameState) {
        this.bot = bot;
        this.gameState = gameState;
    }

    /**
     * Calcula la apuesta del bot siguiendo el flujo completo
     * @param {object} context - Contexto del juego actual
     * @returns {number} Apuesta calculada (0 a cards)
     */
    calculateBid(context) {
        // 1. Crear vista del juego (solo información visible)
        const gameView = new BotGameView(this.gameState, context.playerIndex);

        // 2. Evaluar opciones legales
        const legalOptions = getLegalBids(gameView, context.playerIndex);

        if (legalOptions.length === 0) {
            // Fallback: devolver 0 si no hay opciones
            return 0;
        }

        // 3. Puntuar cada opción
        const scoredOptions = legalOptions.map(option => ({
            bid: option,
            score: this.scoreBidOption(option, gameView)
        }));

        // 4. Ordenar por puntuación (mejor primero)
        scoredOptions.sort((a, b) => b.score - a.score);

        // 5. Seleccionar opción óptima
        let optimalBid = scoredOptions[0].bid;

        // 6. Aplicar personalidad (modifica la elección según estilo)
        optimalBid = this.applyPersonality(optimalBid, scoredOptions, gameView);

        // 7. Aplicar dificultad (puede introducir errores)
        optimalBid = this.applyDifficulty(optimalBid, scoredOptions, gameView);

        // 8. Asegurar que esté en rango válido y sea legal
        optimalBid = Math.max(0, Math.min(gameView.cards, Math.round(optimalBid)));

        // Validar que la decisión final sea legal
        const validation = validateBid(gameView, context.playerIndex, optimalBid);
        if (!validation.valid) {
            // Si no es válida, elegir la mejor opción legal más cercana
            const closestLegal = scoredOptions.find(opt =>
                getLegalBids(gameView, context.playerIndex).includes(opt.bid)
            );
            if (closestLegal) {
                optimalBid = closestLegal.bid;
            }
        }

        return optimalBid;
    }

    /**
     * Puntúa una opción de apuesta
     * Mayor puntuación = mejor opción
     */
    scoreBidOption(bid, gameView) {
        let score = 0;
        const memory = this.bot.memory;
        const hitRate = memory.getHitRate();

        // Factor 1: Probabilidad de acierto basada en estadísticas
        const averagePerPlayer = gameView.cards / gameView.players.length;
        const distanceFromAverage = Math.abs(bid - averagePerPlayer);
        score += 100 - (distanceFromAverage * 10); // Menor distancia = mayor puntuación

        // Factor 2: Considerar apuestas de otros (si están disponibles)
        if (gameView.sumOfOthers > 0 && gameView.playersWithoutBid === 0) {
            const remaining = gameView.cards - gameView.sumOfOthers;
            const distanceFromRemaining = Math.abs(bid - remaining);
            score += 50 - (distanceFromRemaining * 5);
        }

        // Factor 3: Historial personal del bot
        if (memory.stats.averageBid > 0) {
            const distanceFromPersonalAverage = Math.abs(bid - memory.stats.averageBid);
            score += 30 - (distanceFromPersonalAverage * 3);
        }

        // Factor 4: Hit rate (si tiene buen historial, favorecer valores similares)
        if (hitRate > 50) {
            const recentBids = memory.recentRounds
                .filter(r => r.wasHit)
                .map(r => r.bid)
                .filter(b => b !== null);
            if (recentBids.length > 0) {
                const avgSuccessfulBid = recentBids.reduce((a, b) => a + b, 0) / recentBids.length;
                const distanceFromSuccessful = Math.abs(bid - avgSuccessfulBid);
                score += 20 - (distanceFromSuccessful * 2);
            }
        }

        // Factor 5: Evitar valores extremos (0 o máximo) a menos que sea estratégico
        if (bid === 0 || bid === gameView.cards) {
            score -= 10; // Penalizar ligeramente
        }

        return score;
    }

    /**
     * Aplica la personalidad a la decisión
     * Modifica la elección según el estilo de juego
     */
    applyPersonality(optimalBid, scoredOptions, gameView) {
        const memoryContext = this.bot.memory.getContext();
        const personalityContext = {
            cards: gameView.cards,
            recentLosses: memoryContext.recentLosses,
            recentWins: memoryContext.recentWins
        };

        // Aplicar personalidad (modifica el valor base)
        let modifiedBid = this.bot.personality.applyPersonality(optimalBid, personalityContext);

        // Asegurar que esté en rango válido
        modifiedBid = Math.max(0, Math.min(gameView.cards, Math.round(modifiedBid)));

        // Si la personalidad cambió mucho, buscar la opción más cercana en las legales
        const closestOption = scoredOptions.reduce((closest, option) => {
            const currentDist = Math.abs(option.bid - modifiedBid);
            const closestDist = Math.abs(closest.bid - modifiedBid);
            return currentDist < closestDist ? option : closest;
        });

        return closestOption.bid;
    }

    /**
     * Aplica la dificultad (puede introducir errores)
     * Dificultad controla PRECISIÓN, no estilo
     */
    applyDifficulty(optimalBid, scoredOptions, gameView) {
        const difficulty = this.bot.difficulty;

        // Si difficulty es una instancia de Difficulty, usar su método
        if (difficulty && typeof difficulty.applyError === 'function') {
            return difficulty.applyError(
                () => optimalBid, // Decisión óptima
                () => this.chooseSuboptimalMove(optimalBid, scoredOptions, gameView) // Decisión subóptima
            );
        }

        // Fallback para dificultad como string (compatibilidad)
        const errorProbability = this.getErrorProbability(difficulty);
        if (Math.random() < errorProbability) {
            return this.chooseSuboptimalMove(optimalBid, scoredOptions, gameView);
        }
        return optimalBid;
    }

    /**
     * Obtiene la probabilidad de error según dificultad (fallback)
     */
    getErrorProbability(difficulty) {
        if (typeof difficulty === 'string') {
            switch (difficulty) {
                case 'easy': return 0.35;
                case 'normal': return 0.15;
                case 'hard': return 0.05;
                case 'expert': return 0.01;
                default: return 0.15;
            }
        }
        // Si es instancia de Difficulty, usar su propiedad
        return difficulty.errorProbability || 0.15;
    }

    /**
     * Elige un movimiento subóptimo (simula error)
     * No es completamente aleatorio, tiene cierta lógica
     */
    chooseSuboptimalMove(optimalBid, scoredOptions, gameView) {
        // Ordenar opciones por puntuación (peores primero para errores)
        const sortedOptions = [...scoredOptions].sort((a, b) => a.score - b.score);

        // Elegir entre las peores opciones (pero no la peor absoluta, eso sería muy obvio)
        const worstOptions = sortedOptions.slice(0, Math.max(1, Math.floor(sortedOptions.length * 0.3)));

        if (worstOptions.length === 0) {
            // Fallback: elegir una opción cercana pero no óptima
            const offset = Math.floor(Math.random() * 3) - 1; // -1, 0, o +1
            return Math.max(0, Math.min(gameView.cards, optimalBid + offset));
        }

        // Elegir aleatoriamente entre las peores opciones
        const randomWorst = worstOptions[Math.floor(Math.random() * worstOptions.length)];
        return randomWorst.bid;
    }
}

/**
 * Crea un motor de decisiones para un bot
 */
export function createDecisionEngine(bot, gameState) {
    return new BotDecisionEngine(bot, gameState);
}








