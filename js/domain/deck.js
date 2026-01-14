/* DECK.JS
   Sistema de baraja española para La Pocha
   
   ORDEN DE CARTAS (mayor a menor):
   AS (1) > 3 > Rey (12) > Caballo (11) > Sota (10) > 7 > 6 > 5 > 4 > 2
   
   Para barajas de 48 cartas, se añaden 8 y 9 entre 7 y 6.
*/

// === CONSTANTES ===

/**
 * Palos de la baraja española
 */
export const SUITS = ['oros', 'copas', 'espadas', 'bastos'];

/**
 * Emojis para representar cada palo
 */
export const SUIT_EMOJIS = {
    oros: '🪙',
    copas: '🏆',
    espadas: '⚔️',
    bastos: '🏏'
};

/**
 * Colores de cada palo para UI
 */
export const SUIT_COLORS = {
    oros: '#FFD700',  // Dorado
    copas: '#DC143C', // Rojo carmesí
    espadas: '#4169E1', // Azul
    bastos: '#228B22'  // Verde
};

/**
 * Orden de fuerza de las cartas en baraja de 40 cartas
 * Index 0 = más fuerte, Index 9 = más débil
 */
export const CARD_ORDER_40 = [1, 3, 12, 11, 10, 7, 6, 5, 4, 2];

/**
 * Orden de fuerza de las cartas en baraja de 48 cartas
 * Incluye 8 y 9
 */
export const CARD_ORDER_48 = [1, 3, 12, 11, 10, 9, 8, 7, 6, 5, 4, 2];

/**
 * Valores de las cartas para baraja de 40
 */
export const CARD_VALUES_40 = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];

/**
 * Valores de las cartas para baraja de 48
 */
export const CARD_VALUES_48 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

// === TIPOS (documentación) ===

/**
 * @typedef {Object} Card
 * @property {string} suit - Palo de la carta (oros, copas, espadas, bastos)
 * @property {number} value - Valor numérico (1-12)
 * @property {string} id - Identificador único (ej: "oros-1", "espadas-12")
 */

// === FUNCIONES DE CREACIÓN ===

/**
 * Crea una carta
 * @param {string} suit - Palo
 * @param {number} value - Valor
 * @returns {Card}
 */
export function createCard(suit, value) {
    return {
        suit,
        value,
        id: `${suit}-${value}`
    };
}

/**
 * Crea una baraja española completa
 * @param {number} size - 40 o 48 cartas
 * @returns {Card[]}
 */
export function createDeck(size = 40) {
    const deck = [];
    const values = size === 48 ? CARD_VALUES_48 : CARD_VALUES_40;

    for (const suit of SUITS) {
        for (const value of values) {
            deck.push(createCard(suit, value));
        }
    }

    return deck;
}

/**
 * Mezcla una baraja usando Fisher-Yates
 * @param {Card[]} deck - Baraja a mezclar
 * @returns {Card[]} Baraja mezclada (nueva copia)
 */
export function shuffleDeck(deck) {
    const shuffled = [...deck];

    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    return shuffled;
}

// === FUNCIONES DE REPARTO ===

/**
 * Reparte cartas a los jugadores
 * @param {Card[]} deck - Baraja mezclada
 * @param {number} numPlayers - Número de jugadores
 * @param {number} cardsPerPlayer - Cartas por jugador
 * @returns {{hands: Card[][], trumpCard: Card, remainingDeck: Card[]}}
 */
export function dealCards(deck, numPlayers, cardsPerPlayer) {
    const hands = Array.from({ length: numPlayers }, () => []);
    let deckIndex = 0;

    // Repartir cartas a cada jugador
    for (let card = 0; card < cardsPerPlayer; card++) {
        for (let player = 0; player < numPlayers; player++) {
            if (deckIndex < deck.length) {
                hands[player].push(deck[deckIndex]);
                deckIndex++;
            }
        }
    }

    // La siguiente carta es el triunfo
    const trumpCard = deck[deckIndex] || null;

    // Cartas restantes (para referencia)
    const remainingDeck = deck.slice(deckIndex + 1);

    return {
        hands,
        trumpCard,
        remainingDeck
    };
}

