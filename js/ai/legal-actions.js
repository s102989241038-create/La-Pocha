/* LEGAL-ACTIONS.JS
   Valida y obtiene acciones legales para el bot
   El bot solo puede realizar acciones válidas según las reglas del juego
*/

import * as GameLogic from '../domain/game-logic.js';
import { isHouseRuleActive } from '../domain/house-rules.js';

/**
 * Obtiene todas las apuestas legales para un jugador
 * @param {object} gameView - Vista del juego (BotGameView)
 * @param {number} playerIndex - Índice del jugador
 * @returns {Array<number>} Array de apuestas legales (0 a cards)
 */
export function getLegalBids(gameView, playerIndex) {
    const legalBids = [];
    const dealerPardonActive = isHouseRuleActive('dealer_pardon');
    const isDealer = playerIndex === gameView.dealerIndex;
    const playersWithoutBid = gameView.playersWithoutBid;

    for (let bid = 0; bid <= gameView.cards; bid++) {
        let isLegal = true;

        // Verificar regla del dealer (si aplica)
        if (isDealer && !dealerPardonActive && playersWithoutBid === 0) {
            const forbiddenBid = GameLogic.getForbiddenBid(gameView.bids, gameView.cards, gameView.dealerIndex);
            if (forbiddenBid !== null && bid === forbiddenBid) {
                isLegal = false;
            }
        }

        if (isLegal) {
            legalBids.push(bid);
        }
    }

    return legalBids;
}

/**
 * Valida si una apuesta es legal
 * @param {object} gameView - Vista del juego
 * @param {number} playerIndex - Índice del jugador
 * @param {number} bid - Apuesta a validar
 * @returns {object} { valid: boolean, error?: string }
 */
export function validateBid(gameView, playerIndex, bid) {
    // Validar rango básico
    if (bid < 0 || bid > gameView.cards) {
        return { valid: false, error: 'Bid fuera de rango' };
    }

    // Validar regla del dealer
    const dealerPardonActive = isHouseRuleActive('dealer_pardon');
    const isDealer = playerIndex === gameView.dealerIndex;
    const playersWithoutBid = gameView.playersWithoutBid;

    if (isDealer && !dealerPardonActive && playersWithoutBid === 0) {
        const forbiddenBid = GameLogic.getForbiddenBid(gameView.bids, gameView.cards, gameView.dealerIndex);
        if (forbiddenBid !== null && bid === forbiddenBid) {
            return { valid: false, error: 'Bid prohibida por regla del dealer' };
        }
    }

    return { valid: true };
}

/**
 * Obtiene la mejor apuesta legal (sin considerar personalidad)
 * Útil para calcular la decisión óptima antes de aplicar personalidad y errores
 */
export function getOptimalBid(gameView, playerIndex, scoreFunction) {
    const legalBids = getLegalBids(gameView, playerIndex);

    if (legalBids.length === 0) {
        return 0; // Fallback
    }

    // Puntuar cada opción legal
    const scoredBids = legalBids.map(bid => ({
        bid,
        score: scoreFunction(bid, gameView)
    }));

    // Ordenar por puntuación (mejor primero)
    scoredBids.sort((a, b) => b.score - a.score);

    return scoredBids[0].bid;
}








