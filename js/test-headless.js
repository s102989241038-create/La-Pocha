import { initGame, startRound, setPlayers, setDeck, setScoringRules, setBid, setTempMade } from './state/actions.js';
import { dispatch, getState, subscribe } from './state/store.js';
import { nextRound, finishRound, startGame, finalizeGame } from './core/GameLoop.js';
import { getValidDecks, calculateRoundPoints } from './domain/game-logic.js';

console.log("--- Starting Headless Game Test ---");

// Mock document/window for Node environment if needed (rough polyfill)
if (typeof global !== 'undefined') {
    global.document = undefined;
    global.window = undefined;
    global.localStorage = {
        _data: {},
        setItem: function (k, v) { this._data[k] = v; },
        getItem: function (k) { return this._data[k] || null; },
        removeItem: function (k) { delete this._data[k]; }
    };
}

// 1. Setup Game
console.log("1. Setting up game...");
const players = [{ name: "Alice" }, { name: "Bob" }];
dispatch(setPlayers(players));
dispatch(setDeck(40));
dispatch(setScoringRules({ hitBase: 10, hitPerTrick: 5, missPerTrick: -5 }));

// Initialize
dispatch(initGame({
    players: players,
    deck: 40,
    gameMode: "normal",
    scoringRules: { hitBase: 10, hitPerTrick: 5, missPerTrick: -5 },
    firstDealer: 0
}));

console.log("Game Initialized:", getState().game.round === 1);

// 2. Play Round 1 (1 card)
console.log("2. Playing Round 1...");
// Bids
dispatch(setBid(0, 1)); // Alice bids 1
dispatch(setBid(1, 0)); // Bob bids 0

// Play (Mocking tricks)
// Alice makes 1, Bob makes 0
dispatch(setTempMade([1, 0]));

// Finish Round
// Note: finishRound normally relies on UI state (oro). 
// Since we are headless, we assume oro is false (default in state) or set it.
finishRound(); // This will trigger calculate points, add history, update scores

const stateAfterR1 = getState().game;
console.log("Round 1 Score Alice:", stateAfterR1.scores[0]); // Should be 10 + 5*1 = 15
console.log("Round 1 Score Bob:", stateAfterR1.scores[1]);   // Should be 10 + 0 = 10
console.log("History length:", stateAfterR1.gameHistory.length);

// 3. Next Round
console.log("3. Advancing to Round 2...");
nextRound(); // Should increment round, deal cards (2 cards)

const stateR2 = getState().game;
console.log("Current Round:", stateR2.round);
console.log("Cards:", stateR2.cards); // Should be 2 if direction is 'up' (default?)
// Wait, direction defaults to 'down' in reducers? No, let's check.
// Reducer default: direction: 'down'.
// If direction is down, and cards=1, nextRound checks:
// if (direction === 'up') ...
// else { if (game.cards > 1) newCards--; }
// So if direction is 'down' (default) and cards=1, newCards remains 1? Or logic ends game?
// Logic: if (direction === 'down' && currentGame.cards === 1) endGame = true;
// But that check is in finishRound *after* the round.
// So round 1 ends. If direction is down, it ends?
// Let's set direction to 'up' for testing.
dispatch({ type: 'SET_GAME_DIRECTION', payload: 'up' });

// We need to re-init or force direction?
// Actually in `nextRound`, it reads `game.direction`.
// Let's try advancing again.

nextRound();
// Check state again
console.log("Round 3?");
console.log("Current Round:", getState().game.round);

console.log("--- Test Complete ---");
