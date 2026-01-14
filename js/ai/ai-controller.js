/* AI-CONTROLLER.JS
   Controlador centralizado que maneja acciones de humanos y bots
   PRINCIPIO SAGRADO: La IA no toca el estado directamente, emite acciones
*/

import { state } from '../state/game-state.js';
import { BotDecisionEngine } from './decision-engine.js';
import { Difficulty } from './difficulty.js';

/**
 * Controlador de IA
 * Centraliza el procesamiento de acciones del juego
 */
export class AIController {
    constructor() {
        this.botPlayers = new Map(); // playerIndex -> BotPlayer
        this.isProcessing = false;
    }

    /**
     * Registra un bot en un índice de jugador
     */
    registerBot(playerIndex, bot) {
        bot.playerIndex = playerIndex;
        this.botPlayers.set(playerIndex, bot);
    }

    /**
     * Desregistra un bot
     */
    unregisterBot(playerIndex) {
        this.botPlayers.delete(playerIndex);
    }

    /**
     * Verifica si un jugador es un bot
     */
    isBot(playerIndex) {
        return this.botPlayers.has(playerIndex);
    }

    /**
     * Obtiene el bot de un jugador
     */
    getBot(playerIndex) {
        return this.botPlayers.get(playerIndex);
    }

    /**
     * Procesa una acción de apuesta
     * @param {number} playerIndex - Índice del jugador
     * @param {number} bid - Apuesta (opcional, se calcula si es bot)
     * @returns {Promise<object>} Resultado de la acción
     */
    async processBidAction(playerIndex, bid = null) {
        if (this.isProcessing) {
            console.warn('AI Controller is already processing');
            return { success: false, error: 'Already processing' };
        }

        this.isProcessing = true;

        try {
            // Si es bot, calcular la apuesta
            if (this.isBot(playerIndex)) {
                const bot = this.getBot(playerIndex);
                const decisionEngine = new BotDecisionEngine(bot, state);

                const context = {
                    cards: state.cards,
                    bids: state.bids,
                    dealerIndex: state.deal,
                    playerIndex: playerIndex,
                    players: state.players,
                    round: state.round
                };

                // Calcular decisión
                bid = decisionEngine.calculateBid(context);

                // Generar evento de decisión del bot (para replay y narrativa)
                await this.generateBotDecisionEvent(bot, playerIndex, bid, context);

                // Simular tiempo de "pensamiento" del bot (ritmo humano)
                await this.simulateBotThinking(bot.difficulty);
            }

            // Validar que la apuesta sea válida
            if (bid === null || bid === undefined || bid < 0 || bid > state.cards) {
                return { success: false, error: 'Invalid bid' };
            }

            // Emitir la acción como GameAction (no modificar estado aquí, eso lo hace el motor)
            const { GameAction, ACTION_TYPES } = await import('./game-actions.js');
            const action = GameAction.createBidAction(playerIndex, bid);

            // Validar acción
            const validation = action.validate();
            if (!validation.valid) {
                return { success: false, error: validation.error };
            }

            return {
                success: true,
                action: action,
                isBot: this.isBot(playerIndex)
            };
        } catch (error) {
            console.error('Error processing bid action:', error);
            return { success: false, error: error.message };
        } finally {
            this.isProcessing = false;
        }
    }

    /**
     * Simula el tiempo de "pensamiento" del bot
     * Ritmo humano con delays intencionados
     */
    async simulateBotThinking(difficulty) {
        let delay;

        if (difficulty instanceof Difficulty) {
            delay = difficulty.getRandomThinkingDelay();
        } else if (typeof difficulty === 'string') {
            // Fallback para dificultad como string
            const delayRanges = {
                'easy': { min: 800, max: 1200 },
                'normal': { min: 500, max: 800 },
                'hard': { min: 300, max: 500 },
                'expert': { min: 200, max: 300 }
            };
            const range = delayRanges[difficulty] || delayRanges.normal;
            delay = range.min + Math.random() * (range.max - range.min);
        } else {
            delay = 500; // Default
        }

        await new Promise(resolve => setTimeout(resolve, delay));
    }

    /**
     * Resetea todos los bots registrados
     */
    resetAllBots() {
        this.botPlayers.forEach(bot => bot.reset());
    }

    /**
     * Limpia todos los bots
     */
    clearAllBots() {
        this.botPlayers.clear();
    }

    /**
     * Genera evento de decisión del bot para replay y narrativa
     */
    async generateBotDecisionEvent(bot, playerIndex, bid, context) {
        try {
            // Obtener razón de la decisión (simplificado)
            const memory = bot.memory.getContext();
            let reason = 'calculated';

            if (memory.recentLosses > 2) {
                reason = 'revenge_seeking';
            } else if (memory.recentWins > 2) {
                reason = 'high_confidence';
            } else if (bid > context.cards * 0.7) {
                reason = 'aggressive';
            } else if (bid < context.cards * 0.3) {
                reason = 'conservative';
            }

            // Guardar evento en el sistema de replay
            const { saveReplayEvent, EVENT_TYPES } = await import('../state/replay-system.js');

            // Guardar evento con metadata completa del bot
            saveReplayEvent(EVENT_TYPES.BID_PLACED || 'BID_PLACED', {
                playerIndex,
                playerName: bot.name,
                bid: bid,
                round: context.round || state.round,
                isBot: true,
                botId: bot.id,
                difficulty: bot.difficulty instanceof Difficulty ? bot.difficulty.level : bot.difficulty,
                personality: {
                    risk: bot.personality.risk,
                    bluff: bot.personality.bluff,
                    revenge: bot.personality.revenge,
                    chaos: bot.personality.chaos
                },
                decisionReason: reason,
                memoryContext: {
                    hitRate: memory.hitRate,
                    recentLosses: memory.recentLosses,
                    recentWins: memory.recentWins
                }
            });
        } catch (error) {
            console.warn('Error generating bot decision event:', error);
            // No fallar si el sistema de eventos no está disponible
        }
    }

    /**
     * Obtiene información de todos los bots
     */
    getAllBotsInfo() {
        const info = [];
        this.botPlayers.forEach((bot, playerIndex) => {
            info.push({
                playerIndex,
                ...bot.getInfo()
            });
        });
        return info;
    }
}

// Instancia singleton del controlador
let controllerInstance = null;

/**
 * Obtiene la instancia del controlador de IA
 */
export function getAIController() {
    if (!controllerInstance) {
        controllerInstance = new AIController();
    }
    return controllerInstance;
}

// Alias para compatibilidad
export function getActionDispatcher() {
    return getAIController();
}








