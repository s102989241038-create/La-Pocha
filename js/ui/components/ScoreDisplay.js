/* COMPONENTS/SCORE-DISPLAY.JS
   Pure score display components.
   No game logic, just visual rendering.
*/

/**
 * Create a score card for a single player
 * @param {Object} props
 * @param {string} props.playerName
 * @param {string} props.playerColor
 * @param {number} props.score
 * @param {number} props.rank - Position (1 = first)
 * @param {boolean} props.isLeader
 * @param {number} props.delta - Score change from previous round
 * @returns {HTMLDivElement}
 */
export function ScoreCard({
    playerName,
    playerColor,
    score = 0,
    rank = null,
    isLeader = false,
    delta = null
}) {
    const card = document.createElement('div');
    card.className = `score-card ${isLeader ? 'score-card--leader' : ''}`;

    const rankDisplay = rank ? `#${rank}` : '';
    const deltaDisplay = delta !== null
        ? `<span class="score-delta ${delta >= 0 ? 'positive' : 'negative'}">${delta >= 0 ? '+' : ''}${delta}</span>`
        : '';

    card.innerHTML = `
        <div class="score-card-rank">${rankDisplay}</div>
        <div class="score-card-avatar" style="background: ${playerColor}">
            ${playerName.charAt(0).toUpperCase()}
        </div>
        <div class="score-card-info">
            <span class="score-card-name">${escapeHtml(playerName)}</span>
            <span class="score-card-score">${score} pts</span>
        </div>
        ${deltaDisplay}
        ${isLeader ? '<span class="score-card-crown">👑</span>' : ''}
    `;

    return card;
}

/**
 * Create a mini score indicator
 */
export function ScoreBadge({ score, variant = 'neutral' }) {
    const badge = document.createElement('span');
    badge.className = `score-badge score-badge--${variant}`;
    badge.textContent = score;
    return badge;
}

/**
 * Create a round result row
 */
export function RoundResultRow({ playerName, bid, made, points, isHit }) {
    const row = document.createElement('div');
    row.className = `round-result-row ${isHit ? 'hit' : 'miss'}`;

    row.innerHTML = `
        <span class="result-name">${escapeHtml(playerName)}</span>
        <span class="result-bid">${bid}</span>
        <span class="result-made">${made}</span>
        <span class="result-points ${points >= 0 ? 'positive' : 'negative'}">
            ${points >= 0 ? '+' : ''}${points}
        </span>
        <span class="result-icon">${isHit ? '✓' : '✕'}</span>
    `;

    return row;
}

// Helper
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