// === FUNCIONES DE COMPARACIÓN ===

/**
 * Obtiene el orden de fuerza de una carta (menor número = más fuerte)
 * @param {Card} card - Carta a evaluar
 * @param {number} deckSize - Tamaño de la baraja (40 o 48)
 * @returns {number} Posición en el orden (0 = más fuerte)
 */
export function getCardStrength(card, deckSize = 40) {
    const order = deckSize === 48 ? CARD_ORDER_48 : CARD_ORDER_40;
    return order.indexOf(card.value);
}

/**
 * Compara dos cartas y determina cuál gana
 * @param {Card} card1 - Primera carta
 * @param {Card} card2 - Segunda carta
 * @param {string} leadSuit - Palo de salida (el que se debe seguir)
 * @param {string} trumpSuit - Palo de triunfo
 * @param {number} deckSize - Tamaño de la baraja
 * @returns {number} -1 si gana card1, 1 si gana card2, 0 si empate (imposible en la práctica)
 */
export function compareCards(card1, card2, leadSuit, trumpSuit, deckSize = 40) {
    const strength1 = getCardStrength(card1, deckSize);
    const strength2 = getCardStrength(card2, deckSize);

    // Caso 1: Ambas son triunfo → gana la más alta
    if (card1.suit === trumpSuit && card2.suit === trumpSuit) {
        return strength1 < strength2 ? -1 : 1;
    }

    // Caso 2: Solo una es triunfo → gana el triunfo
    if (card1.suit === trumpSuit) return -1;
    if (card2.suit === trumpSuit) return 1;

    // Caso 3: Ninguna es triunfo
    // Caso 3a: Ambas son del palo de salida → gana la más alta
    if (card1.suit === leadSuit && card2.suit === leadSuit) {
        return strength1 < strength2 ? -1 : 1;
    }

    // Caso 3b: Solo una es del palo de salida → gana esa
    if (card1.suit === leadSuit) return -1;
    if (card2.suit === leadSuit) return 1;

    // Caso 3c: Ninguna es del palo de salida ni triunfo → gana la primera (no debería pasar en juego correcto)
    return -1;
}

/**
 * Determina el ganador de una baza
 * @param {Array<{card: Card, playerIndex: number}>} trick - Cartas de la baza con índice de jugador
 * @param {string} trumpSuit - Palo de triunfo
 * @param {number} deckSize - Tamaño de la baraja
 * @returns {{winner: number, winningCard: Card}} Índice del ganador y carta ganadora
 */
export function determineTrickWinner(trick, trumpSuit, deckSize = 40) {
    if (trick.length === 0) {
        throw new Error('La baza está vacía');
    }

    const leadSuit = trick[0].card.suit;
    let winnerIndex = 0;
    let winningCard = trick[0].card;

    for (let i = 1; i < trick.length; i++) {
        const result = compareCards(winningCard, trick[i].card, leadSuit, trumpSuit, deckSize);
        if (result > 0) {
            // La carta actual gana
            winnerIndex = i;
            winningCard = trick[i].card;
        }
    }

    return {
        winner: trick[winnerIndex].playerIndex,
        winningCard
    };
}

// === FUNCIONES DE VALIDACIÓN ===

/**
 * Verifica si un jugador puede jugar una carta específica
 * @param {Card} cardToPlay - Carta que quiere jugar
 * @param {Card[]} hand - Mano del jugador
 * @param {string|null} leadSuit - Palo de salida (null si es el primero)
 * @param {string} trumpSuit - Palo de triunfo
 * @returns {{valid: boolean, reason?: string}}
 */
