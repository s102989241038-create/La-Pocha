/* SECTIONS/PLAYER-STANDINGS.JS
   Section component for displaying player standings.
   Receives state as props, uses pure components.
*/

import { ScoreCard } from '../components/ScoreDisplay.js';

/**
 * Create player standings section
 * @param {Object} props
 * @param {Array} props.players - Array of {name, color}
 * @param {Array} props.scores - Array of scores (indexed by player)
 * @param {number} props.currentDealer - Index of current dealer
 * @returns {HTMLDivElement}
 */
export function PlayerStandingsSection({ players, scores, currentDealer = null }) {
    const section = document.createElement('div');
    section.className = 'section standings-section';

    // Calculate rankings
    const rankings = players.map((player, index) => ({
        ...player,
        index,
        score: scores[index] || 0
    })).sort((a, b) => b.score - a.score);

    // Create header
    const header = document.createElement('h3');
    header.className = 'section-title';
    header.textContent = 'Clasificación';
    section.appendChild(header);

    // Create standings list
    const list = document.createElement('div');
    list.className = 'standings-list';

    rankings.forEach((player, rankIndex) => {
        const card = ScoreCard({
            playerName: player.name,
            playerColor: player.color,
            score: player.score,
            rank: rankIndex + 1,
            isLeader: rankIndex === 0 && player.score > 0
        });
        list.appendChild(card);
    });

    section.appendChild(list);
    return section;
}

/**
 * Create compact inline standings (for sidebar)
 */
export function CompactStandings({ players, scores }) {
    const container = document.createElement('div');
    container.className = 'compact-standings';

    players.forEach((player, index) => {
        const item = document.createElement('div');
        item.className = 'compact-standing-item';
        item.innerHTML = `
            <span class="player-name">${player.name}</span>
            <span class="player-score">${scores[index] || 0}</span>
        `;
        container.appendChild(item);
    });

    return container;
}
