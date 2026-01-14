/* SECTIONS/BIDDING-PANEL.JS
   Section component for the bidding phase.
   Receives state as props, emits events for user actions.
*/

import { Button } from '../components/Button.js';
import { PlayerAvatar } from '../components/PlayerAvatar.js';

/**
 * Create bidding panel for a player
 * @param {Object} props
 * @param {Object} props.player - {name, color, index}
 * @param {number} props.maxBid - Maximum possible bid (cards in round)
 * @param {number} props.currentBid - Current bid value (null if not set)
 * @param {number} props.forbiddenBid - Bid that's not allowed (for dealer)
 * @param {boolean} props.isActive - Is this player's turn
 * @param {boolean} props.isDealer - Is this the dealer
 * @param {Function} props.onBidChange - (newBid) => void
 * @param {Function} props.onConfirm - () => void
 * @returns {HTMLDivElement}
 */
export function BiddingPanel({
    player,
    maxBid,
    currentBid = null,
    forbiddenBid = null,
    isActive = false,
    isDealer = false,
    onBidChange = null,
    onConfirm = null
}) {
    const panel = document.createElement('div');
    panel.className = `section bidding-panel ${isActive ? 'bidding-panel--active' : ''}`;

    // Header with player info
    const header = document.createElement('div');
    header.className = 'bidding-header';
    header.appendChild(
        PlayerAvatar.create({
            name: player.name,
            color: player.color,
            isDealer,
            isActive,
            size: 'medium'
        })
    );
    panel.appendChild(header);

    // Bid buttons grid
    const bidGrid = document.createElement('div');
    bidGrid.className = 'bid-grid';

    for (let i = 0; i <= maxBid; i++) {
        const isForbidden = forbiddenBid !== null && i === forbiddenBid;
        const isSelected = currentBid === i;

        const button = Button({
            text: String(i),
            variant: isSelected ? 'primary' : 'secondary',
            disabled: isForbidden || !isActive,
            className: isForbidden ? 'bid-forbidden' : '',
            onClick: () => {
                if (onBidChange && !isForbidden) {
                    onBidChange(i);
                }
            }
        });

        if (isForbidden) {
            button.title = 'No permitido (suma igual a cartas)';
        }

        bidGrid.appendChild(button);
    }

    panel.appendChild(bidGrid);

    // Confirm button
    if (isActive && currentBid !== null) {
        const confirmBtn = Button({
            text: 'Confirmar',
            variant: 'primary',
            icon: '✓',
            onClick: onConfirm
        });
        confirmBtn.className += ' bid-confirm-btn';
        panel.appendChild(confirmBtn);
    }

    return panel;
}

/**
 * Create a summary of all bids
 */
export function BidsSummary({ players, bids, cards }) {
    const container = document.createElement('div');
    container.className = 'bids-summary';

    const totalBids = bids.reduce((sum, b) => sum + (b || 0), 0);
    const diff = totalBids - cards;

    container.innerHTML = `
        <div class="bids-list">
            ${players.map((p, i) => `
                <span class="bid-item">
                    <span class="bid-player">${p.name}</span>
                    <span class="bid-value">${bids[i] ?? '-'}</span>
                </span>
            `).join('')}
        </div>
        <div class="bids-total ${diff === 0 ? 'exact' : diff > 0 ? 'over' : 'under'}">
            Total: ${totalBids} / ${cards} cartas
            ${diff !== 0 ? `(${diff > 0 ? '+' : ''}${diff})` : ''}
        </div>
    `;

    return container;
}
