/* NEMESIS-SYSTEM.JS (Domain Layer)
   Pure rivalry calculation logic.
   Rendering moved to ui/nemesis-ui.js
*/

import { state } from '../state/game-state.js';

/**
 * Calcula las rivalidades entre jugadores
 * Una rivalidad ocurre cuando un jugador acerta y otro falla en la misma ronda
 * @returns {Array} Array de objetos {nemesis, victim, count} ordenados por intensidad
 */
export function calculateNemesisRivalries() {
    if (!state.gameHistory || state.gameHistory.length === 0) return [];

    const rivalries = {}; // { 'player1-player2': count }

    state.gameHistory.forEach(round => {
        const bids = round.bids;
        const made = round.made;

        // Para cada par de jugadores
        for (let i = 0; i < state.players.length; i++) {
            for (let j = 0; j < state.players.length; j++) {
                if (i === j) continue;

                const player1 = state.players[i];
                const player2 = state.players[j];

                // Si player1 acertó y player2 falló, player1 es némesis de player2
                const player1Hit = bids[i] === made[i];
                const player2Miss = bids[j] !== made[j];

                if (player1Hit && player2Miss) {
                    const key = `${player1.name}-${player2.name}`;
                    rivalries[key] = (rivalries[key] || 0) + 1;
                }
            }
        }
    });

    // Convertir a array y ordenar por intensidad
    const rivalryArray = Object.entries(rivalries).map(([key, count]) => {
        const [nemesisName, victimName] = key.split('-');
        return {
            nemesis: nemesisName,
            victim: victimName,
            count: count
        };
    }).sort((a, b) => b.count - a.count);

    return rivalryArray;
}

/**
 * Obtiene la rivalidad más intensa
 * @returns {Object|null} Objeto {nemesis, victim, count} o null si no hay rivalidades
 */
export function getTopNemesis() {
    const rivalries = calculateNemesisRivalries();
    return rivalries.length > 0 ? rivalries[0] : null;
}














