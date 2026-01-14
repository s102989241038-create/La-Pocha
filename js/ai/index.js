/* AI/INDEX.JS
   Punto de entrada del sistema de IA
   Exporta todas las funcionalidades del sistema de bots
*/

export { BotPersonality, PERSONALITIES, getPersonality, createCustomPersonality } from './personalities.js';
export { BotMemory } from './memory.js';
export { BotPlayer, DIFFICULTIES, createBot, createBots, registerConfiguredBots, setBotConfiguration } from './bot-factory.js';
export { BotDecisionEngine, BotGameView, createDecisionEngine } from './decision-engine.js';
export { AIController, getAIController, getActionDispatcher } from './ai-controller.js';
export { GameAction, ACTION_TYPES } from './game-actions.js';
export { Difficulty, DIFFICULTY_LEVELS, createDifficulty } from './difficulty.js';
export { getLegalBids, validateBid, getOptimalBid } from './legal-actions.js';
export { runAITests, runQuickTest, runFullTest } from './ai-testing.js';








