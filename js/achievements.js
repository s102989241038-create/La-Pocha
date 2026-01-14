/* ACHIEVEMENTS.JS (UI Layer Wrapper)
   Re-exports domain logic + adds UI rendering and notification functions.
   Domain logic lives in ./domain/achievements.js
*/

import { state } from './state/game-state.js';
import { showToast } from './ui/core.js';
import { playConfetti, $ } from './utils.js';

// Re-export all domain logic (source of truth)
export {
    ACHIEVEMENT_TYPES,
    ACHIEVEMENT_REWARDS,
    ACHIEVEMENTS,
    getUnlockedAchievements,
    unlockAchievement,
    getAchievementProgress,
    getActiveRewards,
    IMPORTANT_ACHIEVEMENTS,
    getImportantAchievements,
    getPrimaryAchievementTitle,
    getActiveBadges,
    getActiveAchievementsForProfile
} from './domain/achievements.js';

// Import for local use
import {
    ACHIEVEMENTS,
    ACHIEVEMENT_REWARDS,
    getUnlockedAchievements,
    unlockAchievement,
    getAchievementProgress,
    checkAchievements as checkAchievementsDomain
} from './domain/achievements.js';

// ============================================
// UI FUNCTIONS (not in domain layer)
// ============================================

/**
 * Verifica logros y muestra notificaciones para nuevos logros
 * Wrapper de checkAchievements con notificaciones UI
 */
export function checkAchievements() {
    const newAchievements = checkAchievementsDomain();

    if (newAchievements.length > 0) {
        newAchievements.forEach(achievement => {
            showAchievementNotification(achievement);
        });
    }

    return newAchievements;
}

function showAchievementNotification(achievement) {
    playConfetti();

    const notification = document.createElement('div');
    notification.className = 'achievement-notification';
    const isHidden = achievement.hidden;
    notification.innerHTML = `
        <div class="achievement-notification-content ${isHidden ? 'achievement-hidden' : ''}">
            <div class="achievement-icon">${achievement.icon}</div>
            <div class="achievement-text">
                <div class="achievement-title">${isHidden ? '🔒 ¡Logro Oculto Desbloqueado!' : '¡Logro Desbloqueado!'}</div>
                <div class="achievement-name">${achievement.title}</div>
                <div class="achievement-desc">${achievement.narrative || achievement.description}</div>
                ${achievement.reward !== ACHIEVEMENT_REWARDS.NONE ? `
                    <div class="achievement-reward-badge">
                        ${achievement.reward === ACHIEVEMENT_REWARDS.AVATAR_FRAME ? '🎨 Marco de Avatar' : ''}
                        ${achievement.reward === ACHIEVEMENT_REWARDS.BADGE ? '🏅 Insignia' : ''}
                        ${achievement.reward === ACHIEVEMENT_REWARDS.TITLE ? '👑 Título' : ''}
                    </div>
                ` : ''}
            </div>
        </div>
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.classList.add('show');
    }, 100);

    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => notification.remove(), 500);
    }, 5000);
}

export function renderAchievementsScreen() {
    const unlocked = getUnlockedAchievements();
    const container = $('#achievements-list');
    if (!container) return;

    container.innerHTML = '';

    // Separar logros desbloqueados y bloqueados
    const unlockedAchievements = [];
    const lockedAchievements = [];

    ACHIEVEMENTS.forEach(achievement => {
        const isUnlocked = unlocked.includes(achievement.id);
        if (isUnlocked) {
            unlockedAchievements.push(achievement);
        } else {
            // Solo mostrar logros ocultos si están desbloqueados
            if (!achievement.hidden) {
                lockedAchievements.push(achievement);
            }
        }
    });

    // Renderizar logros desbloqueados primero
    unlockedAchievements.forEach(achievement => {
        container.appendChild(createAchievementCard(achievement, true));
    });

    // Renderizar logros bloqueados
    lockedAchievements.forEach(achievement => {
        container.appendChild(createAchievementCard(achievement, false));
    });
}

function createAchievementCard(achievement, isUnlocked) {
    const achievementEl = document.createElement('div');
    achievementEl.className = `achievement-card glass-panel ${isUnlocked ? 'unlocked' : 'locked'}`;

    // Calcular progreso si es progresivo
    let progressHtml = '';
    if (achievement.progress && !isUnlocked) {
        const progress = getAchievementProgress(achievement);
        if (progress) {
            progressHtml = `
                <div class="achievement-progress">
                    <div class="progress-bar-container">
                        <div class="progress-bar-fill" style="width: ${progress.percentage}%"></div>
                    </div>
                    <div class="progress-text">${progress.current}/${progress.target}</div>
                </div>
            `;
        }
    }

    const rewardBadge = isUnlocked && achievement.reward !== ACHIEVEMENT_REWARDS.NONE ? `
        <div class="achievement-reward-icon">
            ${achievement.reward === ACHIEVEMENT_REWARDS.AVATAR_FRAME ? '🎨' : ''}
            ${achievement.reward === ACHIEVEMENT_REWARDS.BADGE ? '🏅' : ''}
            ${achievement.reward === ACHIEVEMENT_REWARDS.TITLE ? '👑' : ''}
        </div>
    ` : '';

    achievementEl.innerHTML = `
        <div class="achievement-icon-large">${isUnlocked ? achievement.icon : (achievement.hidden ? '❓' : '🔒')}</div>
        <div class="achievement-info">
            <h3>${achievement.title}</h3>
            <p class="achievement-description">${achievement.description}</p>
            ${achievement.narrative && isUnlocked ? `<p class="achievement-narrative">${achievement.narrative}</p>` : ''}
            ${progressHtml}
        </div>
        ${isUnlocked ? '<div class="achievement-badge">✓</div>' : ''}
        ${rewardBadge}
    `;

    return achievementEl;
}