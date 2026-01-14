/* SCREENS/GAME-SCREEN.JS
   Main game screen - coordinates sections and connects to store.
   This is an example screen showing the proper architecture pattern.
*/

import { getSlice, dispatch, subscribe } from '../../state/store.js';
import { setBid, setActiveBidder } from '../../state/actions.js';
import { RoundInfoSection } from '../sections/RoundInfo.js';
import { PlayerStandingsSection } from '../sections/PlayerStandings.js';
import { BiddingPanel, BidsSummary } from '../sections/BiddingPanel.js';

/**
 * Create and mount the game screen
 * @param {HTMLElement} container - Container element to mount into
 * @returns {Function} Cleanup function
 */
export function mountGameScreen(container) {
    if (!container) {
        console.error('GameScreen: No container provided');
        return () => { };
    }

    // Create screen structure
    const screen = document.createElement('div');
    screen.className = 'screen game-screen';
    screen.innerHTML = `
        <div class="game-screen-header" data-slot="header"></div>
        <div class="game-screen-main" data-slot="main"></div>
        <div class="game-screen-sidebar" data-slot="sidebar"></div>
    `;

    const slots = {
        header: screen.querySelector('[data-slot="header"]'),
        main: screen.querySelector('[data-slot="main"]'),
        sidebar: screen.querySelector('[data-slot="sidebar"]')
    };

    // State for memoization
    let prevProps = {
        header: null,
        main: null,
        sidebar: null
    };

    // Helper for shallow comparison
    const hasChanged = (prev, next) => {
        if (!prev && !next) return false;
        if (!prev || !next) return true;

        const keys = Object.keys(next);
        if (keys.length !== Object.keys(prev).length) return true;

        for (const key of keys) {
            if (next[key] !== prev[key]) return true;
        }
        return false;
    };

    // Render function (called on state changes)
    function render() {
        const { game } = { game: getSlice('game') };
        if (!game || game.players.length === 0) return;

        // --- HEADER ---
        const dealer = game.players[game.deal];
        const headerProps = {
            round: game.round,
            cards: game.cards,
            maxRounds: game.max * 2 - 1,
            dealerName: dealer ? dealer.name : null,
            dealerColor: dealer ? dealer.color : null,
            gameMode: game.gameMode
        };

        if (hasChanged(prevProps.header, headerProps)) {
            slots.header.innerHTML = '';
            slots.header.appendChild(
                RoundInfoSection({
                    round: game.round,
                    cards: game.cards,
                    maxRounds: game.max * 2 - 1,
                    dealer: dealer ? { name: dealer.name, color: dealer.color } : null,
                    gameMode: game.gameMode
                })
            );
            prevProps.header = headerProps;
        }

        // --- MAIN CONTENT ---
        const isBiddingPhase = game.bids.some(b => b === null);

        // Define main props based on phase to track changes
        // We include specific data that triggers re-renders
        let mainProps = {};

        if (isBiddingPhase) {
            const activeIndex = game.activeBidderIndex ?? 0;
            mainProps = {
                phase: 'bidding',
                activeIndex: activeIndex,
                currentBid: game.bids[activeIndex], // Re-render input if external change
                totalBidsSoFar: game.bids.filter(b => b !== null).length, // Update summary
            };
        } else {
            mainProps = {
                phase: 'results', // Or 'play'
                // Add properties here that should trigger results re-render
                // For now, simpler is better: if we leave bidding, we render results/table
                // In a full implementation, we'd track trick state here too
                lastUpdate: Date.now() // Force update for results for now as it's not fully optimized in this snippet request
            };
        }

        // Note regarding 'main': The original code re-created BiddingPanel every time.
        // For BiddingPanel, we really want to re-render when active player changes.
        // If we are typing (creating local input state), we don't want to re-render the whole panel 
        // unless the commit comes from outside. 
        // However, given the current architecture (likely controlled input via store or internal state), 
        // let's stick to the requested efficient re-render pattern.

        if (hasChanged(prevProps.main, mainProps)) {
            slots.main.innerHTML = '';

            if (isBiddingPhase) {
                const activeIndex = game.activeBidderIndex ?? 0;
                const activePlayer = game.players[activeIndex];

                if (activePlayer) {
                    slots.main.appendChild(
                        BiddingPanel({
                            player: {
                                name: activePlayer.name,
                                color: activePlayer.color,
                                index: activeIndex
                            },
                            maxBid: game.cards,
                            currentBid: game.bids[activeIndex],
                            forbiddenBid: calculateForbiddenBid(game, activeIndex),
                            isActive: true,
                            isDealer: activeIndex === game.deal,
                            onBidChange: (newBid) => {
                                dispatch(setBid(activeIndex, newBid));
                            },
                            onConfirm: () => {
                                // Move to next player
                                const next = (activeIndex + 1) % game.players.length;
                                dispatch(setActiveBidder(next));
                            }
                        })
                    );
                }

                // Bids summary
                slots.main.appendChild(
                    BidsSummary({
                        players: game.players,
                        bids: game.bids,
                        cards: game.cards
                    })
                );
            }
            // else { renderResults(...) } - Logic preserved from original (it was empty in else block)

            prevProps.main = mainProps;
        }

        // --- SIDEBAR ---
        const sidebarProps = {
            scoresHash: game.scores.join(','), // Simple hash for array change
            playersHash: game.players.map(p => p.name).join(','),
            dealer: game.deal
        };

        if (hasChanged(prevProps.sidebar, sidebarProps)) {
            slots.sidebar.innerHTML = '';
            slots.sidebar.appendChild(
                PlayerStandingsSection({
                    players: game.players,
                    scores: game.scores,
                    currentDealer: game.deal
                })
            );
            prevProps.sidebar = sidebarProps;
        }
    }

    // Subscribe to state changes
    const unsubscribe = subscribe(() => render());

    // Initial render
    render();

    // Mount
    container.appendChild(screen);

    // Return cleanup
    return () => {
        unsubscribe();
        screen.remove();
    };
}

// Helper function (could move to domain)
function calculateForbiddenBid(game, playerIndex) {
    if (playerIndex !== game.deal) return null;

    const totalBids = game.bids.reduce((sum, b, i) => {
        if (i === playerIndex) return sum;
        return sum + (b || 0);
    }, 0);

    const forbidden = game.cards - totalBids;
    return forbidden >= 0 && forbidden <= game.cards ? forbidden : null;
}
