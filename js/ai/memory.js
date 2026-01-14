/* MEMORY.JS
   Memoria del bot: recuerda partidas anteriores y patrones
   Incluye memoria a corto y largo plazo
*/

/**
 * Memoria de un bot
 * Almacena información sobre su historial de juego
 */
export class BotMemory {
    constructor() {
        // === MEMORIA A CORTO PLAZO ===
        // Historial de rondas recientes
        this.recentRounds = [];
        
        // Última ronda
        this.lastRound = {
            bid: null,
            made: null,
            score: null,
            wasHit: false
        };
        
        // Quién ganó la última ronda
        this.lastWinner = null;
        
        // Quién lo venció (últimos jugadores que le ganaron)
        this.lastDefeats = []; // Array de playerIds que le ganaron recientemente
        
        // === MEMORIA A LARGO PLAZO ===
        // Estadísticas acumuladas
        this.stats = {
            totalRounds: 0,
            totalHits: 0,
            totalMisses: 0,
            averageBid: 0,
            averageMade: 0,
            recentLosses: 0, // Rondas perdidas consecutivas
            recentWins: 0,    // Rondas ganadas consecutivas
            bestRound: null,
            worstRound: null
        };
        
        // Rivales: información sobre otros jugadores
        this.rivals = new Map(); // playerId -> RivalStats
        
        // Rival más peligroso (el que más veces le ha ganado)
        this.mostDangerousRival = null;
        
        // Rival favorito (el que más veces le ha ayudado o con quien tiene mejor relación)
        this.favoriteRival = null;
        
        // Tendencias detectadas (patrones generales del juego)
        this.detectedTendencies = {
            aggressivePlayers: [], // Jugadores que apuestan alto
            conservativePlayers: [], // Jugadores que apuestan bajo
            unpredictablePlayers: [] // Jugadores con comportamiento errático
        };
        
        // Patrones observados de otros jugadores (legacy)
        this.opponentPatterns = new Map(); // playerId -> { avgBid, avgMade, tendencies }
    }
    
    /**
     * Registra una ronda completada
     * @param {object} roundData - Datos de la ronda
     * @param {object} roundContext - Contexto adicional (scores de otros, ganador, etc.)
     */
    recordRound(roundData, roundContext = {}) {
        const { bid, made, score, wasHit } = roundData;
        const { allScores = [], winnerIndex = null, playerIndex = null } = roundContext;
        
        // === MEMORIA A CORTO PLAZO ===
        // Actualizar última ronda
        this.lastRound = { bid, made, score, wasHit };
        
        // Actualizar último ganador
        if (winnerIndex !== null) {
            this.lastWinner = winnerIndex;
        }
        
        // Si perdió, registrar quién le ganó
        if (!wasHit && allScores.length > 0 && playerIndex !== null) {
            const myScore = score;
            const betterPlayers = allScores
                .map((s, idx) => ({ score: s, index: idx }))
                .filter(p => p.score > myScore && p.index !== playerIndex)
                .map(p => p.index);
            
            // Añadir a derrotas recientes (mantener solo últimas 5)
            this.lastDefeats.push(...betterPlayers);
            if (this.lastDefeats.length > 5) {
                this.lastDefeats = this.lastDefeats.slice(-5);
            }
        }
        
        // Añadir a historial reciente (mantener solo últimas 10)
        this.recentRounds.push({
            bid,
            made,
            score,
            wasHit,
            timestamp: Date.now()
        });
        
        if (this.recentRounds.length > 10) {
            this.recentRounds.shift();
        }
        
        // === MEMORIA A LARGO PLAZO ===
        // Actualizar estadísticas
        this.stats.totalRounds++;
        if (wasHit) {
            this.stats.totalHits++;
            this.stats.recentWins++;
            this.stats.recentLosses = 0;
        } else {
            this.stats.totalMisses++;
            this.stats.recentLosses++;
            this.stats.recentWins = 0;
        }
        
        // Actualizar promedios
        const allBids = this.recentRounds.map(r => r.bid).filter(b => b !== null);
        const allMade = this.recentRounds.map(r => r.made).filter(m => m !== null);
        
        if (allBids.length > 0) {
            this.stats.averageBid = allBids.reduce((a, b) => a + b, 0) / allBids.length;
        }
        if (allMade.length > 0) {
            this.stats.averageMade = allMade.reduce((a, b) => a + b, 0) / allMade.length;
        }
        
        // Actualizar mejor/peor ronda
        if (!this.stats.bestRound || score > this.stats.bestRound.score) {
            this.stats.bestRound = { bid, made, score };
        }
        if (!this.stats.worstRound || score < this.stats.worstRound.score) {
            this.stats.worstRound = { bid, made, score };
        }
        
        // Actualizar información de rivales
        if (allScores.length > 0 && playerIndex !== null) {
            allScores.forEach((rivalScore, rivalIndex) => {
                if (rivalIndex !== playerIndex) {
                    this.updateRivalStats(rivalIndex, rivalScore, score);
                }
            });
        }
        
        // Recalcular rival más peligroso y favorito
        this.recalculateRivalRelationships();
    }
    