export function validatePlay(cardToPlay, hand, leadSuit, trumpSuit) {
    // Si no hay palo de salida (eres el primero), cualquier carta es válida
    if (!leadSuit) {
        return { valid: true };
    }

    // Verificar si tiene cartas del palo de salida
    const hasLeadSuit = hand.some(c => c.suit === leadSuit);

    if (hasLeadSuit) {
        // DEBE jugar el palo de salida
        if (cardToPlay.suit === leadSuit) {
            return { valid: true };
        }
        return {
            valid: false,
            reason: `Debes jugar ${leadSuit} porque tienes cartas de ese palo`
        };
    }

    // No tiene el palo de salida - verificar si tiene triunfo
    const hasTrump = hand.some(c => c.suit === trumpSuit);

    if (hasTrump) {
        // DEBE jugar triunfo
        if (cardToPlay.suit === trumpSuit) {
            return { valid: true };
        }
        return {
            valid: false,
            reason: `Debes jugar ${trumpSuit} (triunfo) porque no tienes ${leadSuit}`
        };
    }

    // No tiene ni palo de salida ni triunfo - puede jugar cualquier carta
    return { valid: true };
}

/**
 * Obtiene las cartas que un jugador puede jugar legalmente
 * @param {Card[]} hand - Mano del jugador
 * @param {string|null} leadSuit - Palo de salida
 * @param {string} trumpSuit - Palo de triunfo
 * @returns {Card[]} Cartas legales
 */
export function getLegalPlays(hand, leadSuit, trumpSuit) {
    // Si no hay palo de salida, todas las cartas son legales
    if (!leadSuit) {
        return [...hand];
    }

    // Buscar cartas del palo de salida
    const leadSuitCards = hand.filter(c => c.suit === leadSuit);
    if (leadSuitCards.length > 0) {
        return leadSuitCards;
    }

    // Buscar triunfos
    const trumpCards = hand.filter(c => c.suit === trumpSuit);
    if (trumpCards.length > 0) {
        return trumpCards;
    }

    // Sin restricciones
    return [...hand];
}

// === FUNCIONES DE UTILIDAD ===

/**
 * Obtiene el nombre legible de una carta
 * @param {Card} card - Carta
 * @returns {string} Nombre (ej: "As de Oros", "Rey de Espadas")
 */
export function getCardName(card) {
    const valueNames = {
        1: 'As',
        2: 'Dos',
        3: 'Tres',
        4: 'Cuatro',
        5: 'Cinco',
        6: 'Seis',
        7: 'Siete',
        8: 'Ocho',
        9: 'Nueve',
        10: 'Sota',
        11: 'Caballo',
        12: 'Rey'
    };

    const suitNames = {
        oros: 'Oros',
        copas: 'Copas',
        espadas: 'Espadas',
        bastos: 'Bastos'
    };

    return `${valueNames[card.value]} de ${suitNames[card.suit]}`;
}

/**
 * Obtiene el emoji representativo de una carta
 * @param {Card} card - Carta
 * @returns {string} Emoji del palo
 */
export function getCardEmoji(card) {
    return SUIT_EMOJIS[card.suit] || '🃏';
}

/**
 * Ordena una mano por palo y luego por fuerza
 * @param {Card[]} hand - Mano a ordenar
 * @param {number} deckSize - Tamaño de la baraja
 * @returns {Card[]} Mano ordenada
 */
export function sortHand(hand, deckSize = 40) {
    return [...hand].sort((a, b) => {
        // Primero por palo (orden: oros, copas, espadas, bastos)
        const suitDiff = SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit);
        if (suitDiff !== 0) return suitDiff;

        // Luego por fuerza (más fuerte primero)
        return getCardStrength(a, deckSize) - getCardStrength(b, deckSize);
    });
}

/**
 * Cuenta cuántas cartas de cada palo hay en una mano
 * @param {Card[]} hand - Mano
 * @returns {Object} Conteo por palo
 */
export function countSuits(hand) {
    const counts = { oros: 0, copas: 0, espadas: 0, bastos: 0 };
    for (const card of hand) {
        counts[card.suit]++;
    }
    return counts;
}
