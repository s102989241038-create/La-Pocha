/**
 * @typedef {Object} Player
 * @property {string} name - Player's display name
 * @property {string} [id] - Optional unique identifier
 * @property {number} [score] - Current total score
 */

/**
 * @typedef {Object} ScoringRules
 * @property {number} hitBase - Points for hitting the bid
 * @property {number} hitTrick - Points per trick when hit
 * @property {number} missTrick - Points deducted per trick when missed
 * @property {boolean} [oroMultiplier] - Whether 'Oros' rounds count double
 */

/**
 * @typedef {Object} RoundHistory
 * @property {number} round - Round number (1-indexed)
 * @property {number} cards - Number of cards dealt
 * @property {number} deal - Index of the dealer
 * @property {string} dealer - Name of the dealer
 * @property {number[]} bids - Array of bids by player index
 * @property {number[]} made - Array of tricks made by player index
 * @property {number[]} pts - Array of points earned in this round
 * @property {boolean} [oro] - Whether this round was an 'Oros' round
 * @property {ScoringRules} scoringRules - Rules active during this round
 */

/**
 * @typedef {Object} GameState
 * @property {Player[]} players - List of players
 * @property {number} deck - Total cards in deck (40, 48, 52)
 * @property {string} gameMode - 'normal', 'rapid', etc.
 * @property {string} [rapidType] - Subtype for rapid mode
 * @property {ScoringRules} scoringRules - Global scoring rules
 * @property {number} round - Current round number
 * @property {number} cards - Current number of cards
 * @property {number} deal - Current dealer index
 * @property {string} direction - 'up' or 'down' (for normal mode)
 * @property {number[]} bids - Current round bids
 * @property {number[]} scores - Current total scores
 * @property {number[]} [tempMade] - Tricks made so far in current round (during play)
 * @property {RoundHistory[]} gameHistory - History of completed rounds
 * @property {string} [currentGameId] - Unique ID for persistence
 * @property {number} [elapsedTime] - Game duration in seconds
 * @property {boolean} [isFinished] - Whether game is over
 */

/**
 * @typedef {Object} BotMemory
 * @property {function(object, object): void} recordRound - Record round results
 * @property {function(): object} getReview - Get memory summary
 */

/**
 * @typedef {Object} Bot
 * @property {string} name
 * @property {string} id
 * @property {BotMemory} memory
 */
