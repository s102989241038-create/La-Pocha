/* HISTORY-EMPTY-STATE.JS
   Empty state component for history screen
*/

import { $ } from '../utils.js';

/**
 * Renders empty state when no games have been played
 */
export function renderHistoryEmptyState() {
    const container = $('#history-list');

    if (!container) {
        console.warn('History container not found');
        return;
    }

    container.innerHTML = `
        <div class="empty-state-history">
            <div class="empty-icon">📜</div>
            <h3>Tu historia comienza aquí</h3>
            <p>Las partidas que juegues se guardarán automáticamente</p>
            <p class="empty-tip">💡 Podrás ver estadísticas, gráficos y revivir tus mejores momentos</p>
            <button class="btn-primary btn-large" data-action="setup-game" data-mode="normal">
                <span>🎮</span> Jugar Primera Partida
            </button>
        </div>
    `;
}

/**
 * Checks if history should show empty state
 */
export function shouldShowEmptyState() {
    try {
        const history = JSON.parse(localStorage.getItem('pochaGameHistory') || '[]');
        const finishedGames = history.filter(g => g.isFinished);
        return finishedGames.length === 0;
    } catch (e) {
        console.error('Error checking history:', e);
        return true;
    }
}