    /**
     * Actualiza estadísticas de un rival
     */
    updateRivalStats(rivalId, rivalScore, myScore) {
        if (!this.rivals.has(rivalId)) {
            this.rivals.set(rivalId, {
                playerId: rivalId,
                winsAgainstMe: 0,
                lossesAgainstMe: 0,
                totalRounds: 0,
                averageScore: 0,
                lastScore: rivalScore
            });
        }
        
        const rival = this.rivals.get(rivalId);
        rival.totalRounds++;
        rival.lastScore = rivalScore;
        rival.averageScore = ((rival.averageScore * (rival.totalRounds - 1)) + rivalScore) / rival.totalRounds;
        
        if (rivalScore > myScore) {
            rival.winsAgainstMe++;
        } else if (rivalScore < myScore) {
            rival.lossesAgainstMe++;
        }
    }
    
    /**
     * Recalcula relaciones con rivales
     */
    recalculateRivalRelationships() {
        let mostDangerous = null;
        let maxWins = 0;
        
        let favorite = null;
        let maxLosses = 0; // El que más veces le ha ayudado (perdiendo contra él)
        
        this.rivals.forEach((rival, rivalId) => {
            // Rival más peligroso: el que más veces le ha ganado
            if (rival.winsAgainstMe > maxWins) {
                maxWins = rival.winsAgainstMe;
                mostDangerous = rivalId;
            }
            
            // Rival favorito: el que más veces le ha ayudado (perdiendo)
            if (rival.lossesAgainstMe > maxLosses) {
                maxLosses = rival.lossesAgainstMe;
                favorite = rivalId;
            }
        });
        
        this.mostDangerousRival = mostDangerous;
        this.favoriteRival = favorite;
    }
    
    /**
     * Observa el comportamiento de un oponente
     */
    observeOpponent(playerId, bid, made) {
        if (!this.opponentPatterns) {
            this.opponentPatterns = new Map();
        }
        
        if (!this.opponentPatterns.has(playerId)) {
            this.opponentPatterns.set(playerId, {
                observations: [],
                avgBid: 0,
                avgMade: 0,
                tendencies: []
            });
        }
        
        const pattern = this.opponentPatterns.get(playerId);
        pattern.observations.push({ bid, made, timestamp: Date.now() });
        
        // Mantener solo últimas 20 observaciones
        if (pattern.observations.length > 20) {
            pattern.observations.shift();
        }
        
        // Recalcular promedios
        if (pattern.observations.length > 0) {
            pattern.avgBid = pattern.observations.reduce((a, o) => a + o.bid, 0) / pattern.observations.length;
            pattern.avgMade = pattern.observations.reduce((a, o) => a + o.made, 0) / pattern.observations.length;
        }
    }
    
    /**
     * Observa el comportamiento de un oponente para detectar tendencias
     */
    observeOpponentBehavior(playerId, bid, made, score) {
        // Detectar jugadores agresivos (apuestan alto)
        const avgBid = bid;
        const cards = bid + made; // Aproximación
        if (avgBid > cards * 0.6 && !this.detectedTendencies.aggressivePlayers.includes(playerId)) {
            this.detectedTendencies.aggressivePlayers.push(playerId);
        }
        
        // Detectar jugadores conservadores (apuestan bajo)
        if (avgBid < cards * 0.3 && !this.detectedTendencies.conservativePlayers.includes(playerId)) {
            this.detectedTendencies.conservativePlayers.push(playerId);
        }
        
        // Detectar jugadores impredecibles (variación alta en apuestas)
        // Esto se puede calcular con más datos históricos
    }
    
    /**
     * Obtiene el hit rate (porcentaje de aciertos)
     */
    getHitRate() {
        if (this.stats.totalRounds === 0) return 0;
        return (this.stats.totalHits / this.stats.totalRounds) * 100;
    }
    
    /**
     * Obtiene información contextual para la decisión
     */
    getContext() {
        return {
            recentLosses: this.stats.recentLosses,
            recentWins: this.stats.recentWins,
            hitRate: this.getHitRate(),
            averageBid: this.stats.averageBid,
            averageMade: this.stats.averageMade,
            lastRound: this.lastRound,
            lastDefeats: this.lastDefeats,
            mostDangerousRival: this.mostDangerousRival,
            favoriteRival: this.favoriteRival
        };
    }
    
    /**
     * Resetea la memoria a corto plazo (nueva partida)
     * Mantiene memoria a largo plazo opcionalmente
     */
    reset(keepLongTerm = false) {
        // Siempre resetear memoria a corto plazo
        this.recentRounds = [];
        this.lastRound = {
            bid: null,
            made: null,
            score: null,
            wasHit: false
        };
        this.lastWinner = null;
        this.lastDefeats = [];
        
        // Resetear estadísticas
        this.stats = {
            totalRounds: 0,
            totalHits: 0,
            totalMisses: 0,
            averageBid: 0,
            averageMade: 0,
            recentLosses: 0,
            recentWins: 0,
            bestRound: null,
            worstRound: null
        };
        
        // Opcionalmente mantener memoria a largo plazo
        if (!keepLongTerm) {
            this.rivals.clear();
            this.mostDangerousRival = null;
            this.favoriteRival = null;
            this.detectedTendencies = {
                aggressivePlayers: [],
                conservativePlayers: [],
                unpredictablePlayers: []
            };
            if (this.opponentPatterns) {
                this.opponentPatterns.clear();
            }
        }
    }
}








