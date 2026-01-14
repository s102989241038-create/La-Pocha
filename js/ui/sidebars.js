/* UI-SIDEBARS.JS - Columnas laterales con información contextual */

import { $, $$ } from '../utils.js';
import { state } from '../state/game-state.js';
import { t } from '../infrastructure/i18n.js';
import { renderPlayerName } from './core.js';

/**
 * Crea o actualiza las columnas laterales para pantallas grandes
 * @param {string} screenId - ID de la pantalla actual
 */
export function updateSidebars(screenId) {
    // Solo en pantallas grandes (1024px+)
    if (window.innerWidth < 1024) {
        removeSidebars();
        return;
    }

    // Solo para pantallas que necesitan sidebars
    const screensWithSidebars = ['game', 'final-results', 'history-menu'];
    if (!screensWithSidebars.includes(screenId)) {
        removeSidebars();
        return;
    }

    const screen = $(`#${screenId}`);
    if (!screen) return;

    // Crear sidebars si no existen
    let sidebarLeft = screen.querySelector('.screen-sidebar-left');
    let sidebarRight = screen.querySelector('.screen-sidebar-right');

    if (!sidebarLeft) {
        sidebarLeft = document.createElement('div');
        sidebarLeft.className = 'screen-sidebar-left';
        screen.insertBefore(sidebarLeft, screen.firstChild);
    }

    if (!sidebarRight) {
        sidebarRight = document.createElement('div');
        sidebarRight.className = 'screen-sidebar-right';
        screen.appendChild(sidebarRight);
    }

    // Poblar sidebars según la pantalla
    switch (screenId) {
        case 'game':
            populateGameSidebars(sidebarLeft, sidebarRight);
            break;
        case 'final-results':
            populateFinalResultsSidebars(sidebarLeft, sidebarRight);
            break;
        case 'history-menu':
            populateHistorySidebars(sidebarLeft, sidebarRight);
            break;
    }
}

/**
 * Pobla las sidebars de la pantalla de juego
 */
