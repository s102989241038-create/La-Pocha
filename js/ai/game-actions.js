/* GAME-ACTIONS.JS
   Sistema de acciones del juego
   La IA SOLO devuelve acciones, nunca modifica estado directamente
*/

/**
 * Tipos de acciones disponibles
 */
export const ACTION_TYPES = {
    PLACE_BID: 'PLACE_BID',
    PLAY_CARD: 'PLAY_CARD',
    PASS: 'PASS',
    ACTIVATE_OROS: 'ACTIVATE_OROS',
    CONFIRM_RESULTS: 'CONFIRM_RESULTS'
};

/**
 * Acción del juego
 * Contrato que la IA debe cumplir
 */
export class GameAction {
    constructor(type, payload = {}) {
        this.type = type;
        this.payload = payload;
        this.timestamp = Date.now();
    }
    
    /**
     * Valida que la acción sea correcta
     */
    validate() {
        if (!this.type || !ACTION_TYPES[this.type]) {
            return { valid: false, error: 'Invalid action type' };
        }
        
        // Validaciones específicas por tipo
        switch (this.type) {
            case ACTION_TYPES.PLACE_BID:
                if (typeof this.payload.bid !== 'number' || 
                    this.payload.bid < 0 || 
                    typeof this.payload.playerIndex !== 'number') {
                    return { valid: false, error: 'Invalid bid payload' };
                }
                break;
                
            case ACTION_TYPES.PLAY_CARD:
                if (!this.payload.card || typeof this.payload.playerIndex !== 'number') {
                    return { valid: false, error: 'Invalid card payload' };
                }
                break;
                
            default:
                // Otras acciones pueden tener validaciones específicas
                break;
        }
        
        return { valid: true };
    }
    
    /**
     * Crea una acción de apuesta
     */
    static createBidAction(playerIndex, bid) {
        return new GameAction(ACTION_TYPES.PLACE_BID, {
            playerIndex,
            bid
        });
    }
    
    /**
     * Crea una acción de jugar carta
     */
    static createPlayCardAction(playerIndex, card) {
        return new GameAction(ACTION_TYPES.PLAY_CARD, {
            playerIndex,
            card
        });
    }
    
    /**
     * Crea una acción de pasar
     */
    static createPassAction(playerIndex) {
        return new GameAction(ACTION_TYPES.PASS, {
            playerIndex
        });
    }
    
    /**
     * Crea una acción de activar oros x2
     */
    static createActivateOrosAction(playerIndex) {
        return new GameAction(ACTION_TYPES.ACTIVATE_OROS, {
            playerIndex
        });
    }
}








