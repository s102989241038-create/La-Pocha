/* PROFILE-SCREEN.JS
   Renders the profile screen with dynamic data
   Fixes: season timer, achievement counter, stats empty state
*/

import { $, $$ } from '../utils.js';
import { getCurrentSeason, SEASON_TYPES } from '../domain/metagame/seasons.js';
import { getUnlockedAchievements, ACHIEVEMENTS } from '../domain/achievements.js';
import { showScreen } from './core.js';

/**
 * Main entry point - renders all profile screen sections
 */
export function renderProfileScreen() {
    console.log('🎭 Rendering profile screen...');
    renderSeasonInfo();
    renderAchievementCounter();
    renderStatsSection();
    setupProfileEventListeners();
}

/**
 * Fix: Render correct season end date
 */
export function renderSeasonInfo() {
    const season = getCurrentSeason(SEASON_TYPES.MONTHLY);
    const now = Date.now();
    const daysLeft = Math.ceil((season.end - now) / (1000 * 60 * 60 * 24));

    const timerEl = $('#xp-timer');
    if (timerEl) {
        timerEl.textContent = `Termina en ${daysLeft} día${daysLeft !== 1 ? 's' : ''}`;
    }

    // Also update XP info if available from localStorage
    const seasonData = JSON.parse(localStorage.getItem('pochaSeasonData') || '{}');
    const currentXP = seasonData.xp || 0;
    const maxXP = 1000; // Could be dynamic based on level

    const xpCurrentEl = $('#xp-current');
    if (xpCurrentEl) {
        xpCurrentEl.textContent = `XP: ${currentXP} / ${maxXP}`;
    }

    const xpFillEl = $('#xp-progress-fill');
    if (xpFillEl) {
        const percent = Math.min(100, (currentXP / maxXP) * 100);
        xpFillEl.style.width = `${percent}%`;
    }
}

/**
 * Fix: Show correct achievement count from localStorage
 */
export function renderAchievementCounter() {
    const unlocked = getUnlockedAchievements();
    const total = ACHIEVEMENTS.length;

    // Update counter numbers
    const unlockedEl = $('#achievements-unlocked');
    const totalEl = $('#achievements-total');
    const percentEl = $('#achievements-percent');

    if (unlockedEl) unlockedEl.textContent = unlocked.length;
    if (totalEl) totalEl.textContent = total;
    if (percentEl) {
        const percent = Math.round((unlocked.length / total) * 100);
        percentEl.textContent = `${percent}%`;
    }

    // Update progress ring SVG
    const ringEl = $('#achievements-ring');
    if (ringEl) {
        const circumference = 264; // 2 * PI * 42 (radius)
        const percent = (unlocked.length / total) * 100;
        const offset = circumference - (circumference * percent / 100);
        ringEl.style.strokeDashoffset = offset;
    }
}

/**
 * Fix: Empty state with motivational CTA
 */
export function renderStatsSection() {
    const container = $('#profile-key-stats-content');
    if (!container) return;

    const history = JSON.parse(localStorage.getItem('pochaGameHistory') || '[]');
    const finishedGames = history.filter(g => g.isFinished);

    if (finishedGames.length === 0) {
        // Show empty state with CTA
        container.innerHTML = `
            <div class="empty-state-profile">
                <div class="empty-icon">🎮</div>
                <h4>¡Empieza tu leyenda!</h4>
                <p>Juega tu primera partida para ver estadísticas increíbles aquí</p>
                <button class="btn-primary" data-action="setup-game" data-mode="normal">
                    <span>🃏</span> Jugar Ahora
                </button>
            </div>
        `;
    } else {
        // Calculate and show real stats
        renderStatsWithGames(finishedGames, container);
    }
}

/**
 * Render stats when games exist
 */
function renderStatsWithGames(games, container) {
    // CRITICAL: Validate we have actual game data
    const totalGames = games.length;

    if (totalGames === 0) {
        // Fallback - should never happen but prevents empty stats
        console.warn('renderStatsWithGames called with no games');
        container.innerHTML = `
            <div class="empty-state-profile">
                <div class="empty-icon">🎮</div>
                <h4>¡Empieza tu leyenda!</h4>
                <p>Juega tu primera partida para ver estadísticas increíbles aquí</p>
                <button class="btn-primary" data-action="setup-game" data-mode="normal">
                    <span>🃏</span> Jugar Ahora
                </button>
            </div>
        `;
        return;
    }

    // Calculate basic stats from ACTUAL finished games
    let totalWins = 0;
    let totalScore = 0;
    let bestScore = -Infinity;

    games.forEach(game => {
        if (!game.finalScores || !game.players) return;

        // Assuming player is always first (or find by name in future)
        const playerScore = game.finalScores[0] || 0;
        totalScore += playerScore;
        bestScore = Math.max(bestScore, playerScore);

        // Check if won
        const maxScore = Math.max(...game.finalScores);
        if (playerScore === maxScore) totalWins++;
    });

    const avgScore = Math.round(totalScore / totalGames);
    const winRate = Math.round((totalWins / totalGames) * 100);

    container.innerHTML = `
        <div class="stat-item">
            <div class="stat-icon">🎮</div>
            <div class="stat-info">
                <span class="stat-value">${totalGames}</span>
                <span class="stat-label">Partidas</span>
            </div>
        </div>
        <div class="stat-item">
            <div class="stat-icon">🏆</div>
            <div class="stat-info">
                <span class="stat-value">${totalWins}</span>
                <span class="stat-label">Victorias</span>
            </div>
        </div>
        <div class="stat-item">
            <div class="stat-icon">📊</div>
            <div class="stat-info">
                <span class="stat-value">${winRate}%</span>
                <span class="stat-label">% Victoria</span>
            </div>
        </div>
        <div class="stat-item">
            <div class="stat-icon">⭐</div>
            <div class="stat-info">
                <span class="stat-value">${bestScore}</span>
                <span class="stat-label">Mejor</span>
            </div>
        </div>
    `;
}

/**
 * Setup event listeners for profile buttons
 */
function setupProfileEventListeners() {
    // Event delegation is already handled by InputController
    // This function can be used for future profile-specific listeners
    console.log('✅ Profile event listeners ready');
}
