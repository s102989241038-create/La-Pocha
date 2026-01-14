/* UI-EMPTY-STATES.JS - Componentes para estados vacíos */

import { $ } from '../utils.js';
import { t } from '../infrastructure/i18n.js';

/**
 * Crea un componente de estado vacío con mensaje humano y acción
 * @param {Object} options - Opciones del estado vacío
 * @param {string} options.title - Título del mensaje
 * @param {string} options.message - Mensaje descriptivo
 * @param {string} options.actionText - Texto del botón de acción
 * @param {Function} options.onAction - Función a ejecutar al hacer clic en la acción
 * @param {string} options.icon - Icono opcional (emoji)
 * @returns {HTMLElement} Elemento DOM del componente
 */
export function createEmptyState({ title, message, actionText, onAction, icon = '📭' }) {
    const container = document.createElement('div');
    container.className = 'empty-state glass-panel';

    container.innerHTML = `
        <div class="empty-state-icon">${icon}</div>
        <h3 class="empty-state-title">${title}</h3>
        <p class="empty-state-message">${message}</p>
        ${actionText ? `<button class="empty-state-action btn-primary mt-3" data-empty-action="true">${actionText}</button>` : ''}
    `;

    // Añadir listener al botón si existe
    if (actionText && onAction) {
        const actionBtn = container.querySelector('[data-empty-action="true"]');
        if (actionBtn) {
            actionBtn.addEventListener('click', onAction);
        }
    }

    return container;
}

/**
 * Renderiza un estado vacío en un contenedor
 * @param {string|HTMLElement} container - Selector o elemento del contenedor
 * @param {Object} options - Opciones del estado vacío (ver createEmptyState)
 */
export function renderEmptyState(container, options) {
    const el = typeof container === 'string' ? $(container) : container;
    if (!el) return;

    const emptyStateEl = createEmptyState(options);
    el.innerHTML = '';
    el.appendChild(emptyStateEl);
}

/**
 * Estados vacíos predefinidos para diferentes pantallas
 */
export const EMPTY_STATES = {
    history: {
        title: t('empty_history_title'),
        message: t('empty_history_message'),
        actionText: t('empty_history_action'),
        icon: '📜',
        onAction: () => {
            // Navegar a nueva partida
            const newGameBtn = $('#new-game-btn');
            if (newGameBtn) {
                newGameBtn.click();
            } else {
                // Fallback: mostrar menú principal
                import('./core.js').then(({ showScreen }) => {
                    showScreen('menu');
                });
            }
        }
    },
    stats: {
        title: t('empty_stats_title'),
        message: t('empty_stats_message'),
        actionText: t('empty_stats_action'),
        icon: '📊',
        onAction: () => {
            const newGameBtn = $('#new-game-btn');
            if (newGameBtn) {
                newGameBtn.click();
            } else {
                import('./core.js').then(({ showScreen }) => {
                    showScreen('menu');
                });
            }
        }
    },
    achievements: {
        title: t('empty_achievements_title'),
        message: t('empty_achievements_message'),
        actionText: t('empty_achievements_action'),
        icon: '🏆',
        onAction: () => {
            import('./core.js').then(({ showScreen }) => {
                showScreen('achievements-menu');
            });
        }
    },
    profile: {
        title: t('empty_profile_title'),
        message: t('empty_profile_message'),
        actionText: t('empty_profile_action'),
        icon: '👤',
        onAction: () => {
            const newGameBtn = $('#new-game-btn');
            if (newGameBtn) {
                newGameBtn.click();
            } else {
                import('./core.js').then(({ showScreen }) => {
                    showScreen('menu');
                });
            }
        }
    },
    rounds: {
        title: t('empty_rounds_title'),
        message: t('empty_rounds_message'),
        actionText: t('empty_rounds_action'),
        icon: '🃏',
        onAction: () => {
            // Continuar con la partida actual
            import('./core.js').then(({ showScreen }) => {
                showScreen('game');
            });
        }
    }
};








