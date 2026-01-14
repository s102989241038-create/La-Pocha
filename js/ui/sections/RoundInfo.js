/* SECTIONS/ROUND-INFO.JS
   Section component for displaying current round information.
   Receives state as props, no direct state access.
*/

import { PlayerAvatar } from '../components/PlayerAvatar.js';

/**
 * Create round info header
 * @param {Object} props
 * @param {number} props.round - Current round number
 * @param {number} props.cards - Cards in current round
 * @param {number} props.maxRounds - Total rounds in game
 * @param {Object} props.dealer - {name, color} of current dealer
 * @param {string} props.gameMode - 'normal' | 'rapid'
 * @returns {HTMLDivElement}
 */
export function RoundInfoSection({ round, cards, maxRounds, dealer, gameMode = 'normal' }) {
    const section = document.createElement('div');
    section.className = 'section round-info-section';

    const progress = maxRounds > 0 ? Math.round((round / maxRounds) * 100) : 0;

    section.innerHTML = `
        <div class="round-info-header">
            <div class="round-number">
                <span class="label">Ronda</span>
                <span class="value">${round}</span>
                ${maxRounds > 0 ? `<span class="total">/ ${maxRounds}</span>` : ''}
            </div>
            <div class="cards-info">
                <span class="cards-icon">🃏</span>
                <span class="cards-count">${cards}</span>
            </div>
        </div>
        <div class="round-progress">
            <div class="progress-bar" style="width: ${progress}%"></div>
        </div>
        ${gameMode === 'rapid' ? '<span class="mode-badge">⚡ Rápida</span>' : ''}
    `;

    // Add dealer info
    if (dealer) {
        const dealerSection = document.createElement('div');
        dealerSection.className = 'dealer-info';
        dealerSection.innerHTML = '<span class="dealer-label">Reparte:</span>';
        dealerSection.appendChild(
            PlayerAvatar.create({
                name: dealer.name,
                color: dealer.color,
                isDealer: true,
                size: 'small'
            })
        );
        section.appendChild(dealerSection);
    }

    return section;
}

/**
 * Create a compact round indicator
 */
export function RoundBadge({ round, cards }) {
    const badge = document.createElement('span');
    badge.className = 'round-badge';
    badge.innerHTML = `R${round} · ${cards}🃏`;
    return badge;
}
