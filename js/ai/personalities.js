/* PERSONALITIES.JS
   Define las personalidades de los bots y cómo influyen en sus decisiones
   IMPORTANTE: Personalidad modifica ESTILO, no precisión
*/

/**
 * Personalidad de un bot
 * Define CÓMO juega, no si juega bien o mal
 */
export class BotPersonality {
    constructor(config = {}) {
        // risk: 0-100 (conservador ↔ agresivo)
        this.risk = config.risk ?? 50;
        
        // bluff: 0-100 (tendencia a engañar/apostar más de lo que puede)
        this.bluff = config.bluff ?? 30;
        
        // revenge: 0-100 (recuerda derrotas y busca venganza)
        this.revenge = config.revenge ?? 20;
        
        // chaos: 0-100 (decisiones no óptimas, impredecible)
        this.chaos = config.chaos ?? 10;
        
        // Validar rangos
        this.risk = Math.max(0, Math.min(100, this.risk));
        this.bluff = Math.max(0, Math.min(100, this.bluff));
        this.revenge = Math.max(0, Math.min(100, this.revenge));
        this.chaos = Math.max(0, Math.min(100, this.chaos));
    }
    
    /**
     * Aplica la personalidad a una decisión base
     * IMPORTANTE: Personalidad modifica ESTILO, no precisión
     * La precisión la controla la DIFICULTAD
     * 
     * @param {number} baseDecision - Decisión base (0 a cards)
     * @param {object} context - Contexto del juego
     * @returns {number} Decisión modificada por la personalidad
     */
    applyPersonality(baseDecision, context) {
        let decision = baseDecision;
        
        // Aplicar riesgo (agresividad/conservadurismo)
        // risk: 0 = muy conservador, 100 = muy agresivo
        const riskFactor = (this.risk - 50) / 50; // -1 a 1
        const riskAdjustment = riskFactor * context.cards * 0.15; // Máximo 15% de ajuste
        decision += Math.round(riskAdjustment);
        
        // Aplicar bluff (tendencia a sobre-apostar para engañar)
        // bluff: probabilidad de añadir 1-2 puntos extra
        if (Math.random() * 100 < this.bluff) {
            const bluffAmount = Math.floor(Math.random() * 2) + 1; // +1 o +2
            decision += bluffAmount;
        }
        
        // Aplicar venganza (si ha perdido recientemente, busca venganza)
        // revenge: probabilidad de ser más agresivo tras derrotas
        if (context.recentLosses > 0 && Math.random() * 100 < this.revenge) {
            const revengeBoost = Math.min(2, context.recentLosses);
            decision += revengeBoost;
        }
        
        // Aplicar caos (impredecibilidad, decisiones no óptimas)
        // chaos: probabilidad de hacer algo inesperado
        if (Math.random() * 100 < this.chaos) {
            const chaosOffset = Math.floor(Math.random() * 3) - 1; // -1, 0, o +1
            decision += chaosOffset;
        }
        
        // Asegurar que esté en rango válido
        return Math.max(0, Math.min(context.cards, Math.round(decision)));
    }
}

/**
 * Personalidades predefinidas
 */
export const PERSONALITIES = {
    // El Conservador: Juega seguro, evita riesgos
    CONSERVATIVE: new BotPersonality({
        risk: 20,
        bluff: 10,
        revenge: 10,
        chaos: 5
    }),
    
    // El Kamikaze: Muy agresivo, apuesta alto
    KAMIKAZE: new BotPersonality({
        risk: 90,
        bluff: 70,
        revenge: 40,
        chaos: 30
    }),
    
    // El Calculador: Equilibrado, estratégico
    CALCULATOR: new BotPersonality({
        risk: 50,
        bluff: 25,
        revenge: 15,
        chaos: 5
    }),
    
    // El Caótico: Impredecible, decisiones aleatorias
    CHAOTIC: new BotPersonality({
        risk: 50,
        bluff: 50,
        revenge: 30,
        chaos: 80
    }),
    
    // El Vengativo: Recuerda derrotas y busca venganza
    VENGEFUL: new BotPersonality({
        risk: 60,
        bluff: 40,
        revenge: 90,
        chaos: 20
    }),
    
    // El Bluffer: Engaña constantemente
    BLUFFER: new BotPersonality({
        risk: 70,
        bluff: 85,
        revenge: 30,
        chaos: 25
    }),
    
    // El Equilibrado: Personalidad por defecto
    BALANCED: new BotPersonality({
        risk: 50,
        bluff: 30,
        revenge: 20,
        chaos: 10
    })
};

/**
 * Obtiene una personalidad por nombre
 */
export function getPersonality(name) {
    const key = name.toUpperCase();
    return PERSONALITIES[key] || PERSONALITIES.BALANCED;
}

/**
 * Crea una personalidad personalizada
 */
export function createCustomPersonality(config) {
    return new BotPersonality(config);
}








