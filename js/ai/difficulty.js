/* DIFFICULTY.JS
   Sistema de dificultad para bots
   Controla PRECISIÓN y ERRORES, no estilo de juego
*/

/**
 * Niveles de dificultad
 */
export const DIFFICULTY_LEVELS = {
    EASY: 'easy',
    NORMAL: 'normal',
    HARD: 'hard',
    EXPERT: 'expert'
};

/**
 * Configuración de dificultad
 */
export class Difficulty {
    constructor(level = DIFFICULTY_LEVELS.NORMAL) {
        this.level = level;
        this.errorProbability = this.getErrorProbability(level);
        this.thinkingDelay = this.getThinkingDelay(level);
        this.variance = this.getVariance(level);
    }
    
    /**
     * Obtiene la probabilidad de error según dificultad
     */
    getErrorProbability(level) {
        switch (level) {
            case DIFFICULTY_LEVELS.EASY: return 0.35;      // 35% de errores
            case DIFFICULTY_LEVELS.NORMAL: return 0.15;    // 15% de errores
            case DIFFICULTY_LEVELS.HARD: return 0.05;      // 5% de errores
            case DIFFICULTY_LEVELS.EXPERT: return 0.01;    // 1% de errores
            default: return 0.15;
        }
    }
    
    /**
     * Obtiene el rango de delay de pensamiento (ms)
     */
    getThinkingDelay(level) {
        switch (level) {
            case DIFFICULTY_LEVELS.EASY: return { min: 800, max: 1200 };
            case DIFFICULTY_LEVELS.NORMAL: return { min: 500, max: 800 };
            case DIFFICULTY_LEVELS.HARD: return { min: 300, max: 500 };
            case DIFFICULTY_LEVELS.EXPERT: return { min: 200, max: 300 };
            default: return { min: 500, max: 800 };
        }
    }
    
    /**
     * Obtiene la varianza permitida en decisiones
     */
    getVariance(level) {
        switch (level) {
            case DIFFICULTY_LEVELS.EASY: return 2.0;      // Más variación
            case DIFFICULTY_LEVELS.NORMAL: return 1.5;
            case DIFFICULTY_LEVELS.HARD: return 1.0;
            case DIFFICULTY_LEVELS.EXPERT: return 0.5;     // Menos variación, más preciso
            default: return 1.5;
        }
    }
    
    /**
     * Simula un error basado en la dificultad
     * @param {Function} chooseOptimal - Función que devuelve la decisión óptima
     * @param {Function} chooseSuboptimal - Función que devuelve una decisión subóptima
     * @returns {*} Decisión (óptima o subóptima según probabilidad)
     */
    applyError(chooseOptimal, chooseSuboptimal) {
        if (Math.random() < this.errorProbability) {
            return chooseSuboptimal();
        }
        return chooseOptimal();
    }
    
    /**
     * Calcula el delay de pensamiento aleatorio
     */
    getRandomThinkingDelay() {
        const range = this.thinkingDelay;
        return range.min + Math.random() * (range.max - range.min);
    }
}

/**
 * Crea una instancia de Difficulty
 */
export function createDifficulty(level) {
    return new Difficulty(level);
}








