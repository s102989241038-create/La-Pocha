/* NARRATIVE-HISTORY.JS (WRAPPER)
   Wrapper de compatibilidad para el sistema narrativo refactorizado
*/

import { state } from '../state/game-state.js';
import { generateNarrative } from './narrative/narrative-engine.js';

/**
 * Genera una narrativa completa de la partida (compatibilidad)
 * @returns {Object} Narrativa con formato antiguo
 */
export function generateGameNarrative() {
    // Convertir state a formato de gameData
    const gameData = {
        players: state.players,
        gameHistory: state.gameHistory,
        finalScores: state.scores,
        duration: state.elapsedTime,
        scoringRules: state.scoringRules
    };

    // Generar narrativa usando el nuevo motor
    const narrative = generateNarrative(gameData);

    // Retornar en formato compatible
    return {
        title: narrative.title,
        summary: narrative.summary,
        highlightPlayer: narrative.highlightPlayer,
        highlights: [], // Mantener compatibilidad
        timeline: [], // Mantener compatibilidad
        analysis: narrative.analysis
    };
}