function populateGameSidebars(left, right) {
    // Sidebar izquierda: Historial de rondas compacto
    if (state.gameHistory && state.gameHistory.length > 0) {
        const recentRounds = state.gameHistory.slice(-5).reverse();
        let historyHTML = '<div class="glass-panel"><h3>📜 Últimas Rondas</h3>';

        recentRounds.forEach((round, idx) => {
            const roundNum = state.gameHistory.length - idx;
            historyHTML += `
                <div style="padding: 0.5rem 0; border-bottom: 1px solid var(--glass-border);">
                    <div style="font-weight: 600; font-size: 0.85rem; margin-bottom: 0.25rem;">
                        R${roundNum} (${round.cards} 🃏)
                    </div>
                    <div style="font-size: 0.75rem; color: var(--text-sec);">
                        ${state.players.map((p, i) =>
                `${p.name}: ${round.pts[i] >= 0 ? '+' : ''}${round.pts[i]}`
            ).join(', ')}
                    </div>
                </div>
            `;
        });

        historyHTML += '</div>';
        left.innerHTML = historyHTML;
    } else {
        left.innerHTML = '<div class="glass-panel"><p style="font-size: 0.85rem; color: var(--text-sec); text-align: center;">Aún no hay rondas</p></div>';
    }

    // Sidebar derecha: Estadísticas rápidas
    if (state.players && state.players.length > 0 && state.scores) {
        const sortedPlayers = state.players.map((p, i) => ({
            name: p.name,
            score: state.scores[i] || 0,
            index: i
        })).sort((a, b) => b.score - a.score);

        let statsHTML = '<div class="glass-panel"><h3>📊 Clasificación</h3>';

        sortedPlayers.forEach((player, idx) => {
            const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}°`;
            statsHTML += `
                <div style="padding: 0.4rem 0; border-bottom: 1px solid var(--glass-border); display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 0.8rem;">${medal} ${player.name}</span>
                    <span style="font-weight: 600; font-size: 0.85rem; color: var(--gold);">${Math.round(player.score)}</span>
                </div>
            `;
        });

        statsHTML += '</div>';
        right.innerHTML = statsHTML;
    } else {
        right.innerHTML = '<div class="glass-panel"><p style="font-size: 0.85rem; color: var(--text-sec); text-align: center;">Sin datos</p></div>';
    }
}

/**
 * Pobla las sidebars de la pantalla de resultados finales
 */
function populateFinalResultsSidebars(left, right) {
    // Sidebar izquierda: Resumen de la partida y estadísticas rápidas
    if (state.gameHistory && state.gameHistory.length > 0) {
        let summaryHTML = '<div class="glass-panel"><h3>📋 Resumen</h3>';
        summaryHTML += `<div style="font-size: 0.85rem; margin-bottom: 0.5rem;"><strong>Rondas:</strong> ${state.gameHistory.length}</div>`;
        summaryHTML += `<div style="font-size: 0.85rem; margin-bottom: 0.5rem;"><strong>Baraja:</strong> ${state.deck} cartas</div>`;
        summaryHTML += `<div style="font-size: 0.85rem; margin-bottom: 1rem;"><strong>Jugadores:</strong> ${state.players.length}</div>`;

        // Añadir estadísticas rápidas si están disponibles
        if (state.scores && state.players) {
            const sortedPlayers = state.players.map((p, i) => ({
                name: p.name,
                score: state.scores[i] || 0,
                index: i
            })).sort((a, b) => b.score - a.score);

            summaryHTML += '<div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--glass-border);"><h4 style="font-size: 0.9rem; margin-bottom: 0.5rem;">📊 Clasificación</h4>';
            sortedPlayers.slice(0, 4).forEach((player, idx) => {
                const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}°`;
                summaryHTML += `
                    <div style="padding: 0.4rem 0; border-bottom: 1px solid var(--glass-border); display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem;">
                        <span>${medal} ${player.name}</span>
                        <span style="font-weight: 600; color: var(--gold);">${Math.round(player.score)}</span>
                    </div>
                `;
            });
            summaryHTML += '</div>';
        }

        summaryHTML += '</div>';
        left.innerHTML = summaryHTML;
    } else {
        left.innerHTML = '';
    }

    // Sidebar derecha: Logros y highlights
    let rightHTML = '<div class="glass-panel"><h3>🏆 Logros</h3>';

    // Intentar mostrar logros desbloqueados
    import('../domain/achievements.js').then(({ getImportantAchievements }) => {
        const achievements = getImportantAchievements();
        const completed = achievements.filter(a => a.completed);
        const inProgress = achievements.filter(a => !a.completed && a.progress);

        if (completed.length > 0) {
            rightHTML += '<div style="margin-bottom: 1rem;">';
            completed.slice(0, 3).forEach(ach => {
                rightHTML += `<div style="font-size: 0.8rem; padding: 0.4rem 0; border-bottom: 1px solid var(--glass-border);">${ach.icon} ${ach.title}</div>`;
            });
            rightHTML += '</div>';
        }

        if (inProgress.length > 0) {
            rightHTML += '<div style="margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--glass-border);"><h4 style="font-size: 0.9rem; margin-bottom: 0.5rem;">En progreso</h4>';
            inProgress.slice(0, 2).forEach(ach => {
                if (ach.progress) {
                    rightHTML += `<div style="font-size: 0.75rem; padding: 0.3rem 0; color: var(--text-sec);">${ach.icon} ${ach.progress.current}/${ach.progress.target}</div>`;
                }
            });
            rightHTML += '</div>';
        }

        if (completed.length === 0 && inProgress.length === 0) {
            rightHTML += '<p style="font-size: 0.85rem; color: var(--text-sec); text-align: center; margin-top: 0.5rem;">Sin logros nuevos</p>';
        }

        rightHTML += '</div>';
        right.innerHTML = rightHTML;
    }).catch(() => {
        right.innerHTML = '<div class="glass-panel"><h3>🏆 Logros</h3><p style="font-size: 0.85rem; color: var(--text-sec); text-align: center;">Sin logros nuevos</p></div>';
    });
}

/**
 * Pobla las sidebars de la pantalla de historial
 */
function populateHistorySidebars(left, right) {
    // Sidebar izquierda: Estadísticas globales rápidas
    left.innerHTML = '<div class="glass-panel"><h3>📊 Estadísticas</h3><p style="font-size: 0.85rem; color: var(--text-sec); text-align: center;">Ver estadísticas completas en el menú</p></div>';

    // Sidebar derecha: Partidas recientes
    right.innerHTML = '<div class="glass-panel"><h3>🕐 Recientes</h3><p style="font-size: 0.85rem; color: var(--text-sec); text-align: center;">Las partidas aparecen en el centro</p></div>';
}

/**
 * Elimina las sidebars cuando no son necesarias
 */
function removeSidebars() {
    $$('.screen-sidebar-left, .screen-sidebar-right').forEach(sidebar => {
        sidebar.remove();
    });
}








