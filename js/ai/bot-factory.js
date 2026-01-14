/* BOT-FACTORY.JS
   Factory para crear bots con diferentes configuraciones
*/

import { BotPersonality, PERSONALITIES } from './personalities.js';
import { BotMemory } from './memory.js';
import { DIFFICULTY_LEVELS, createDifficulty, Difficulty } from './difficulty.js';
import { getActionDispatcher } from './ai-controller.js';
import { getState } from '../state/store.js';

// Configuration storage (synced from UI)
let botConfig = { enabled: false, bots: new Map() };

/**
 * Updates the bot configuration
 */
export function setBotConfiguration(config) {
    botConfig = config;
}

/**
 * Registers configured bots with the AI Controller
 * Uses internal configuration or state
 */
export function registerConfiguredBots() {
    const dispatcher = getActionDispatcher();

    // Clear existing bots first
    dispatcher.clearAllBots();

    if (!botConfig || !botConfig.enabled) {
        return;
    }

    // Get current players from state to ensure names match
    const state = getState();
    const players = state.game ? state.game.players : [];

    botConfig.bots.forEach((config, playerIndex) => {
        if (config.isBot) {
            // Use existing player name or default
            const playerName = players[playerIndex] ? players[playerIndex].name : `Bot ${playerIndex + 1}`;

            const bot = createBot({
                name: playerName,
                difficulty: config.difficulty,
                personality: config.personality
            });

            dispatcher.registerBot(playerIndex, bot);
        }
    });
}

/**
 * Representa un bot jugador
 */
export class BotPlayer {
    constructor(config = {}) {
        // Identificación
        this.id = config.id || `bot-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        this.name = config.name || this.generateBotName();

        // Configuración
        // Dificultad: puede ser string o instancia de Difficulty
        if (config.difficulty instanceof Difficulty) {
            this.difficulty = config.difficulty;
        } else {
            this.difficulty = createDifficulty(config.difficulty || DIFFICULTY_LEVELS.NORMAL);
        }

        // Personalidad: puede ser string o instancia de BotPersonality
        if (config.personality instanceof BotPersonality) {
            this.personality = config.personality;
        } else if (typeof config.personality === 'string') {
            this.personality = PERSONALITIES[config.personality.toUpperCase()] || PERSONALITIES.BALANCED;
        } else {
            this.personality = PERSONALITIES.BALANCED;
        }

        // Memoria del bot
        this.memory = new BotMemory();

        // Estado interno
        this.isActive = true;
        this.playerIndex = null; // Se asigna cuando se añade a la partida
    }

    /**
     * Genera un nombre aleatorio para el bot
     */
    generateBotName() {
        const prefixes = ['Bot', 'AI', 'CPU', 'Auto'];
        const suffixes = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Omega', 'Prime', 'Zero', 'One'];
        const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
        const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
        return `${prefix} ${suffix}`;
    }

    /**
     * Obtiene información del bot para mostrar en UI
     */
    getInfo() {
        return {
            id: this.id,
            name: this.name,
            difficulty: this.difficulty instanceof Difficulty ? this.difficulty.level : this.difficulty,
            personality: this.personality,
            hitRate: this.memory.getHitRate(),
            stats: { ...this.memory.stats }
        };
    }

    /**
     * Resetea el bot para una nueva partida
     */
    reset() {
        this.memory.reset();
        this.isActive = true;
    }

    /**
     * Verifica si el bot es igual a otro
     */
    equals(other) {
        return other && this.id === other.id;
    }
}

/**
 * Crea un bot con configuración personalizada
 */
export function createBot(config = {}) {
    return new BotPlayer(config);
}

/**
 * Crea múltiples bots con configuraciones diferentes
 */
export function createBots(count, configs = []) {
    const bots = [];
    const defaultPersonalities = Object.keys(PERSONALITIES);
    const defaultDifficulties = Object.values(DIFFICULTY_LEVELS);

    for (let i = 0; i < count; i++) {
        const config = configs[i] || {};

        // Si no se especifica personalidad, alternar entre las disponibles
        if (!config.personality) {
            config.personality = PERSONALITIES[defaultPersonalities[i % defaultPersonalities.length]];
        }

        // Si no se especifica dificultad, alternar
        if (!config.difficulty) {
            config.difficulty = defaultDifficulties[i % defaultDifficulties.length];
        }

        bots.push(createBot(config));
    }

    return bots;
}

// Exportar constantes para compatibilidad
export { DIFFICULTY_LEVELS as DIFFICULTIES };








