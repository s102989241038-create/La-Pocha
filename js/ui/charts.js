/* UI-CHARTS.JS
   Gestión de gráficas, historial y Renderizado Stats.
   MEJORA: Scroll horizontal en móviles para gráficas densas.
*/

import { state, settings, globalStats, avatarColors } from '../state/game-state.js';
import { $, $$ } from '../utils.js';
import { t } from '../infrastructure/i18n.js';
import { renderPlayerName, toggleFullScreen, updateOracle, showToast, showScreen } from './core.js';
import { renderUltimateTeamCards } from './cards.js';
import { calculateGameStats, computeTotalScores } from '../domain/game-logic.js';
import { playConfetti } from '../utils.js';
import { showResults } from './results.js';
import { renderNemesisSection } from './nemesis-ui.js';
import { stopBackgroundMusic } from '../infrastructure/audio.js';

const neonColors = ['#00d2ff', '#ff0099', '#ffff00', '#00e676', '#ff9100', '#d500f9', '#ff1744', '#1de9b6'];

export function renderGlobalStatsTable() {
    const rankingDiv = $('#global-ranking-table');
    const recordsDiv = $('#global-records');
    if (!rankingDiv || !recordsDiv) return;

    const record = globalStats.records.highestScoreEver;
    recordsDiv.innerHTML = `
        <div class="record-card glass-panel text-center p-4">
            <h4 style="margin:0; opacity:0.8;">${t('record_score')}</h4>
            <p style="font-size:2.5em; color:var(--gold); text-shadow:0 0 10px var(--gold); margin:0.2rem 0; font-weight:bold;">${record.score}</p>
            <span class="player-name" style="font-weight:bold; font-size:1.2em;">${record.playerName}</span>
            <div style="font-size:0.8em; opacity:0.6;">${record.date ? new Date(record.date).toLocaleDateString() : '-'}</div>
        </div>`;

    const playersArray = Object.entries(globalStats.players).map(([name, stats]) => ({ name, ...stats }));

    if (playersArray.length === 0) {
        import('./empty-states.js').then(({ EMPTY_STATES, renderEmptyState }) => {
            renderEmptyState(rankingDiv, EMPTY_STATES.stats);
        });
        return;
    }

    playersArray.sort((a, b) => b.wins - a.wins || b.totalScore - a.totalScore);

    // Verificar tipo de usuario para mostrar estadísticas según nivel
    const userType = (() => {
        try {
            const history = JSON.parse(localStorage.getItem('pochaGameHistory') || '[]');
            const finishedGames = history.filter(g => g.isFinished === true);
            const count = finishedGames.length;
            return {
                isCasual: count < 5,
                isPro: count >= 15
            };
        } catch {
            return { isCasual: true, isPro: false };
        }
    })();

    const { isCasual, isPro } = userType;

    // Calcular highlights automáticos (solo para usuarios avanzados)
    const highlights = !isCasual ? calculateStatsHighlights(playersArray) : {};

    // Renderizar highlights antes de la tabla (solo para usuarios avanzados)
    let highlightsHTML = '';
    if (!isCasual && (highlights.bestGame || highlights.biggestNemesis)) {
        highlightsHTML = `
            <div class="stats-highlights glass-panel">
                <h3 class="highlights-title">📌 Highlights</h3>
                <div class="highlights-grid">
                    ${highlights.bestGame ? `
                        <div class="highlight-card">
                            <div class="highlight-icon">⭐</div>
                            <div class="highlight-content">
                                <div class="highlight-label">Tu mejor partida</div>
                                <div class="highlight-value">${highlights.bestGame.score} puntos</div>
                                <div class="highlight-meta">${highlights.bestGame.date ? new Date(highlights.bestGame.date).toLocaleDateString() : ''}</div>
                            </div>
                        </div>
                    ` : ''}
                    ${highlights.biggestNemesis ? `
                        <div class="highlight-card">
                            <div class="highlight-icon">💀</div>
                            <div class="highlight-content">
                                <div class="highlight-label">Jugador que más te gana</div>
                                <div class="highlight-value">${highlights.biggestNemesis.name}</div>
                                <div class="highlight-meta">${highlights.biggestNemesis.wins} victorias sobre ti</div>
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }

    // Columnas adicionales para usuarios pro
    const proColumns = isPro ? `
                <th>%V <span class="stat-tooltip" title="Porcentaje de victorias">?</span></th>
                <th>Avg <span class="stat-tooltip" title="Promedio de puntos por partida">?</span></th>
    ` : '';

    let tableHTML = `<table class="final-table" style="width:100%">
        <thead>
            <tr>
                <th>#</th>
                <th>${t('player')}</th>
                <th>🏆 <span class="stat-tooltip" title="Victorias totales">?</span></th>
                <th>🎮 <span class="stat-tooltip" title="Partidas jugadas">?</span></th>
                <th>Pts <span class="stat-tooltip" title="Puntos totales acumulados">?</span></th>
                <th>Max <span class="stat-tooltip" title="Mejor puntuación en una partida">?</span>${proColumns}
            </tr>
        </thead>
        <tbody>`;

    // Calcular promedios para comparativas (solo para usuarios avanzados)
    const avgWins = !isCasual ? playersArray.reduce((sum, p) => sum + (p.wins || 0), 0) / playersArray.length : 0;
    const avgGames = !isCasual ? playersArray.reduce((sum, p) => sum + (p.gamesPlayed || 0), 0) / playersArray.length : 0;
    const avgScore = !isCasual ? playersArray.reduce((sum, p) => sum + (p.totalScore || 0), 0) / playersArray.length : 0;

    playersArray.forEach((p, index) => {
        let medal = '';
        if (index === 0) medal = '🥇'; else if (index === 1) medal = '🥈'; else if (index === 2) medal = '🥉';

        // Comparativas vs media (solo mostrar badges para usuarios avanzados)
        const winsVsAvg = !isCasual ? (p.wins > avgWins ? '+' : p.wins < avgWins ? '-' : '=') : '';
        const gamesVsAvg = !isCasual ? (p.gamesPlayed > avgGames ? '+' : p.gamesPlayed < avgGames ? '-' : '=') : '';
        const scoreVsAvg = !isCasual ? (p.totalScore > avgScore ? '+' : p.totalScore < avgScore ? '-' : '=') : '';

        const winsBadge = !isCasual && winsVsAvg ? `<span class="comparison-badge ${winsVsAvg === '+' ? 'above-avg' : winsVsAvg === '-' ? 'below-avg' : ''}" title="vs Media: ${winsVsAvg === '+' ? 'Arriba' : winsVsAvg === '-' ? 'Abajo' : 'Igual'}">${winsVsAvg}</span>` : '';
        const gamesBadge = !isCasual && gamesVsAvg ? `<span class="comparison-badge ${gamesVsAvg === '+' ? 'above-avg' : gamesVsAvg === '-' ? 'below-avg' : ''}" title="vs Media: ${gamesVsAvg === '+' ? 'Arriba' : gamesVsAvg === '-' ? 'Abajo' : 'Igual'}">${gamesVsAvg}</span>` : '';
        const scoreBadge = !isCasual && scoreVsAvg ? `<span class="comparison-badge ${scoreVsAvg === '+' ? 'above-avg' : scoreVsAvg === '-' ? 'below-avg' : ''}" title="vs Media: ${scoreVsAvg === '+' ? 'Arriba' : scoreVsAvg === '-' ? 'Abajo' : 'Igual'}">${scoreVsAvg}</span>` : '';

        // Estadísticas avanzadas para usuarios pro
        const winRate = isPro && p.gamesPlayed > 0 ? ((p.wins / p.gamesPlayed) * 100).toFixed(1) : '';
        const avgPoints = isPro && p.gamesPlayed > 0 ? (p.totalScore / p.gamesPlayed).toFixed(1) : '';
        const proStats = isPro ? `
                <td style="color:var(--primary); font-weight:bold;">${winRate}%</td>
                <td>${avgPoints}</td>
        ` : '';

        tableHTML += `
            <tr class="${index === 0 ? 'leader' : ''}">
                <td>${index + 1} ${medal}</td>
                <td style="font-weight:bold; text-align:left;">${p.name}</td>
                <td style="color:var(--gold); font-weight:bold;">
                    ${p.wins}${winsBadge}
                </td>
                <td>
                    ${p.gamesPlayed}${gamesBadge}
                </td>
                <td>
                    ${p.totalScore}${scoreBadge}
                </td>
                <td>${p.highestScore}</td>${proStats}
            </tr>`;
    });
    tableHTML += '</tbody></table>';
    rankingDiv.innerHTML = highlightsHTML + tableHTML;
}

/**
 * Calcula highlights automáticos de las estadísticas
 */
function calculateStatsHighlights(playersArray) {
    const highlights = {};

    // Obtener historial de partidas para encontrar mejor partida
    try {
        const history = JSON.parse(localStorage.getItem('pochaGameHistory') || '[]');
        const finishedGames = history.filter(g => g.isFinished && g.finalScores);

        if (finishedGames.length > 0) {
            // Encontrar mejor partida (mayor puntuación individual)
            let bestGame = null;
            let bestScore = -Infinity;
            let bestPlayerName = '';

            finishedGames.forEach(game => {
                if (game.finalScores && game.players) {
                    game.finalScores.forEach((score, idx) => {
                        if (score > bestScore) {
                            bestScore = score;
                            bestGame = game;
                            bestPlayerName = game.players[idx]?.name || '';
                        }
                    });
                }
            });

            if (bestGame && bestPlayerName) {
                highlights.bestGame = {
                    score: Math.round(bestScore),
                    date: bestGame.date,
                    player: bestPlayerName
                };
            }
        }
    } catch (e) {
        // Ignorar errores
    }

    // Encontrar jugador que más te gana
    // Analizar historial para ver quién gana más partidas
    try {
        const history = JSON.parse(localStorage.getItem('pochaGameHistory') || '[]');
        const finishedGames = history.filter(g => g.isFinished && g.winner);

        // Contar victorias de cada jugador
        const winCounts = {};
        finishedGames.forEach(game => {
            if (game.winner) {
                const winners = game.winner.split(',').map(w => w.trim());
                winners.forEach(winner => {
                    winCounts[winner] = (winCounts[winner] || 0) + 1;
                });
            }
        });

        // Encontrar el que más gana (excluyendo al usuario si está identificado)
        const sortedWinners = Object.entries(winCounts)
            .sort((a, b) => b[1] - a[1]);

        if (sortedWinners.length > 0 && sortedWinners[0][1] > 0) {
            // Si hay más de un jugador, mostrar el que más gana (puede ser el usuario o no)
            highlights.biggestNemesis = {
                name: sortedWinners[0][0],
                wins: sortedWinners[0][1]
            };
        }
    } catch (e) {
        // Fallback: usar el jugador con más victorias en stats globales
        if (playersArray.length > 1) {
            const sortedByWins = [...playersArray].sort((a, b) => (b.wins || 0) - (a.wins || 0));
            if (sortedByWins[0] && sortedByWins[0].wins > 0) {
                highlights.biggestNemesis = {
                    name: sortedByWins[0].name,
                    wins: sortedByWins[0].wins
                };
            }
        }
    }

    return highlights;
}

// --- GRÁFICAS CONFIGURACIÓN ---

function getChartThemeOptions(dataLength = 0) {
    const textColor = 'rgba(255, 255, 255, 0.8)';
    const gridColor = 'rgba(255, 255, 255, 0.1)';

    return {
        responsive: true,
        maintainAspectRatio: false, // CRÍTICO PARA MÓVILES
        layout: { padding: { top: 20, bottom: 15, left: 15, right: 15 } },
        plugins: {
            legend: { position: 'top', labels: { color: textColor, usePointStyle: true, padding: 12, font: { size: 12 } } },
            tooltip: { backgroundColor: 'rgba(15, 12, 41, 0.95)', titleColor: '#fff', bodyColor: '#ddd', borderColor: 'rgba(0, 210, 255, 0.5)', borderWidth: 1, padding: 10 }
        },
        scales: {
            y: { beginAtZero: true, ticks: { color: textColor, font: { size: 11 }, precision: 0 }, grid: { color: gridColor, borderDash: [5, 5] }, border: { display: false } },
            x: { ticks: { color: textColor, maxRotation: 0, autoSkip: false, font: { size: 11 } }, grid: { color: gridColor, display: true, borderDash: [3, 3] } }
        },
        elements: { line: { tension: 0.3 }, point: { radius: 4, hoverRadius: 7 } },
        animation: { duration: 0 }
    };
}

function createMaximizeBtn(targetSelector) {
    const btn = document.createElement('button');
    btn.className = 'maximize-btn icon-btn';
    btn.innerHTML = '⤢';
    btn.setAttribute('aria-label', 'Pantalla completa');
    btn.style.position = 'absolute';
    btn.style.top = '1rem'; // Aumentado de 0.5rem para más margen
    btn.style.right = '1rem'; // Aumentado de 0.5rem para más margen
    btn.style.zIndex = '50';
    btn.style.width = '36px';
    btn.style.height = '36px';
    btn.style.background = 'rgba(0,0,0,0.4)';
    btn.style.border = '1px solid rgba(255,255,255,0.2)';
    btn.style.borderRadius = '8px';
    btn.style.backdropFilter = 'blur(4px)';
    btn.style.cursor = 'pointer';
    btn.style.display = 'flex';
    btn.style.alignItems = 'center';
    btn.style.justifyContent = 'center';
    btn.style.fontSize = '18px';
    btn.style.color = '#fff';
    btn.style.transition = 'all 0.2s ease';

    btn.onmouseenter = () => {
        btn.style.background = 'rgba(0,0,0,0.6)';
        btn.style.transform = 'scale(1.1)';
    };

    btn.onmouseleave = () => {
        btn.style.background = 'rgba(0,0,0,0.4)';
        btn.style.transform = 'scale(1)';
    };

    btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();

        // Determinar el contenedor correcto según el selector
        let container;
        if (targetSelector === '#final-chart') {
            container = $('#final-chart-container');
        } else if (targetSelector === '#score-chart') {
            container = $('#score-chart-container');
        } else {
            // Para otros casos, buscar el contenedor más cercano
            const target = $(targetSelector);
            container = target ? target.closest('.chart-container') || target.closest('.table-container') : null;
        }

        if (container) {
            // Asegurar que el contenedor tenga un ID para toggleFullScreen
            if (!container.id) {
                container.id = 'temp-fullscreen-container-' + Date.now();
            }

            toggleFullScreen('#' + container.id);
            btn.innerHTML = container.classList.contains('fullscreen-mode') ? '✕' : '⤢';

            // Redimensionar el gráfico después de cambiar el tamaño
            setTimeout(() => {
                if (targetSelector === '#final-chart' && state.finalChart) {
                    state.finalChart.resize();
                } else if (targetSelector === '#score-chart' && state.scoreChart) {
                    state.scoreChart.resize();
                }
            }, 100);
        } else {
            console.warn('No se encontró el contenedor para:', targetSelector);
        }
    };
    return btn;
}

export function updateScoreChart(roundsToShow = 0) {
    const ctx = $('#score-chart');
    if (!ctx || !window.Chart) return;

    const chartContainer = ctx.closest('.chart-container');

    if (chartContainer) {
        chartContainer.style.position = 'relative';
        if (!chartContainer.querySelector('.maximize-btn')) {
            chartContainer.appendChild(createMaximizeBtn('#score-chart'));
        }

        // Actualizar sidebars si estamos en pantalla de juego
        if ($('#game')?.classList.contains('active')) {
            import('./sidebars.js').then(({ updateSidebars }) => {
                updateSidebars('game');
            });
        }

        // Wrapper de Scroll
        if (!chartContainer.querySelector('.chart-scroll-wrapper')) {
            const canvasParent = ctx.parentElement;
            if (!canvasParent.classList.contains('chart-scroll-wrapper')) {
                const wrapper = document.createElement('div');
                wrapper.className = 'chart-scroll-wrapper';
                wrapper.style.position = 'relative';
                wrapper.style.height = '320px';
                wrapper.style.width = '100%';
                wrapper.style.overflowX = 'auto';
                wrapper.style.overflowY = 'hidden';
                canvasParent.insertBefore(wrapper, ctx);
                wrapper.appendChild(ctx);
            }
        }
    }

    if (state.scoreChart) state.scoreChart.destroy();

    let startIndex = 0, endIndex = state.gameHistory.length;
    if (roundsToShow > 0) startIndex = Math.max(0, state.gameHistory.length - roundsToShow);

    const labels = Array.from({ length: endIndex - startIndex }, (_, i) => startIndex + i + 1);
    if (startIndex === 0) labels.unshift(t('start') || '0');

    // Lógica Scroll Horizontal Dinámico
    const wrapper = $('.chart-scroll-wrapper');
    if (wrapper) {
        // Si hay muchas rondas, hacemos que el canvas sea más ancho para permitir scroll
        if (roundsToShow === 0 && labels.length > 10) {
            // Asignar width explícito al container del canvas para forzar scroll
            const minW = Math.max(100, labels.length * 40);
            // Accedemos al div wrapper del canvas que Chart.js crea a veces, o al estilo del canvas
            ctx.parentNode.style.width = `${minW}px`; // Ajuste al wrapper creado arriba
            ctx.parentNode.style.maxWidth = 'none';
        } else {
            ctx.parentNode.style.width = '100%';
        }
    }

    const datasets = state.players.map((player, i) => {
        const dataPoints = [];
        let accumulated = 0;
        for (let j = 0; j < startIndex; j++) accumulated += state.gameHistory[j].pts[i];
        if (startIndex === 0) dataPoints.push(0);
        for (let j = startIndex; j < endIndex; j++) {
            accumulated += state.gameHistory[j].pts[i];
            dataPoints.push(accumulated);
        }
        const color = neonColors[i % neonColors.length];
        return {
            label: player.name, data: dataPoints, borderColor: color, backgroundColor: color,
            borderWidth: 2, pointBackgroundColor: '#000', pointBorderColor: color, pointBorderWidth: 2
        };
    });

    // Destruir gráfico anterior si existe para evitar glitches
    if (state.scoreChart) {
        state.scoreChart.destroy();
    }

    state.scoreChart = new Chart(ctx, { type: 'line', data: { labels, datasets }, options: getChartThemeOptions(labels.length) });
}

export function updateFinalChart() {
    const ctx = $('#final-chart');
    if (!ctx || !window.Chart) return;
    if (state.finalChart) state.finalChart.destroy();

    const chartContainer = ctx.closest('.chart-container') || $('#final-chart-container');
    if (chartContainer) {
        // Asegurar que el contenedor tenga posición relativa para el botón absoluto
        chartContainer.style.position = 'relative';

        // Mejorar el tamaño del canvas para que ocupe mejor el espacio
        const canvasWrapper = ctx.parentElement;
        if (canvasWrapper) {
            canvasWrapper.style.width = '100%';
            canvasWrapper.style.height = '400px';
            canvasWrapper.style.minHeight = '350px';
        }

        // Eliminar botón anterior si existe
        const existingBtn = chartContainer.querySelector('.maximize-btn');
        if (existingBtn) {
            existingBtn.remove();
        }

        // Añadir el botón de expandir
        chartContainer.appendChild(createMaximizeBtn('#final-chart'));
    }

    // CRÍTICO: Asegurar que labels y datos coincidan exactamente
    // Labels: "Inicio" + una etiqueta por cada ronda
    const labels = [t('start') || 'Inicio'];
    state.gameHistory.forEach((round, idx) => {
        labels.push(`R${round.round || (idx + 1)}`);
    });

    const datasets = state.players.map((player, i) => {
        const dataPoints = [0]; // Punto inicial en 0
        let accumulated = 0;
        state.gameHistory.forEach(round => {
            accumulated += round.pts[i] || 0;
            dataPoints.push(accumulated);
        });
        const color = neonColors[i % neonColors.length];
        return {
            label: player.name,
            data: dataPoints,
            borderColor: color,
            backgroundColor: color + '20', // Transparencia para el área
            borderWidth: 2,
            pointRadius: 3,
            hoverRadius: 6,
            fill: false, // No rellenar el área bajo la línea
            tension: 0.3 // Suavizado de líneas
        };
    });

    // Opciones mejoradas para evitar que se extienda más allá
    const chartOptions = {
        ...getChartThemeOptions(labels.length),
        scales: {
            ...getChartThemeOptions(labels.length).scales,
            x: {
                ...getChartThemeOptions(labels.length).scales.x,
                min: 0,
                max: labels.length - 1, // CRÍTICO: Limitar el máximo al último índice
                ticks: {
                    ...getChartThemeOptions(labels.length).scales.x.ticks,
                    maxTicksLimit: labels.length // Limitar número de ticks
                }
            }
        },
        plugins: {
            ...getChartThemeOptions(labels.length).plugins,
            legend: {
                ...getChartThemeOptions(labels.length).plugins.legend,
                display: true
            }
        }
    };

    state.finalChart = new Chart(ctx, { type: 'line', data: { labels, datasets }, options: chartOptions });

    // Forzar redimensionado después de crear el gráfico para asegurar que ocupe todo el espacio
    setTimeout(() => {
        if (state.finalChart) {
            state.finalChart.resize();
            // Asegurar que el canvas ocupe todo el ancho disponible
            const canvas = ctx;
            if (canvas && canvas.parentElement) {
                canvas.parentElement.style.width = '100%';
                canvas.style.width = '100%';
            }
        }
    }, 50);
}

export function updateHistory() {
    const cont = $('#history');
    if (!cont) return;

    // Actualizar El Oráculo cuando cambia el historial
    updateOracle();

    const historyContainer = cont.closest('.table-container');
    if (historyContainer && !historyContainer.querySelector('.maximize-btn')) {
        historyContainer.appendChild(createMaximizeBtn('#history'));
    }

    cont.innerHTML = '';

    if (state.gameHistory.length === 0) {
        import('./empty-states.js').then(({ EMPTY_STATES, renderEmptyState }) => {
            renderEmptyState(cont, EMPTY_STATES.rounds);
        });
        // Actualizar sidebars si estamos en pantalla de juego
        if ($('#game')?.classList.contains('active')) {
            import('./sidebars.js').then(({ updateSidebars }) => {
                updateSidebars('game');
            });
        }
        return;
    }

    for (let idx = state.gameHistory.length - 1; idx >= 0; idx--) {
        const data = state.gameHistory[idx];
        const det = document.createElement('details');
        det.className = 'glass-panel mb-2 fade-in';
        if (data.cards === state.max) det.style.borderLeft = "4px solid var(--primary)";
        det.open = idx === state.gameHistory.length - 1;

        let accumulatedScores = Array(state.players.length).fill(0);
        for (let i = 0; i <= idx; i++) state.players.forEach((_, j) => accumulatedScores[j] += state.gameHistory[i].pts[j]);
        const lead = Math.max(...accumulatedScores);

        det.innerHTML = `
            <summary class="p-3 font-bold cursor-pointer flex justify-between items-center outline-none" style="list-style:none;">
                <span>R${data.round} (${data.cards} 🃏) · ${data.dealer}</span>
                <button class="btn-small glass-btn edit-round-btn" data-round="${data.round}" style="margin-left:auto;">${t('edit')}</button>
            </summary>
        `;

        const tbl = document.createElement('table');
        tbl.className = 'hist-table';
        tbl.style.width = '100%';
        tbl.innerHTML = `<tr><th>${t('player')}</th><th>${t('bid_short')}</th><th>${t('made_short')}</th><th>${t('points_short')}</th><th>${t('total_short')}</th></tr>`;

        // Determinar quién es el dealer en esta ronda
        // Puede estar guardado como índice (data.deal) o como nombre (data.dealer)
        let dealerIndex = -1;
        if (data.deal !== undefined && data.deal !== null) {
            dealerIndex = data.deal;
        } else if (data.dealer) {
            // Buscar por nombre
            dealerIndex = state.players.findIndex(p => p.name === data.dealer);
        }

        state.players.forEach((p, i) => {
            const isLeader = accumulatedScores[i] === lead;
            const isDealer = dealerIndex === i;
            const pts = data.pts[i];
            const ptsClass = pts > 0 ? 'text-success' : (pts < 0 ? 'text-danger' : 'text-sec');
            const ptsDisplay = pts >= 0 ? `+${pts}` : `${pts}`;

            tbl.innerHTML += `
                <tr class="${isLeader ? 'leader' : ''}" style="${isLeader ? 'background:rgba(255,215,0,0.1);' : ''}">
                    <td>${renderPlayerName(p, i, isDealer)}${isLeader ? ' 👑' : ''}</td>
                    <td>${data.bids[i]}</td>
                    <td>${data.made[i]}</td>
                    <td class="${ptsClass}" style="font-weight:bold;">${ptsDisplay}</td>
                    <td class="font-bold">${accumulatedScores[i]}</td>
                </tr>`;
        });
        det.appendChild(tbl);
        cont.appendChild(det);
    }

    // Actualizar sidebars si estamos en pantalla de juego
    if ($('#game')?.classList.contains('active')) {
        import('./sidebars.js').then(({ updateSidebars }) => {
            updateSidebars('game');
        });
    }

    cont.querySelectorAll('.edit-round-btn').forEach(btn => {
        btn.onclick = (e) => {
            e.preventDefault();
            e.stopPropagation();

            const roundNum = parseInt(btn.dataset.round);
            const roundToEdit = state.gameHistory[roundNum - 1];

            if (!roundToEdit) {
                showToast('Ronda no encontrada', 'error');
                return;
            }

            // Restaurar estado de la ronda para editar
            const originalRound = state.round;
            const originalCards = state.cards;
            const originalDeal = state.deal;
            const originalBids = [...state.bids];

            state.round = roundNum;
            state.cards = roundToEdit.cards;
            state.deal = roundToEdit.deal;
            state.bids = [...roundToEdit.bids];

            // Preparar contexto de edición
            const editContext = {
                roundNum: roundNum,
                source: $('#game').classList.contains('active') ? 'game' : 'final',
                originalState: { round: originalRound, cards: originalCards, deal: originalDeal, bids: originalBids }
            };

            // Mostrar interfaz de edición con los datos de la ronda
            const restoreData = {
                made: [...roundToEdit.made],
                oro: roundToEdit.oro || false
            };

            // Asegurar que estamos en la pantalla de juego
            if (!$('#game').classList.contains('active')) {
                showScreen('game');
            }

            // Mostrar interfaz de edición
            showResults(restoreData, editContext);
        };
    });
}

// --- PANTALLA FINAL ---
export function showFinalResults() {
    console.log('showFinalResults called');

    // Asegurar que las puntuaciones estén calculadas (incluso si la partida se cortó abruptamente)
    if (!state.scores || state.scores.length === 0 || state.scores.every(s => s === 0)) {
        console.log('Recalculating scores in showFinalResults');
        // recalculateAllScores();
        state.scores = computeTotalScores(state.gameHistory, state.players.length, state.scoringRules);
    }

    // Mostrar la pantalla de resultados finales
    showScreen('final-results');
    console.log('showScreen called with final-results');

    // Configurar scroll para ocultar/mostrar header y action-bar
    setupActionBarScroll();
    setupHeaderScroll();

    // Configurar botones de la pantalla final
    setupFinalResultsButtons();

    const generateSummaryBtn = $('#generate-summary');
    if (generateSummaryBtn) {
        generateSummaryBtn.disabled = false;
    }

    const geminiContainer = $('#gemini-summary-container');
    if (geminiContainer) {
        geminiContainer.classList.add('hidden');
    }

    const geminiContent = $('#gemini-summary-content');
    if (geminiContent) {
        geminiContent.innerHTML = '';
    }

    // Asegurar que tenemos jugadores y puntuaciones válidas
    if (!state.players || state.players.length === 0) {
        console.error('No players found in showFinalResults');
        return;
    }

    // Asegurar que las puntuaciones tienen el mismo tamaño que los jugadores
    if (state.scores.length !== state.players.length) {
        console.warn('Scores length mismatch, recalculating...');
        // recalculateAllScores();
        state.scores = computeTotalScores(state.gameHistory, state.players.length, state.scoringRules);
    }

    const sortedPlayers = state.players.map((p, i) => ({ ...p, score: state.scores[i] || 0 })).sort((a, b) => b.score - a.score);
    const maxScore = sortedPlayers[0]?.score || 0;
    const winners = sortedPlayers.filter(p => p.score === maxScore);

    // Ocultar título del header inicialmente (se mostrará después)
    const titleElement = document.getElementById('final-results-title');
    if (titleElement) {
        titleElement.style.opacity = '0';
        titleElement.textContent = 'FIN DE PARTIDA';
    }

    // Asegurar que el contenido principal sea visible
    const mainContent = $('.final-results-main-content');
    if (mainContent) {
        mainContent.style.opacity = '1';
        mainContent.style.display = 'block';
    }

    // Ocultar todas las secciones de detalles inicialmente (se mostrarán solo si el usuario hace clic en "Ver detalles")
    const detailSections = $$('.final-section-cards, .final-section-tables, .final-section-charts, .final-section-history');
    detailSections.forEach(section => {
        section.style.display = 'none';
        section.style.opacity = '0';
        section.style.transform = 'translateY(20px)';
        section.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    });

    // Ocultar sección de podio inicialmente (se mostrará con animación)
    const podiumSection = $('.final-section-podium');
    if (podiumSection) {
        podiumSection.style.opacity = '0';
        podiumSection.style.transform = 'translateY(20px)';
        podiumSection.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    }

    // Mostrar sección Bento inmediatamente (no ocultar)
    const bentoSection = $('.final-section-bento');
    if (bentoSection) {
        bentoSection.style.display = 'block';
        bentoSection.style.visibility = 'visible';
        bentoSection.style.opacity = '1'; // Visible desde el inicio
        bentoSection.style.transform = 'translateY(0)';
    }

    // Las secciones de resumen (winner, highlight, summary, actions) se mostrarán progresivamente
    const summarySections = $$('.final-section-winner, .final-section-highlight, .final-section-summary, .final-section-actions');
    summarySections.forEach(section => {
        section.style.opacity = '0';
        section.style.transform = 'translateY(20px)';
        section.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    });

    // Ocultar action-bar inicialmente (se mostrará al final)
    const actionBar = $('.action-bar');
    if (actionBar) {
        actionBar.style.opacity = '0';
        actionBar.style.transform = 'translateY(20px)';
        actionBar.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    }

    // Preparar estadísticas primero (necesarias para el podio)
    prepareRemainingContent(sortedPlayers);

    // Renderizar podio y estadísticas inmediatamente
    // PASO 1: RENDERIZAR PODIO (NUEVO DISEÑO)
    renderPodium(sortedPlayers);

    // PASO 2: RENDERIZAR DASHBOARD BENTO GRID INMEDIATAMENTE (CRÍTICO)
    // No usar setTimeout para evitar que se oculte
    renderBentoDashboard(sortedPlayers);

    // PASO 3: FORZAR VISIBILIDAD DE ESTADÍSTICAS (Fix crítico)
    forceStatsVisibility();

    // Asegurar visibilidad después de un breve delay (por si acaso)
    setTimeout(() => {
        forceStatsVisibility();
        renderBentoDashboard(sortedPlayers); // Re-renderizar para asegurar
    }, 500);

    // Verificar récords personales
    checkPersonalRecords(sortedPlayers);

    // Generar y mostrar historial narrativo
    import('./narrative-history.js').then(({ generateGameNarrative }) => {
        const narrative = generateGameNarrative();
        renderNarrativeHistory(narrative);
    });

    // Guardar narrativa en la partida para compartir
    import('./share-system.js').then(({ generateSharePayload }) => {
        try {
            const sharePayload = generateSharePayload();
            // Guardar en el historial de la partida
            const gameHistory = getGameHistory();
            const currentGame = gameHistory.find(g => g.id === state.currentGameId);
            if (currentGame) {
                currentGame.shareData = sharePayload;
                localStorage.setItem('pochaGameHistory', JSON.stringify(gameHistory));
            }
        } catch (error) {
            console.warn('No se pudo generar payload de compartir:', error);
        }
    });

    // Actualizar sidebars para pantallas grandes
    import('./sidebars.js').then(({ updateSidebars }) => {
        updateSidebars('final-results');
    });
}

/**
 * Muestra la vista completa de detalles (análisis profundo)
 * Se llama desde el botón "Ver detalles"
 */
function showFullDetails() {
    // Ocultar resumen compacto
    const summarySection = $('#summary-compact-section');
    if (summarySection) {
        summarySection.style.display = 'none';
    }

    // Ocultar botón de ver detalles
    const viewDetailsBtn = $('#action-view-details');
    if (viewDetailsBtn) {
        viewDetailsBtn.style.display = 'none';
    }

    // Añadir título de sección "Análisis Completo" antes de las cartas (solo una vez)
    const mainContent = $('.final-results-main-content');
    const cardsSection = $('.final-section-cards');
    if (mainContent && cardsSection && !mainContent.querySelector('.details-section-title')) {
        const title = document.createElement('h2');
        title.className = 'details-section-title';
        title.textContent = 'Análisis Completo';
        title.style.opacity = '0';
        title.style.transform = 'translateY(20px)';
        title.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        mainContent.insertBefore(title, cardsSection);

        // Animar entrada del título
        setTimeout(() => {
            title.style.opacity = '1';
            title.style.transform = 'translateY(0)';
        }, 50);
    }

    // Asegurar que tenemos las estadísticas calculadas
    if (!state.finalStats && state.players && state.gameHistory && state.gameHistory.length > 0) {
        const playersWithScores = state.players.map((p, i) => ({
            ...p,
            score: state.scores[i] || 0
        }));

        const gameDataForStats = {
            players: playersWithScores,
            gameHistory: state.gameHistory,
            finalScores: state.scores,
            scoringRules: state.scoringRules
        };

        try {
            const stats = calculateGameStats(gameDataForStats);
            if (stats && stats.playerStats) {
                state.finalStats = stats.playerStats;
            }
        } catch (error) {
            console.error('Error calculando estadísticas:', error);
        }
    }

    // Asegurar que tenemos estadísticas calculadas antes de renderizar
    if (!state.finalStats && state.players && state.gameHistory && state.gameHistory.length > 0) {
        const playersWithScores = state.players.map((p, i) => ({
            ...p,
            score: state.scores[i] || 0
        }));

        const gameDataForStats = {
            players: playersWithScores,
            gameHistory: state.gameHistory,
            finalScores: state.scores,
            scoringRules: state.scoringRules
        };

        try {
            const stats = calculateGameStats(gameDataForStats);
            if (stats && stats.playerStats) {
                stats.playerStats.forEach((stat, i) => {
                    if (stat.player && state.scores[i] !== undefined) {
                        stat.player.score = state.scores[i] || 0;
                    }
                });
                state.finalStats = stats.playerStats;
            }
        } catch (error) {
            console.error('Error calculando estadísticas:', error);
        }
    }

    // Mostrar secciones con animación progresiva
    const sections = [
        {
            selector: '.final-section-cards', delay: 0, callback: () => {
                // Renderizar cartas visuales (siempre, con las mejores stats disponibles)
                const statsToUse = state.finalStats && state.finalStats.length > 0
                    ? state.finalStats
                    : (state.players && state.scores ? state.players.map((p, i) => ({
                        player: p,
                        totalPoints: state.scores[i] || 0,
                        hits: 0,
                        hitPercentage: '0',
                        avgPointsPerRound: '0',
                        maxStreak: 0,
                        bestRound: { round: 0, points: 0 },
                        leadRoundsCount: 0,
                        overbids: 0,
                        underbids: 0
                    })) : []);

                if (statsToUse.length > 0) {
                    renderUltimateTeamCards(statsToUse, state.gameHistory || []);
                    const cardsGrid = $('#player-profiles-grid');
                    if (cardsGrid) {
                        cardsGrid.classList.remove('hidden');
                    }
                }
            }
        },
        {
            selector: '.final-section-tables', delay: 300, callback: () => {
                // Renderizar tablas de estadísticas (usar las mejores stats disponibles)
                const statsToUse = state.finalStats && state.finalStats.length > 0
                    ? state.finalStats
                    : (state.players && state.scores ? state.players.map((p, i) => ({
                        player: p,
                        totalPoints: state.scores[i] || 0,
                        hits: 0,
                        hitPercentage: '0',
                        avgPointsPerRound: '0',
                        maxStreak: 0,
                        bestRound: { round: 0, points: 0 },
                        leadRoundsCount: 0,
                        overbids: 0,
                        underbids: 0
                    })) : []);

                if (statsToUse.length > 0) {
                    renderFinalRankingTable(statsToUse);
                    renderFinalStatsTable(statsToUse);
                    // Solo mostrar editorial summary si tenemos stats completas
                    if (state.finalStats && state.finalStats.length > 0) {
                        renderEditorialSummary(statsToUse);
                    }
                }
            }
        },
        {
            selector: '.final-section-charts', delay: 600, callback: () => {
                // Renderizar gráfico
                updateFinalChart();
                setTimeout(() => {
                    if (state.finalChart) state.finalChart.resize();
                    // Añadir botón VER REPLAY (elemento visual importante)
                    addCinemaModeButton();
                }, 100);
            }
        },
        {
            selector: '.final-section-history', delay: 900, callback: () => {
                // Asegurar que el historial esté preparado
                prepareHistoryContent();

                // Renderizar sección de némesis si está disponible
                if (state.finalStats && state.finalStats.length > 0) {
                    import('../domain/nemesis-system.js').then(({ renderNemesisSection }) => {
                        const nemesisContainer = $('#nemesis-container');
                        if (nemesisContainer) {
                            renderNemesisSection(state.finalStats, nemesisContainer);
                        }
                    });
                }
            }
        }
    ];

    sections.forEach(({ selector, delay, callback }) => {
        setTimeout(() => {
            const section = $(selector);
            if (section) {
                section.style.display = 'block';
                section.style.opacity = '0';
                section.style.transform = 'translateY(20px)';
                section.style.transition = 'opacity 0.6s ease, transform 0.6s ease';

                // Ejecutar callback
                callback();

                // Animar entrada
                setTimeout(() => {
                    section.style.opacity = '1';
                    section.style.transform = 'translateY(0)';
                }, 50);
            }
        }, delay);
    });

    // Scroll suave a las cartas
    setTimeout(() => {
        const cardsSection = $('.final-section-cards');
        if (cardsSection) {
            cardsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }, 400);
}

/**
 * Renderiza el podio con el nuevo diseño profesional
 */
function renderPodium(sortedPlayers) {
    const podiumSection = $('.final-section-podium');
    if (!podiumSection) return;

    // Obtener top 3
    const top3 = sortedPlayers.slice(0, 3);
    const rest = sortedPlayers.slice(3);

    // Renderizar podio
    const podiumWinner = $('#podium-winner');
    const podiumSecond = $('#podium-second');
    const podiumThird = $('#podium-third');
    const honorableMentions = $('#podium-honorable-mentions');

    if (podiumWinner && top3[0]) {
        renderPodiumSlot(podiumWinner, top3[0], 1, 'winner');
    }

    if (podiumSecond && top3[1]) {
        renderPodiumSlot(podiumSecond, top3[1], 2, 'second');
    }

    if (podiumThird && top3[2]) {
        renderPodiumSlot(podiumThird, top3[2], 3, 'third');
    }

    // Renderizar menciones honoríficas
    if (honorableMentions && rest.length > 0) {
        honorableMentions.innerHTML = rest.map((player, idx) => `
            <div class="honorable-card">
                <div class="honorable-rank">${idx + 4}°</div>
                <div class="honorable-name">${player.name}</div>
                <div class="honorable-score">${Math.round(player.score)} pts</div>
            </div>
        `).join('');
    }

    // Animar entrada del podio
    setTimeout(() => {
        podiumSection.style.opacity = '1';
        podiumSection.style.transform = 'translateY(0)';
    }, 300);
}

/**
 * Renderiza un slot del podio con la carta del jugador
 */
function renderPodiumSlot(container, player, rank, type) {
    const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };
    const rankLabels = { 1: 'CAMPEÓN', 2: '2º LUGAR', 3: '3º LUGAR' };

    // Obtener estadísticas del jugador si están disponibles
    let playerStats = null;
    if (state.finalStats) {
        playerStats = state.finalStats.find(s => s.player.name === player.name);
    }

    // Si no hay estadísticas, calcularlas básicas
    if (!playerStats && state.gameHistory) {
        const playerIndex = state.players.findIndex(p => p.name === player.name);
        if (playerIndex !== -1) {
            const rounds = state.gameHistory.length;
            const hits = state.gameHistory.filter(r => r.bids && r.made && r.bids[playerIndex] === r.made[playerIndex]).length;
            const hitPercentage = rounds > 0 ? (hits / rounds) * 100 : 0;

            playerStats = {
                player: player,
                hitPercentage: hitPercentage,
                totalHits: hits,
                totalRounds: rounds,
                avgPointsPerRound: player.score / rounds,
                maxStreak: 0
            };
        }
    }

    // Crear contenedor para la carta
    const cardContainer = document.createElement('div');
    cardContainer.className = 'podium-card-wrapper';

    // Crear HTML del slot con información
    const infoHTML = `
        <div class="podium-info">
            <div class="podium-rank">${medals[rank] || rank + '°'}</div>
            <div class="podium-name">${player.name}</div>
            <div class="podium-score">${Math.round(player.score)} puntos</div>
            <div class="podium-label">${rankLabels[rank] || rank + '° LUGAR'}</div>
        </div>
    `;

    container.innerHTML = infoHTML;
    container.appendChild(cardContainer);

    // Renderizar carta usando el sistema existente
    if (playerStats && state.gameHistory) {
        // Crear un contenedor temporal para renderizar la carta
        const tempContainer = document.createElement('div');
        tempContainer.id = 'player-profiles-grid';
        tempContainer.className = 'ultimate-team-grid';
        tempContainer.style.position = 'absolute';
        tempContainer.style.visibility = 'hidden';
        tempContainer.style.pointerEvents = 'none';
        document.body.appendChild(tempContainer);

        // Renderizar la carta del jugador
        renderUltimateTeamCards([playerStats], state.gameHistory);

        const renderedCard = tempContainer.querySelector('.fut-card');
        if (renderedCard) {
            // Aplicar clase de tier según el tipo
            renderedCard.classList.remove('gold', 'silver', 'bronze');
            if (type === 'winner') renderedCard.classList.add('gold');
            else if (type === 'second') renderedCard.classList.add('silver');
            else renderedCard.classList.add('bronze');

            // Clonar la carta para insertarla en el podio
            const clonedCard = renderedCard.cloneNode(true);
            cardContainer.appendChild(clonedCard);
        } else {
            // Fallback: crear una carta simple
            createSimplePodiumCard(cardContainer, player, type);
        }

        // Limpiar contenedor temporal
        document.body.removeChild(tempContainer);
    } else {
        // Fallback: crear una carta simple
        createSimplePodiumCard(cardContainer, player, type);
    }
}

/**
 * Crea una carta simple para el podio si no hay estadísticas completas
 */
function createSimplePodiumCard(container, player, type) {
    const playerIndex = state.players.findIndex(p => p.name === player.name);
    const color = avatarColors[playerIndex % avatarColors.length];

    const card = document.createElement('div');
    card.className = `fut-card ${type === 'winner' ? 'gold' : type === 'second' ? 'silver' : 'bronze'}`;
    card.innerHTML = `
        <div class="fut-avatar-container">
            <div class="fut-avatar" style="background: ${color};">
                ${player.name.charAt(0).toUpperCase()}
            </div>
        </div>
        <div class="fut-name">${player.name}</div>
        <div class="fut-rating">${Math.round(player.score)}</div>
    `;
    container.appendChild(card);
}

/**
 * Renderiza el dashboard Bento Grid con estadísticas
 */
function renderBentoDashboard(sortedPlayers) {
    console.log('renderBentoDashboard called with players:', sortedPlayers.length);

    const bentoGrid = $('#bento-stats-grid');
    if (!bentoGrid) {
        console.error('Bento Grid container not found!');
        return;
    }

    // Calcular estadísticas para el dashboard
    const stats = calculateBentoStats(sortedPlayers);
    console.log('Calculated stats:', stats.length, stats);

    if (stats.length === 0) {
        console.warn('No stats calculated for Bento Dashboard');
        bentoGrid.innerHTML = '<div class="bento-widget bento-widget-small"><div class="bento-widget-title">No hay estadísticas disponibles</div></div>';
    } else {
        // Renderizar widgets
        bentoGrid.innerHTML = stats.map(stat => `
            <div class="bento-widget ${stat.size || 'bento-widget-small'}">
                <span class="bento-widget-icon">${stat.icon}</span>
                <div class="bento-widget-title">${stat.title}</div>
                ${stat.value ? `<div class="bento-widget-value">${stat.value}</div>` : ''}
                ${stat.label ? `<div class="bento-widget-label">${stat.label}</div>` : ''}
                ${stat.description ? `<div class="bento-widget-description">${stat.description}</div>` : ''}
            </div>
        `).join('');
        console.log('Bento Grid HTML rendered with', stats.length, 'widgets');
    }

    // Asegurar que la sección sea visible (CRÍTICO - Múltiples verificaciones)
    const bentoSection = $('.final-section-bento');
    if (bentoSection) {
        // Forzar visibilidad con múltiples métodos
        bentoSection.style.display = 'block';
        bentoSection.style.visibility = 'visible';
        bentoSection.style.opacity = '1';
        bentoSection.style.transform = 'translateY(0)';
        bentoSection.style.height = 'auto';
        bentoSection.style.minHeight = '200px';
        bentoSection.classList.remove('hidden');
        bentoSection.removeAttribute('hidden');
        console.log('Bento section made visible - display:', bentoSection.style.display, 'opacity:', bentoSection.style.opacity);
    } else {
        console.error('Bento section not found!');
    }

    // Asegurar que el grid también sea visible
    if (bentoGrid) {
        bentoGrid.style.display = 'grid';
        bentoGrid.style.visibility = 'visible';
        bentoGrid.style.opacity = '1';
        console.log('Bento Grid made visible');
    }

    // Asegurar que el título sea visible
    const bentoTitle = $('.bento-section-title');
    if (bentoTitle) {
        bentoTitle.style.display = 'block';
        bentoTitle.style.visibility = 'visible';
        bentoTitle.style.opacity = '1';
        bentoTitle.style.color = 'var(--text)';
        console.log('Bento title made visible');
    }
}

/**
 * Fuerza la visibilidad de las estadísticas (Fix crítico)
 */
function forceStatsVisibility() {
    const bentoSection = $('.final-section-bento');
    const bentoGrid = $('#bento-stats-grid');

    if (bentoSection) {
        bentoSection.style.display = 'block';
        bentoSection.style.visibility = 'visible';
        bentoSection.style.opacity = '1';
        bentoSection.style.transform = 'translateY(0)';
    }

    if (bentoGrid) {
        bentoGrid.style.display = 'grid';
        bentoGrid.style.visibility = 'visible';
        bentoGrid.style.opacity = '1';
    }

    // Asegurar que el título también sea visible
    const bentoTitle = $('.bento-section-title');
    if (bentoTitle) {
        bentoTitle.style.display = 'block';
        bentoTitle.style.visibility = 'visible';
        bentoTitle.style.opacity = '1';
        bentoTitle.style.color = 'var(--text)';
    }

    console.log('Stats visibility forced');
}

/**
 * Calcula estadísticas para el dashboard Bento Grid
 */
function calculateBentoStats(sortedPlayers) {
    const stats = [];

    if (!state.gameHistory || state.gameHistory.length === 0) {
        return stats;
    }

    // 1. Jugador más regular (menor variación en puntos por ronda)
    let mostRegular = null;
    let minVariance = Infinity;
    sortedPlayers.forEach(player => {
        const playerIndex = state.players.findIndex(p => p.name === player.name);
        if (playerIndex === -1) return;

        const roundPoints = state.gameHistory.map(round => round.pts[playerIndex] || 0);
        const avg = roundPoints.reduce((a, b) => a + b, 0) / roundPoints.length;
        const variance = roundPoints.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) / roundPoints.length;

        if (variance < minVariance && avg > 0) {
            minVariance = variance;
            mostRegular = player.name;
        }
    });

    if (mostRegular) {
        stats.push({
            icon: '📊',
            title: 'Jugador Más Regular',
            label: mostRegular,
            description: 'Menor variación en puntos por ronda',
            size: 'bento-widget-small'
        });
    }

    // 2. Mayor racha de aciertos
    let maxStreak = 0;
    let maxStreakPlayer = null;
    sortedPlayers.forEach(player => {
        const playerIndex = state.players.findIndex(p => p.name === player.name);
        if (playerIndex === -1) return;

        let currentStreak = 0;
        let maxCurrentStreak = 0;
        state.gameHistory.forEach(round => {
            if (round.bids && round.made && round.bids[playerIndex] === round.made[playerIndex]) {
                currentStreak++;
                maxCurrentStreak = Math.max(maxCurrentStreak, currentStreak);
            } else {
                currentStreak = 0;
            }
        });

        if (maxCurrentStreak > maxStreak) {
            maxStreak = maxCurrentStreak;
            maxStreakPlayer = player.name;
        }
    });

    if (maxStreakPlayer && maxStreak > 0) {
        stats.push({
            icon: '🔥',
            title: 'Mayor Racha',
            value: maxStreak,
            label: maxStreakPlayer,
            description: 'Aciertos consecutivos',
            size: 'bento-widget-small'
        });
    }

    // 3. Ronda más decisiva
    let bestRound = null;
    let bestRoundPoints = -Infinity;
    state.gameHistory.forEach((round, idx) => {
        const maxPoints = Math.max(...(round.pts || []));
        if (maxPoints > bestRoundPoints) {
            bestRoundPoints = maxPoints;
            bestRound = idx + 1;
        }
    });

    if (bestRound) {
        stats.push({
            icon: '⚡',
            title: 'Ronda Clave',
            value: `R${bestRound}`,
            description: `${Math.round(bestRoundPoints)} puntos máximos`,
            size: 'bento-widget-small'
        });
    }

    // 4. Total de rondas
    stats.push({
        icon: '🎯',
        title: 'Rondas Jugadas',
        value: state.gameHistory.length,
        description: 'Total de rondas completadas',
        size: 'bento-widget-small'
    });

    // 5. Mayor remontada (si existe)
    let biggestComeback = null;
    let biggestComebackDiff = 0;
    sortedPlayers.forEach(player => {
        const playerIndex = state.players.findIndex(p => p.name === player.name);
        if (playerIndex === -1) return;

        const midPoint = Math.floor(state.gameHistory.length / 2);
        let midScore = 0;
        let finalScore = player.score;

        for (let i = 0; i <= midPoint && i < state.gameHistory.length; i++) {
            midScore += state.gameHistory[i].pts[playerIndex] || 0;
        }

        const midScores = state.players.map((p, idx) => {
            let score = 0;
            for (let i = 0; i <= midPoint && i < state.gameHistory.length; i++) {
                score += state.gameHistory[i].pts[idx] || 0;
            }
            return score;
        });

        const midPosition = midScores.filter(s => s < midScore).length + 1;
        const finalPosition = sortedPlayers.findIndex(p => p.name === player.name) + 1;
        const positionDiff = midPosition - finalPosition;

        if (positionDiff > biggestComebackDiff && positionDiff >= 2) {
            biggestComebackDiff = positionDiff;
            biggestComeback = {
                player: player.name,
                from: midPosition,
                to: finalPosition
            };
        }
    });

    if (biggestComeback) {
        stats.push({
            icon: '📈',
            title: 'Mayor Remontada',
            label: biggestComeback.player,
            description: `${biggestComeback.from}° → ${biggestComeback.to}°`,
            size: 'bento-widget-medium'
        });
    }

    // 6. Francotirador (Mayor % de acierto)
    let bestShooter = null;
    let bestHitPercentage = -1;
    sortedPlayers.forEach(player => {
        const playerIndex = state.players.findIndex(p => p.name === player.name);
        if (playerIndex === -1) return;

        let hits = 0;
        let rounds = 0;
        state.gameHistory.forEach(round => {
            if (round.bids && round.bids[playerIndex] !== null && round.bids[playerIndex] !== undefined) {
                rounds++;
                if (round.made && round.made[playerIndex] === round.bids[playerIndex]) {
                    hits++;
                }
            }
        });

        const hitPercentage = rounds > 0 ? (hits / rounds) * 100 : 0;

        if (hitPercentage > bestHitPercentage && rounds >= 2) {
            bestHitPercentage = hitPercentage;
            bestShooter = {
                name: player.name,
                percentage: hitPercentage,
                hits: hits,
                rounds: rounds
            };
        }
    });

    if (bestShooter && bestShooter.percentage > 0) {
        stats.push({
            icon: '🎯',
            title: 'El Francotirador',
            label: bestShooter.name,
            value: `${Math.round(bestShooter.percentage)}%`,
            description: `${bestShooter.hits}/${bestShooter.rounds} aciertos`,
            size: 'bento-widget-small'
        });
    }

    // 7. Farolero (Quien más falló apuestas)
    let worstShooter = null;
    let worstHitPercentage = Infinity;
    sortedPlayers.forEach(player => {
        const playerIndex = state.players.findIndex(p => p.name === player.name);
        if (playerIndex === -1) return;

        let hits = 0;
        let rounds = 0;
        state.gameHistory.forEach(round => {
            if (round.bids && round.bids[playerIndex] !== null && round.bids[playerIndex] !== undefined) {
                rounds++;
                if (round.made && round.made[playerIndex] === round.bids[playerIndex]) {
                    hits++;
                }
            }
        });

        const hitPercentage = rounds > 0 ? (hits / rounds) * 100 : 0;

        if (hitPercentage < worstHitPercentage && rounds >= 2) {
            worstHitPercentage = hitPercentage;
            worstShooter = {
                name: player.name,
                percentage: hitPercentage,
                hits: hits,
                rounds: rounds,
                misses: rounds - hits
            };
        }
    });

    if (worstShooter && worstShooter.percentage < 50 && worstShooter.misses > 0) {
        stats.push({
            icon: '💨',
            title: 'El Farolero',
            label: worstShooter.name,
            value: `${Math.round(worstShooter.percentage)}%`,
            description: `${worstShooter.misses} fallos`,
            size: 'bento-widget-small'
        });
    }

    return stats;
}

/**
 * Muestra la sección del ganador de forma destacada (PASO 1 - PROTAGONISTA)
 * LEGACY: Mantener para compatibilidad, pero ahora usamos renderPodium
 */
function showWinnerSection(winners, sortedPlayers, maxScore) {
    const mainContent = $('.final-results-main-content');
    if (!mainContent) return;

    // Crear o actualizar sección del ganador
    let winnerSection = $('#winner-section');
    if (!winnerSection) {
        winnerSection = document.createElement('section');
        winnerSection.id = 'winner-section';
        winnerSection.className = 'final-section final-section-winner';
        mainContent.insertBefore(winnerSection, mainContent.firstChild);
    }

    // Calcular diferencia de puntos y título contextual
    let winnerHTML = '';
    if (winners.length === 1) {
        const winner = winners[0];
        const secondPlace = sortedPlayers[1];
        const pointDifference = secondPlace ? Math.round(maxScore - secondPlace.score) : 0;

        // Determinar título contextual
        let victoryTitle = 'Victoria';
        if (pointDifference >= 50) {
            victoryTitle = 'Victoria aplastante';
        } else if (pointDifference >= 30) {
            victoryTitle = 'Victoria clara';
        } else if (pointDifference >= 15) {
            victoryTitle = 'Victoria ajustada';
        } else if (pointDifference < 15 && pointDifference > 0) {
            victoryTitle = 'Victoria por los pelos';
        }

        // Verificar si fue remontada
        const wasComeback = checkIfComeback(winner, sortedPlayers);
        if (wasComeback) {
            victoryTitle = 'Remontada épica';
        }

        winnerHTML = `
            <div class="winner-hero glass-panel">
                <div class="winner-crown">👑</div>
                <h1 class="winner-name">${winner.name.toUpperCase()}</h1>
                <div class="winner-score">${Math.round(maxScore)} puntos</div>
                ${pointDifference > 0 ? `<div class="winner-difference">+${pointDifference} puntos de ventaja</div>` : ''}
                <div class="winner-title-contextual">${victoryTitle}</div>
                <div id="winner-achievements" class="winner-achievements"></div>
            </div>
        `;

        // Cargar logros del ganador de forma asíncrona
        import('../domain/achievements.js').then(({ getActiveBadges, getPrimaryAchievementTitle }) => {
            const badges = getActiveBadges();
            const title = getPrimaryAchievementTitle();
            const achievementsEl = $('#winner-achievements');

            if (achievementsEl && (badges.length > 0 || title)) {
                let badgesHTML = '';
                if (badges.length > 0) {
                    badgesHTML = badges.slice(0, 3).map(b => `<span class="winner-achievement-badge" title="${b.title}">${b.icon}</span>`).join('');
                }

                if (title || badgesHTML) {
                    achievementsEl.innerHTML = `
                        ${badgesHTML}
                        ${title ? `<div class="winner-achievement-title">${title}</div>` : ''}
                    `;
                    achievementsEl.style.display = 'flex';
                }
            }
        });
        // Reproducir confetti
        playConfetti();
    } else {
        // Empate
        const winnerNames = winners.map(w => w.name).join(' y ');
        winnerHTML = `
            <div class="winner-hero glass-panel">
                <div class="winner-crown">🤝</div>
                <h1 class="winner-name">${winnerNames.toUpperCase()}</h1>
                <div class="winner-score">${Math.round(maxScore)} puntos</div>
                <div class="winner-title-contextual">Empate técnico</div>
            </div>
        `;
    }

    winnerSection.innerHTML = winnerHTML;

    // Asegurar que el contenido principal sea visible
    if (mainContent) {
        mainContent.style.opacity = '1';
        mainContent.style.display = 'block';
    }

    // Mostrar con animación - PRIMERO QUE SE VEA
    setTimeout(() => {
        winnerSection.style.opacity = '1';
        winnerSection.style.transform = 'translateY(0)';

        // Mostrar título del header después del ganador
        const titleElement = document.getElementById('final-results-title');
        if (titleElement) {
            titleElement.style.opacity = '1';
            titleElement.style.transition = 'opacity 0.5s ease';
        }

        // Retraso para que el usuario lea - luego mostrar highlights
        setTimeout(() => {
            showHighlightMoment(sortedPlayers);
        }, 2500); // Retraso más largo para lectura
    }, 300);
}

/**
 * Verifica si el ganador hizo una remontada
 */
function checkIfComeback(winner, sortedPlayers) {
    if (!state.gameHistory || state.gameHistory.length < 4) return false;

    const midPoint = Math.floor(state.gameHistory.length / 2);
    const winnerIndex = state.players.findIndex(p => p.name === winner.name);

    if (winnerIndex === -1) return false;

    // Calcular puntuación a mitad de partida
    let midScore = 0;
    for (let i = 0; i <= midPoint && i < state.gameHistory.length; i++) {
        const round = state.gameHistory[i];
        if (round.pts && round.pts[winnerIndex] !== undefined) {
            midScore += round.pts[winnerIndex];
        }
    }

    // Calcular puntuación mínima a mitad de partida
    const midScores = state.players.map((p, idx) => {
        let score = 0;
        for (let i = 0; i <= midPoint && i < state.gameHistory.length; i++) {
            const round = state.gameHistory[i];
            if (round.pts && round.pts[idx] !== undefined) {
                score += round.pts[idx];
            }
        }
        return score;
    });

    const minMidScore = Math.min(...midScores);
    const wasLastAtMid = midScore === minMidScore;
    const isWinner = winner.score === Math.max(...sortedPlayers.map(p => p.score));

    return wasLastAtMid && isWinner && winner.score > Math.max(...midScores);
}

/**
 * Muestra highlights de la partida (PASO 2 - MÁXIMO 2 FRASES)
 */
function showHighlightMoment(sortedPlayers) {
    const mainContent = $('.final-results-main-content');
    if (!mainContent) return;

    // Calcular highlights (máximo 2 frases)
    const highlights = [];

    if (state.gameHistory && state.gameHistory.length > 0) {
        // 1. Buscar mayor remontada
        let biggestComeback = null;
        let biggestComebackDiff = 0;

        state.players.forEach((player, playerIdx) => {
            const midPoint = Math.floor(state.gameHistory.length / 2);
            let midScore = 0;
            let finalScore = state.scores[playerIdx] || 0;

            for (let i = 0; i <= midPoint && i < state.gameHistory.length; i++) {
                const round = state.gameHistory[i];
                if (round.pts && round.pts[playerIdx] !== undefined) {
                    midScore += round.pts[playerIdx];
                }
            }

            // Calcular posición a mitad de partida
            const midScores = state.players.map((p, idx) => {
                let score = 0;
                for (let i = 0; i <= midPoint && i < state.gameHistory.length; i++) {
                    const round = state.gameHistory[i];
                    if (round.pts && round.pts[idx] !== undefined) {
                        score += round.pts[idx];
                    }
                }
                return score;
            });

            const midPosition = midScores.filter(s => s < midScore).length + 1;
            const finalPosition = sortedPlayers.findIndex(p => p.name === player.name) + 1;
            const positionDiff = midPosition - finalPosition;

            if (positionDiff > biggestComebackDiff && positionDiff >= 2) {
                biggestComebackDiff = positionDiff;
                biggestComeback = {
                    player: player.name,
                    from: midPosition,
                    to: finalPosition
                };
            }
        });

        if (biggestComeback) {
            highlights.push(`Mayor remontada: ${biggestComeback.player} (${biggestComeback.from}° → ${biggestComeback.to}°)`);
        }

        // 2. Buscar ronda clave (mejor ronda individual)
        let bestRound = null;
        let bestRoundPoints = -Infinity;
        let bestRoundPlayer = null;

        state.gameHistory.forEach((round, roundIdx) => {
            if (round.pts) {
                round.pts.forEach((points, playerIdx) => {
                    if (points > bestRoundPoints) {
                        bestRoundPoints = points;
                        bestRound = roundIdx + 1;
                        bestRoundPlayer = state.players[playerIdx];
                    }
                });
            }
        });

        if (bestRound && bestRoundPlayer && bestRoundPoints > 20) {
            highlights.push(`Ronda clave: la ${bestRound}`);
        }
    }

    // Si no hay highlights, no mostrar la sección
    if (highlights.length === 0) {
        setTimeout(() => {
            showSummaryContent(sortedPlayers);
        }, 500);
        return;
    }

    // Crear sección de highlights (máximo 2 frases)
    let highlightSection = $('#highlight-moment-section');
    if (!highlightSection) {
        highlightSection = document.createElement('section');
        highlightSection.id = 'highlight-moment-section';
        highlightSection.className = 'final-section final-section-highlight';
        const winnerSection = $('#winner-section');
        if (winnerSection && winnerSection.nextSibling) {
            mainContent.insertBefore(highlightSection, winnerSection.nextSibling);
        } else {
            mainContent.appendChild(highlightSection);
        }
    }

    // Mostrar máximo 2 frases
    const displayHighlights = highlights.slice(0, 2);

    highlightSection.innerHTML = `
        <div class="highlight-moment glass-panel">
            ${displayHighlights.map(text => `<p class="highlight-text">${text}</p>`).join('')}
            <div id="highlight-achievements-progress" class="highlight-achievements-progress"></div>
        </div>
    `;

    // Cargar progreso de logros importantes de forma asíncrona
    import('../domain/achievements.js').then(({ getImportantAchievements }) => {
        const importantAchievements = getImportantAchievements(state.gameHistory || [], state.scores || []);
        const inProgress = importantAchievements.filter(a => !a.unlocked && a.progress && a.progress.current > 0);
        const progressEl = $('#highlight-achievements-progress');

        if (progressEl && inProgress.length > 0) {
            // Mostrar el logro más cercano a completarse
            const closest = inProgress.sort((a, b) => {
                const aPercent = a.progress.percentage;
                const bPercent = b.progress.percentage;
                return bPercent - aPercent;
            })[0];

            if (closest && closest.progress) {
                progressEl.innerHTML = `<p class="highlight-text highlight-progress">${closest.icon} ${closest.title}: ${closest.progress.current}/${closest.progress.target}</p>`;
                progressEl.style.display = 'block';
            }
        }
    });

    // Mostrar con animación
    setTimeout(() => {
        highlightSection.style.opacity = '1';
        highlightSection.style.transform = 'translateY(0)';

        // Retraso para lectura - luego mostrar resumen
        setTimeout(() => {
            showSummaryContent(sortedPlayers);
        }, 2000); // Retraso para que lea las 2 frases
    }, 100);
}

/**
 * Prepara y muestra el contenido del resumen (PASO 3)
 */
function prepareRemainingContent(sortedPlayers) {
    // Preparar todas las estadísticas en segundo plano (siempre, no solo si showAdvancedStats)
    if (state.gameHistory && state.gameHistory.length > 0 && state.players) {
        try {
            const playersWithScores = state.players.map((p, i) => ({
                ...p,
                score: state.scores[i] || 0
            }));

            const gameDataForStats = {
                players: playersWithScores,
                gameHistory: state.gameHistory,
                finalScores: state.scores,
                scoringRules: state.scoringRules
            };
            const stats = calculateGameStats(gameDataForStats);
            if (stats && stats.playerStats) {
                stats.playerStats.forEach((stat, i) => {
                    if (stat.player && state.scores[i] !== undefined) {
                        stat.player.score = state.scores[i] || 0;
                    }
                });

                // Guardar stats para mostrar después (siempre disponibles para "Ver detalles")
                state.finalStats = stats.playerStats;
            }
        } catch (error) {
            console.error('Error calculating stats:', error);
        }
    }

    // Preparar historial
    prepareHistoryContent();
}

/**
 * Muestra el resumen compacto (PASO 3 - TABLA SIMPLE)
 */
function showSummaryContent(sortedPlayers) {
    const mainContent = $('.final-results-main-content');
    if (!mainContent) return;

    // Crear sección de resumen compacto
    let summarySection = $('#summary-compact-section');
    if (!summarySection) {
        summarySection = document.createElement('section');
        summarySection.id = 'summary-compact-section';
        summarySection.className = 'final-section final-section-summary';
        const highlightSection = $('#highlight-moment-section');
        if (highlightSection && highlightSection.nextSibling) {
            mainContent.insertBefore(summarySection, highlightSection.nextSibling);
        } else {
            const winnerSection = $('#winner-section');
            if (winnerSection && winnerSection.nextSibling) {
                mainContent.insertBefore(summarySection, winnerSection.nextSibling);
            } else {
                mainContent.appendChild(summarySection);
            }
        }
    }

    // Renderizar tabla simple y compacta
    const medals = ['🥇', '🥈', '🥉'];
    const tableHTML = `
        <div class="summary-compact glass-panel">
            <table class="summary-table-compact">
                <thead>
                    <tr>
                        <th>Pos.</th>
                        <th>Jugador</th>
                        <th>Puntos</th>
                    </tr>
                </thead>
                <tbody>
                    ${sortedPlayers.map((player, idx) => {
        const medal = idx < 3 ? medals[idx] : `${idx + 1}°`;
        return `
                            <tr>
                                <td class="rank-pos">${medal}</td>
                                <td class="rank-name">${player.name}</td>
                                <td class="rank-points">${Math.round(player.score)}</td>
                            </tr>
                        `;
    }).join('')}
                </tbody>
            </table>
        </div>
    `;

    summarySection.innerHTML = tableHTML;

    // Ocultar secciones complejas que no necesitamos
    const cardsSection = $('.final-section-cards');
    if (cardsSection) cardsSection.style.display = 'none';

    const tablesSection = $('.final-section-tables');
    if (tablesSection) tablesSection.style.display = 'none';

    const chartSection = $('.final-section-charts');
    if (chartSection) chartSection.style.display = 'none';

    const historySection = $('.final-section-history');
    if (historySection) historySection.style.display = 'none';

    // Mostrar resumen con animación
    setTimeout(() => {
        summarySection.style.opacity = '1';
        summarySection.style.transform = 'translateY(0)';

        // Retraso para lectura - luego mostrar acciones
        setTimeout(() => {
            showActions();
        }, 2000); // Retraso para que lea la tabla
    }, 100);
}

/**
 * Prepara el contenido del historial
 */
function prepareHistoryContent() {
    const container = $('#final-history-content');
    if (!container) return;

    container.innerHTML = '';
    if (state.gameHistory && state.gameHistory.length > 0) {
        state.gameHistory.slice().reverse().forEach(r => {
            if (!r.pts || r.pts.length === 0) {
                if (r.bids && r.made && state.players) {
                    r.pts = r.bids.map((bid, i) => {
                        if (bid === null || r.made[i] === null) return 0;
                        const hit = bid === r.made[i];
                        return hit ? state.scoringRules.hitBase + (bid * state.scoringRules.hitPerTrick) : (r.made[i] - bid) * state.scoringRules.missPerTrick;
                    });
                }
            }

            const det = document.createElement('details');
            det.className = 'round-details-card';

            const oroX2 = r.oro ? '🟡 OROS x2' : '';
            const roundInfo = `Ronda ${r.round || '?'}`;
            const cardsInfo = `${r.cards || '?'} cartas`;

            let maxPoints = -Infinity, minPoints = Infinity;
            if (r.pts && r.pts.length > 0) {
                maxPoints = Math.max(...r.pts);
                minPoints = Math.min(...r.pts);
            }

            const summaryHTML = `
                <summary class="round-summary">
                    <div class="round-summary-header">
                        <div class="round-number-badge">${roundInfo}</div>
                        <div class="round-info-items">
                            <span class="round-info-item">🃏 ${cardsInfo}</span>
                            <span class="round-info-item">👤 ${r.dealer || '?'}</span>
                            ${oroX2 ? `<span class="round-info-item oro-badge">${oroX2}</span>` : ''}
                        </div>
                    </div>
                    <div class="round-summary-preview">
                        ${r.pts && state.players ? state.players.map((p, i) => {
                const pt = r.pts[i] || 0;
                const isBest = pt === maxPoints && pt > 0;
                const isWorst = pt === minPoints && pt < 0;
                return `<span class="player-preview ${isBest ? 'best' : ''} ${isWorst ? 'worst' : ''}">${p.name}: ${pt > 0 ? '+' : ''}${pt}</span>`;
            }).join(' · ') : 'Sin datos'}
                    </div>
                    <div class="round-toggle-icon">▼</div>
                </summary>
            `;
            det.innerHTML = summaryHTML;

            const table = document.createElement('table');
            table.className = 'final-table round-details-table';
            table.style.width = '100%';
            if (r.pts && state.players) {
                table.innerHTML = `
                        <thead>
                            <tr>
                                <th>Jugador</th>
                                <th>Apuesta</th>
                                <th>Bazas</th>
                                <th>Puntos</th>
                            </tr>
                        </thead>
                    <tbody>
                        ${r.pts.map((pt, i) => {
                    const isBest = pt === maxPoints && pt > 0;
                    const isWorst = pt === minPoints && pt < 0;
                    const rowClass = isBest ? 'best-round-score' : (isWorst ? 'worst-round-score' : '');
                    const bid = r.bids && r.bids[i] !== null ? r.bids[i] : '-';
                    const made = r.made && r.made[i] !== null ? r.made[i] : '-';
                    return `
                                <tr class="${rowClass}">
                                    <td class="player-name-cell">${state.players[i]?.name || '?'}${isBest ? ' 👑' : ''}${isWorst ? ' ⚠️' : ''}</td>
                                    <td>${bid}</td>
                                    <td>${made}</td>
                                    <td class="${pt >= 0 ? 'text-success' : 'text-danger'} font-bold">${pt > 0 ? '+' : ''}${pt}</td>
                                </tr>
                            `;
                }).join('')}
                    </tbody>
                `;
            } else {
                table.innerHTML = '<tbody><tr><td colspan="4" style="text-align: center; padding: 2rem; opacity: 0.6;">Sin datos</td></tr></tbody>';
            }
            det.appendChild(table);
            container.appendChild(det);
        });
    } else {
        import('./empty-states.js').then(({ EMPTY_STATES, renderEmptyState }) => {
            renderEmptyState(container, EMPTY_STATES.rounds);
        });
    }
}

/**
 * Muestra las acciones finales (PASO 4 - ACCIONES CLARAS)
 */
function showActions() {
    // Crear sección de acciones
    let actionsSection = $('#actions-section');
    const mainContent = $('.final-results-main-content');

    if (!actionsSection && mainContent) {
        actionsSection = document.createElement('section');
        actionsSection.id = 'actions-section';
        actionsSection.className = 'final-section final-section-actions';
        mainContent.appendChild(actionsSection);
    }

    if (actionsSection) {
        actionsSection.innerHTML = `
            <div class="actions-compact glass-panel">
                <button id="action-new-game" class="action-btn-primary">
                    Nueva partida
                </button>
                <button id="action-back-menu" class="action-btn-secondary">
                    Menú
                </button>
                <button id="action-view-details" class="action-btn-tertiary">
                    Ver detalles
                </button>
                <button id="action-replay" class="action-btn-tertiary">
                    📹 Ver Replay
                </button>
                <button id="action-share" class="action-btn-tertiary">
                    📤 Compartir
                </button>
            </div>
        `;

        // Configurar eventos
        const newGameBtn = $('#action-new-game');
        const backMenuBtn = $('#action-back-menu');
        const viewDetailsBtn = $('#action-view-details');
        const replayBtn = $('#action-replay');
        const shareBtn = $('#action-share');

        if (newGameBtn) {
            newGameBtn.onclick = () => {
                const newGameFloat = $('#final-results-new-game-float');
                if (newGameFloat) newGameFloat.click();
            };
        }

        if (backMenuBtn) {
            backMenuBtn.onclick = () => {
                const menuBtn = $('#final-results-menu-btn');
                if (menuBtn) menuBtn.click();
            };
        }

        if (viewDetailsBtn) {
            viewDetailsBtn.onclick = () => {
                showFullDetails();
            };
        }

        if (replayBtn) {
            replayBtn.onclick = () => {
                import('../state/replay-system.js').then(({ startReplay, EVENT_TYPES }) => {
                    // Helper para obtener historial
                    function getGameHistory() {
                        try {
                            const history = localStorage.getItem('pochaGameHistory');
                            return history ? JSON.parse(history) : [];
                        } catch (e) {
                            return [];
                        }
                    }

                    const gameHistory = getGameHistory();
                    const currentGame = gameHistory.find(g => g.id === state.currentGameId);
                    if (currentGame && currentGame.replayEvents && currentGame.replayEvents.length > 0) {
                        startReplay(currentGame);
                    } else {
                        // Si no hay eventos guardados, mostrar mensaje
                        import('./core.js').then(({ showToast }) => {
                            showToast('No hay eventos de replay disponibles para esta partida', 'info');
                        });
                    }
                });
            };
        }

        if (shareBtn) {
            shareBtn.onclick = () => {
                import('./share-system.js').then(({ generateShareCode, copyShareCodeToClipboard, shareGameNative, generateShareLink, showShareModal }) => {
                    try {
                        const shareCode = generateShareCode();

                        // Intentar compartir nativo primero
                        shareGameNative(shareCode).then(shared => {
                            if (!shared) {
                                // Si no se puede compartir nativo, mostrar modal
                                showShareModal(shareCode, generateShareLink(shareCode));
                            }
                        });
                    } catch (error) {
                        import('./core.js').then(({ showToast }) => {
                            showToast('Error generando código de compartir: ' + error.message, 'error');
                        });
                    }
                });
            };
        }

        // Mostrar con animación
        setTimeout(() => {
            actionsSection.style.opacity = '1';
            actionsSection.style.transform = 'translateY(0)';
        }, 100);
    }

    // Mostrar action-bar original (oculto por defecto, se puede mostrar si se necesita)
    const actionBar = $('.action-bar');
    if (actionBar) {
        actionBar.style.display = 'none'; // Ocultar action-bar original
    }

    // Verificar logros
    import('../domain/achievements.js').then(({ checkAchievements }) => {
        checkAchievements();
    });

    // Detener música al finalizar
    stopBackgroundMusic();
}

/**
 * Verifica y muestra notificaciones de récords personales
 */
function checkPersonalRecords(sortedPlayers) {
    if (!sortedPlayers || sortedPlayers.length === 0) return;

    sortedPlayers.forEach(player => {
        try {
            const playerStats = globalStats.players[player.name];
            if (playerStats && player.score > (playerStats.highestScore || -Infinity)) {
                // Nuevo récord personal - pero solo mostrar si es significativo (más de 50 puntos)
                if (player.score > 50) {
                    import('./core.js').then(({ showEpicMoment }) => {
                        setTimeout(() => {
                            showEpicMoment(
                                '¡Nuevo Récord Personal!',
                                `${player.name}: ${Math.round(player.score)} puntos`,
                                '⭐'
                            );
                        }, 1500);
                    });
                }
            }
        } catch (e) {
            // Ignorar errores
        }
    });
}

function addCinemaModeButton() {
    // Buscar si ya existe el botón
    let cinemaBtn = $('#cinema-mode-btn');
    const container = $('#cinema-mode-btn-container');

    if (!container) return;

    if (!cinemaBtn) {
        cinemaBtn = document.createElement('button');
        cinemaBtn.id = 'cinema-mode-btn';
        cinemaBtn.className = 'cinema-mode-btn';
        cinemaBtn.innerHTML = '🎬 VER REPLAY';
        container.appendChild(cinemaBtn);
    }

    cinemaBtn.onclick = startCinemaMode;
}

function startCinemaMode() {
    const btn = $('#cinema-mode-btn');
    if (btn) btn.disabled = true;
    if (btn) btn.innerHTML = '⏸️ REPRODUCIENDO...';

    const chartContainer = $('#final-chart-container');
    if (!chartContainer) return;

    // Guardar estado inicial del fullscreen
    const wasFullscreen = chartContainer.classList.contains('fullscreen-mode');

    // Expandir la gráfica automáticamente para mejor visualización
    if (!wasFullscreen) {
        toggleFullScreen('#final-chart-container');
        // Esperar a que se complete la transición y redimensionar
        setTimeout(() => {
            // El gráfico se creará después, así que no necesitamos redimensionar aquí
        }, 300);
    }

    // Limpiar gráfico
    if (state.finalChart) {
        state.finalChart.destroy();
        state.finalChart = null;
    }

    const canvas = $('#final-chart');
    if (!canvas) return;

    // Preparar labels: Inicio + solo las rondas reales jugadas (sin rondas adicionales)
    const totalRounds = state.gameHistory.length;
    const totalLabels = totalRounds; // Solo las rondas reales, sin adicionales

    const labels = [t('start') || 'Inicio'];
    for (let i = 1; i <= totalLabels; i++) {
        labels.push(`R${i}`);
    }

    // Preparar datasets: solo el punto "Inicio" está en 0, el resto son null (no se dibujan)
    const datasets = state.players.map((player, playerIndex) => {
        const color = neonColors[playerIndex % neonColors.length];
        // Crear array: Inicio en 0, el resto en null para que no se dibuje la línea
        const initialData = [0]; // Punto "Inicio" en 0
        for (let i = 0; i < totalLabels; i++) {
            initialData.push(null); // Todas las rondas empiezan como null
        }
        return {
            label: player.name,
            data: initialData,
            borderColor: color,
            backgroundColor: color + '30',
            borderWidth: 3,
            pointRadius: 5,
            pointHoverRadius: 8,
            pointBackgroundColor: '#000',
            pointBorderColor: color,
            pointBorderWidth: 2,
            tension: 0.4,
            fill: false,
            spanGaps: false, // No conectar puntos null, así no se dibuja línea en el 0
        };
    });

    // Crear gráfico con animaciones suaves
    const textColor = 'rgba(255, 255, 255, 0.8)';
    const gridColor = 'rgba(255, 255, 255, 0.1)';

    // Crear el gráfico con todos los labels pero datos en 0 (excepto Inicio)
    state.finalChart = new Chart(canvas, {
        type: 'line',
        data: { labels, datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            // Asegurar que el gráfico se redimensione correctamente
            onResize: (chart, size) => {
                // Forzar actualización al redimensionar
                chart.update('none');
            },
            layout: { padding: { top: 20, bottom: 15, left: 15, right: 15 } },
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        color: textColor,
                        usePointStyle: true,
                        padding: 15,
                        font: { size: 12 }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 12, 41, 0.95)',
                    titleColor: '#fff',
                    bodyColor: '#ddd',
                    borderColor: 'rgba(0, 210, 255, 0.5)',
                    borderWidth: 1,
                    padding: 10
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { color: textColor, font: { size: 11 }, precision: 0 },
                    grid: { color: gridColor, borderDash: [5, 5] },
                    border: { display: false },
                    // Ajuste dinámico del rango - se actualizará durante la animación
                    suggestedMin: 0,
                    suggestedMax: 50 // Valor inicial, se ajustará automáticamente
                },
                x: {
                    ticks: { color: textColor, maxRotation: 0, autoSkip: false, font: { size: 11 } },
                    grid: { color: gridColor, display: true, borderDash: [3, 3] },
                    // Limitar el eje X para que solo muestre las rondas reales jugadas
                    max: totalLabels, // Solo mostrar hasta las rondas reales (sin adicionales)
                    min: 0
                }
            },
            animation: {
                duration: 0 // Desactivar animación automática, controlamos el movimiento manualmente
            },
            transitions: {
                active: {
                    animation: {
                        duration: 0 // Sin animación en transiciones
                    }
                }
            },
            elements: {
                line: {
                    tension: 0.4,
                    borderJoinStyle: 'round', // Bordes más suaves
                    borderCapStyle: 'round' // Extremos redondeados
                },
                point: {
                    radius: 5,
                    hoverRadius: 8,
                    borderWidth: 2
                }
            },
            // Mejorar la nitidez del renderizado
            devicePixelRatio: Math.min(window.devicePixelRatio || 1, 2), // Limitar a 2x para mejor rendimiento
            interaction: {
                intersect: false,
                mode: 'index'
            }
        }
    });

    // Redimensionar el gráfico después de crearlo (especialmente si está en fullscreen)
    setTimeout(() => {
        if (state.finalChart) {
            state.finalChart.resize();
            // Forzar renderizado inicial sin animación
            state.finalChart.update('none');
        }
    }, 100);

    // Función helper para asegurar que el punto "Inicio" siempre esté en 0
    const ensureStartPointAtZero = () => {
        datasets.forEach((dataset) => {
            dataset.data[0] = 0;
        });
    };

    // Variables para ajuste suave del eje Y
    let currentYMax = 50;
    let currentYMin = 0;
    let targetYMax = 50;
    let targetYMin = 0;
    let yAxisAnimationFrame = null;

    // Función para ajustar dinámicamente el rango del eje Y de forma suave
    const adjustYAxisRange = (immediate = false) => {
        if (!state.finalChart) return;

        // Encontrar el valor máximo y mínimo en todos los datasets
        let maxValue = 0;
        let minValue = 0;
        let hasData = false;

        datasets.forEach((dataset) => {
            dataset.data.forEach((value) => {
                if (value !== null && value !== undefined && !isNaN(value)) {
                    maxValue = Math.max(maxValue, value);
                    minValue = Math.min(minValue, value);
                    hasData = true;
                }
            });
        });

        // Si no hay datos, mantener valores por defecto
        if (!hasData) {
            return;
        }

        // Añadir un margen del 20% arriba y 10% abajo para mejor visualización
        const range = maxValue - minValue;
        const paddingTop = Math.max(range * 0.2, 10);
        const paddingBottom = Math.max(range * 0.1, 5);

        targetYMax = Math.max(maxValue + paddingTop, 50); // Mínimo 50 para empezar
        targetYMin = Math.max(minValue - paddingBottom, 0); // No bajar de 0

        // Si es inmediato o el cambio es muy pequeño, aplicar directamente
        if (immediate || Math.abs(targetYMax - currentYMax) < 5) {
            currentYMax = targetYMax;
            currentYMin = targetYMin;
            state.finalChart.options.scales.y.suggestedMax = currentYMax;
            state.finalChart.options.scales.y.suggestedMin = currentYMin;
            const yScale = state.finalChart.scales.y;
            if (yScale) {
                yScale.options.suggestedMax = currentYMax;
                yScale.options.suggestedMin = currentYMin;
            }
            return;
        }

        // Si ya hay una animación en curso, cancelarla
        if (yAxisAnimationFrame) {
            cancelAnimationFrame(yAxisAnimationFrame);
        }

        // Animar suavemente el cambio del eje Y
        const startTime = performance.now();
        const duration = 800; // 800ms para ajuste suave
        const startMax = currentYMax;
        const startMin = currentYMin;

        const animateYAxis = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Easing suave (easeOutCubic)
            const eased = 1 - Math.pow(1 - progress, 3);

            // Interpolar suavemente
            currentYMax = startMax + (targetYMax - startMax) * eased;
            currentYMin = startMin + (targetYMin - startMin) * eased;

            // Actualizar el eje Y
            state.finalChart.options.scales.y.suggestedMax = currentYMax;
            state.finalChart.options.scales.y.suggestedMin = currentYMin;
            const yScale = state.finalChart.scales.y;
            if (yScale) {
                yScale.options.suggestedMax = currentYMax;
                yScale.options.suggestedMin = currentYMin;
            }

            // Actualizar el gráfico
            state.finalChart.update('none');

            if (progress < 1) {
                yAxisAnimationFrame = requestAnimationFrame(animateYAxis);
            } else {
                currentYMax = targetYMax;
                currentYMin = targetYMin;
                yAxisAnimationFrame = null;
            }
        };

        yAxisAnimationFrame = requestAnimationFrame(animateYAxis);
    };

    // Calcular el rango máximo que se necesitará (basado en todas las rondas)
    const calculateMaxRange = () => {
        let maxScore = 0;
        let minScore = 0;

        // Calcular puntuaciones acumuladas para todas las rondas
        const finalScores = Array(state.players.length).fill(0);
        for (let i = 0; i < state.gameHistory.length; i++) {
            if (state.gameHistory[i] && state.gameHistory[i].pts) {
                state.gameHistory[i].pts.forEach((pts, idx) => {
                    finalScores[idx] = (finalScores[idx] || 0) + (pts || 0);
                    maxScore = Math.max(maxScore, finalScores[idx]);
                    minScore = Math.min(minScore, finalScores[idx]);
                });
            }
        }

        // Añadir margen del 25% para el rango inicial
        const range = maxScore - minScore;
        const padding = Math.max(range * 0.25, 20);
        return {
            max: Math.max(maxScore + padding, 50),
            min: Math.max(minScore - padding, 0)
        };
    };

    // Establecer rango inicial basado en todas las rondas
    const initialRange = calculateMaxRange();
    currentYMax = initialRange.max;
    currentYMin = initialRange.min;
    targetYMax = initialRange.max;
    targetYMin = initialRange.min;
    state.finalChart.options.scales.y.suggestedMax = initialRange.max;
    state.finalChart.options.scales.y.suggestedMin = initialRange.min;

    // Esperar un momento para que se vea la gráfica inicial
    setTimeout(() => {
        // Asegurar que el punto "Inicio" esté en 0 antes de empezar
        ensureStartPointAtZero();
        state.finalChart.update('none');

        // Replay con animación profesional usando requestAnimationFrame
        // Empezar desde la ronda 0 (Inicio -> Ronda 1)
        let currentRound = 0;
        const animationDuration = 1800; // Duración de cada animación en ms (1.8 segundos)

        // Función de easing profesional (easeInOutCubic)
        const easeInOutCubic = (t) => {
            return t < 0.5
                ? 4 * t * t * t
                : 1 - Math.pow(-2 * t + 2, 3) / 2;
        };

        // Función para interpolar suavemente
        const lerp = (start, end, t) => {
            const eased = easeInOutCubic(t);
            return start + (end - start) * eased;
        };

        const playNextRound = () => {
            if (currentRound >= state.gameHistory.length) {
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = '🎬 VER REPLAY';
                }
                showToast('Replay completado', 'success');
                return;
            }

            // Obtener puntuaciones anteriores
            // Si es la primera ronda (0), el punto anterior es "Inicio" (índice 0, valor 0)
            // Si no, es el punto de la ronda anterior (índice currentRound)
            const previousIndex = currentRound; // Índice del punto anterior (Inicio=0, R1=1, R2=2, etc.)
            const targetIndex = currentRound + 1; // Índice del punto destino (R1=1, R2=2, etc.)

            const previousScores = datasets.map(dataset => {
                const prevValue = dataset.data[previousIndex];
                // Si es null o undefined, usar 0 (solo para el caso de Inicio que siempre es 0)
                return (prevValue !== null && prevValue !== undefined) ? prevValue : 0;
            });

            // Calcular puntuaciones acumuladas hasta esta ronda (punto destino)
            const targetScores = Array(state.players.length).fill(0);
            for (let i = 0; i <= currentRound; i++) {
                if (state.gameHistory[i] && state.gameHistory[i].pts) {
                    state.gameHistory[i].pts.forEach((pts, idx) => {
                        targetScores[idx] = (targetScores[idx] || 0) + (pts || 0);
                    });
                }
            }

            // Inicializar el punto destino con el valor anterior para que Chart.js pueda dibujar la línea
            // Luego lo animaremos gradualmente
            datasets.forEach((dataset, idx) => {
                dataset.data[targetIndex] = previousScores[idx];
            });

            // Asegurar que el punto "Inicio" siempre esté en 0
            ensureStartPointAtZero();

            // Actualizar una vez para que Chart.js reconozca el nuevo punto
            state.finalChart.update('none');

            // Pequeño delay para que Chart.js procese el cambio
            setTimeout(() => {
                // Animación fluida usando requestAnimationFrame
                // La línea se moverá gradualmente desde el punto anterior hacia el destino
                const startTime = performance.now();
                let animationFrameId = null;

                const animate = (currentTime) => {
                    const elapsed = currentTime - startTime;
                    const progress = Math.min(elapsed / animationDuration, 1);

                    // Interpolar valores para cada jugador desde el punto anterior al destino
                    datasets.forEach((dataset, idx) => {
                        const currentValue = lerp(previousScores[idx], targetScores[idx], progress);
                        dataset.data[targetIndex] = currentValue;
                    });

                    // Asegurar que el punto "Inicio" siempre esté en 0
                    ensureStartPointAtZero();

                    // Actualizar el gráfico en cada frame para movimiento fluido y continuo
                    // Esto hace que Chart.js redibuje la línea desde el punto anterior hasta el destino
                    state.finalChart.update('none');

                    if (progress < 1) {
                        // Continuar animando
                        animationFrameId = requestAnimationFrame(animate);
                    } else {
                        // Asegurar que llegamos exactamente al punto destino
                        datasets.forEach((dataset, idx) => {
                            dataset.data[targetIndex] = targetScores[idx];
                        });

                        // Asegurar que el punto "Inicio" siempre esté en 0
                        ensureStartPointAtZero();

                        state.finalChart.update('none');

                        // Ajustar el rango del eje Y después de actualizar los datos de forma suave
                        // Usar un pequeño delay para asegurar que los datos estén actualizados
                        setTimeout(() => {
                            adjustYAxisRange(false); // false = animación suave
                        }, 100);

                        // Detectar eventos clave solo al finalizar la ronda
                        detectKeyEvents(currentRound, targetScores);

                        currentRound++;

                        // Continuar con la siguiente ronda después de una breve pausa
                        setTimeout(playNextRound, 300);
                    }
                };

                // Iniciar la animación
                animationFrameId = requestAnimationFrame(animate);
            }, 100); // Pequeño delay para que Chart.js procese el punto inicial
        };

        // Iniciar el replay después de un pequeño delay
        setTimeout(playNextRound, 800);
    }, 1000); // Esperar un momento para que se vea la gráfica inicial
}

function detectKeyEvents(roundIndex, scores) {
    // Para la primera ronda (índice 0), comparar con el inicio (todos en 0)
    const prevScores = [];
    if (roundIndex === 0) {
        // Todos empiezan en 0
        prevScores.push(...Array(state.players.length).fill(0));
    } else {
        // Calcular puntuaciones acumuladas hasta la ronda anterior
        for (let i = 0; i < roundIndex; i++) {
            if (state.gameHistory[i] && state.gameHistory[i].pts) {
                state.gameHistory[i].pts.forEach((pts, idx) => {
                    if (!prevScores[idx]) prevScores[idx] = 0;
                    prevScores[idx] += (pts || 0);
                });
            }
        }
    }

    // Cambio de líder
    const prevLeader = prevScores.indexOf(Math.max(...prevScores));
    const currentLeader = scores.indexOf(Math.max(...scores));

    if (prevLeader !== currentLeader && prevLeader !== -1) {
        import('./core.js').then(({ showEpicMoment }) => {
            showEpicMoment(
                '¡Cambio de Líder!',
                `${state.players[currentLeader].name} toma el mando`,
                '👑'
            );
        });
    }

    // Remontada (subir 2+ posiciones)
    const prevRanking = prevScores.map((s, i) => ({ score: s, index: i }))
        .sort((a, b) => b.score - a.score)
        .map((p, rank) => ({ ...p, rank }));

    const currentRanking = scores.map((s, i) => ({ score: s, index: i }))
        .sort((a, b) => b.score - a.score)
        .map((p, rank) => ({ ...p, rank }));

    prevRanking.forEach(prev => {
        const current = currentRanking.find(c => c.index === prev.index);
        if (current && current.rank < prev.rank - 1) {
            const positionGain = prev.rank - current.rank;
            import('./core.js').then(({ showEpicMoment }) => {
                showEpicMoment(
                    '¡Remontada!',
                    `${state.players[current.index].name} sube ${positionGain} posición${positionGain > 1 ? 'es' : ''}`,
                    '📈'
                );
            });
        }
    });
}

/**
 * Renderiza la tabla de clasificación final con posiciones y medallas
 */
function renderFinalRankingTable(playerStats) {
    const container = $('#final-ranking-table');
    if (!container) return;

    // Ordenar por score (descendente)
    const sorted = [...playerStats].sort((a, b) => (b.player.score || 0) - (a.player.score || 0));

    // Determinar posiciones (considerando empates)
    const positions = [];
    let currentPos = 1;
    sorted.forEach((stat, index) => {
        const score = stat.player.score || 0;
        if (index > 0 && Math.abs(score - sorted[index - 1].player.score) > 0.001) {
            currentPos = index + 1;
        }
        positions.push({ stat, position: currentPos, score });
    });

    const medals = ['🥇', '🥈', '🥉', '4️⃣'];
    const medalColors = ['#FFD700', '#C0C0C0', '#CD7F32', '#8B7355'];

    container.innerHTML = `
        <h3 class="final-section-title">Clasificación Final</h3>
        <table class="final-ranking-table">
            <thead>
                <tr>
                    <th>Posición</th>
                    <th>Jugador</th>
                    <th>Puntos</th>
                </tr>
            </thead>
            <tbody>
                ${positions.map(({ stat, position, score }, idx) => {
        const medal = idx < 4 ? medals[idx] : `${position}°`;
        const medalColor = idx < 4 ? medalColors[idx] : 'rgba(255, 255, 255, 0.5)';
        const rowClass = idx === 0 ? 'rank-first' : idx === 1 ? 'rank-second' : idx === 2 ? 'rank-third' : 'rank-other';
        return `
                        <tr class="${rowClass}">
                            <td class="rank-position">
                                <span class="rank-medal" style="color: ${medalColor}">${medal}</span>
                                <span class="rank-number">${position}°</span>
                            </td>
                            <td class="rank-player">${stat.player.name.toUpperCase()}</td>
                            <td class="rank-points">${Math.round(score)}</td>
                        </tr>
                    `;
    }).join('')}
            </tbody>
        </table>
    `;
}

/**
 * Renderiza la tabla de estadísticas detalladas de la partida
 */
function renderFinalStatsTable(playerStats) {
    const container = $('#final-stats-table');
    if (!container) return;

    // Ordenar por score (descendente)
    const sorted = [...playerStats].sort((a, b) => (b.player.score || 0) - (a.player.score || 0));

    // Calcular promedios para comparativas
    const avgHitPct = sorted.reduce((sum, s) => sum + (parseFloat(s.hitPercentage) || 0), 0) / sorted.length;
    const avgPoints = sorted.reduce((sum, s) => sum + (parseFloat(s.avgPointsPerRound) || 0), 0) / sorted.length;
    const avgStreak = sorted.reduce((sum, s) => sum + (s.maxStreak || 0), 0) / sorted.length;

    // Obtener nemesis para comparativas
    let nemesisData = null;
    try {
        import('../domain/nemesis-system.js').then(({ getTopNemesis }) => {
            const topNemesis = getTopNemesis();
            if (topNemesis) {
                nemesisData = topNemesis;
            }
        });
    } catch (e) {
        // Ignorar errores
    }

    container.innerHTML = `
        <h3 class="final-section-title">Estadísticas de la Partida</h3>
        <table class="final-stats-table">
            <thead>
                <tr>
                    <th>Jugador</th>
                    <th>
                        % Aciertos
                        <span class="stat-tooltip" title="Mide lo constante que eres. Porcentaje de rondas donde acertaste tu predicción.">?</span>
                    </th>
                    <th>
                        Ptos/Ronda
                        <span class="stat-tooltip" title="Promedio de puntos por ronda. Indica tu rendimiento promedio.">?</span>
                    </th>
                    <th>
                        Racha Máx.
                        <span class="stat-tooltip" title="Mayor número de aciertos consecutivos. Muestra tu mejor momento de precisión.">?</span>
                    </th>
                    <th>
                        Mejor Ronda
                        <span class="stat-tooltip" title="La ronda donde obtuviste más puntos en esta partida.">?</span>
                    </th>
                    <th>
                        Rondas Líder
                        <span class="stat-tooltip" title="Número de rondas donde fuiste el líder en puntuación acumulada.">?</span>
                    </th>
                </tr>
            </thead>
            <tbody>
                ${sorted.map((stat, idx) => {
        const hitPct = parseFloat(stat.hitPercentage) || 0;
        const avgPointsPerRound = parseFloat(stat.avgPointsPerRound) || 0;
        const maxStreak = stat.maxStreak || 0;
        const bestRound = stat.bestRound || { round: 0, points: 0 };
        const leadRounds = stat.leadRoundsCount || 0;
        const rowClass = idx % 2 === 0 ? 'stats-row-even' : 'stats-row-odd';

        // Comparativas vs media
        const hitPctVsAvg = hitPct > avgHitPct ? '+' : hitPct < avgHitPct ? '-' : '=';
        const pointsVsAvg = avgPointsPerRound > avgPoints ? '+' : avgPointsPerRound < avgPoints ? '-' : '=';
        const streakVsAvg = maxStreak > avgStreak ? '+' : maxStreak < avgStreak ? '-' : '=';

        // Comparativa vs nemesis (si aplica)
        let nemesisBadge = '';
        if (nemesisData && stat.player.name === nemesisData.victim) {
            nemesisBadge = `<span class="nemesis-badge" title="Tu némesis en esta partida: ${nemesisData.nemesis}">💀</span>`;
        }

        return `
                        <tr class="${rowClass}">
                            <td class="stats-player">
                                ${stat.player.name.toUpperCase()}
                                ${nemesisBadge}
                            </td>
                            <td class="stats-value">
                                ${hitPct.toFixed(1)}%
                                <span class="comparison-badge ${hitPctVsAvg === '+' ? 'above-avg' : hitPctVsAvg === '-' ? 'below-avg' : ''}" title="vs Media: ${hitPctVsAvg === '+' ? 'Arriba' : hitPctVsAvg === '-' ? 'Abajo' : 'Igual'}">${hitPctVsAvg}</span>
                            </td>
                            <td class="stats-value">
                                ${avgPointsPerRound.toFixed(1)}
                                <span class="comparison-badge ${pointsVsAvg === '+' ? 'above-avg' : pointsVsAvg === '-' ? 'below-avg' : ''}" title="vs Media: ${pointsVsAvg === '+' ? 'Arriba' : pointsVsAvg === '-' ? 'Abajo' : 'Igual'}">${pointsVsAvg}</span>
                            </td>
                            <td class="stats-value">
                                ${maxStreak > 0 ? `<span class="streak-badge">${maxStreak} 🔥</span>` : '0'}
                                ${maxStreak > avgStreak ? `<span class="comparison-badge above-avg" title="vs Media: Arriba">+</span>` : ''}
                            </td>
                            <td class="stats-value">${Math.round(bestRound.points)} (R. ${bestRound.round})</td>
                            <td class="stats-value">${leadRounds}</td>
                        </tr>
                    `;
    }).join('')}
            </tbody>
        </table>
    `;
}

/**
 * Renderiza un resumen editorial/narrativo de la partida
 */
function renderEditorialSummary(playerStats) {
    // Buscar contenedor o crear uno nuevo antes de las tablas
    let container = $('#editorial-summary-container');
    if (!container) {
        // Crear contenedor antes de las tablas
        const rankingContainer = $('#final-ranking-table');
        if (rankingContainer && rankingContainer.parentElement) {
            container = document.createElement('div');
            container.id = 'editorial-summary-container';
            container.className = 'editorial-summary glass-panel';
            rankingContainer.parentElement.insertBefore(container, rankingContainer);
        } else {
            return; // No se puede insertar
        }
    }

    if (!playerStats || playerStats.length === 0) return;

    const sorted = [...playerStats].sort((a, b) => (b.player.score || 0) - (a.player.score || 0));

    // Calcular insights narrativos
    const insights = [];

    // 1. Jugador más regular (mejor % aciertos)
    const mostConsistent = sorted.reduce((best, current) => {
        const bestPct = parseFloat(best.hitPercentage || 0);
        const currentPct = parseFloat(current.hitPercentage || 0);
        return currentPct > bestPct ? current : best;
    }, sorted[0]);
    if (mostConsistent) {
        const pct = parseFloat(mostConsistent.hitPercentage || 0).toFixed(1);
        insights.push({
            icon: '📊',
            title: 'Jugador Más Regular',
            player: mostConsistent.player.name,
            description: `${pct}% de aciertos. La precisión es su arma.`
        });
    }

    // 2. Mayor remontada (quien empezó peor y terminó mejor)
    let biggestComeback = null;
    let maxPositionGain = 0;
    if (state.gameHistory && state.gameHistory.length >= 3) {
        // Calcular posiciones iniciales (primeras 3 rondas)
        const initialScores = Array(state.players.length).fill(0);
        for (let i = 0; i < Math.min(3, state.gameHistory.length); i++) {
            state.gameHistory[i].pts.forEach((pts, idx) => {
                initialScores[idx] += pts || 0;
            });
        }

        const initialRanking = initialScores.map((s, i) => ({ score: s, index: i }))
            .sort((a, b) => b.score - a.score)
            .map((p, rank) => ({ ...p, rank }));

        sorted.forEach((stat, finalRank) => {
            const initialRankData = initialRanking.find(r => r.index === state.players.indexOf(stat.player));
            if (initialRankData) {
                const positionGain = initialRankData.rank - finalRank;
                if (positionGain > maxPositionGain) {
                    maxPositionGain = positionGain;
                    biggestComeback = { stat, initialRank: initialRankData.rank + 1, finalRank: finalRank + 1 };
                }
            }
        });
    }

    if (biggestComeback && maxPositionGain > 0) {
        insights.push({
            icon: '📈',
            title: 'Mayor Remontada',
            player: biggestComeback.stat.player.name,
            description: `De la posición ${biggestComeback.initialRank}° a la ${biggestComeback.finalRank}°. Una remontada épica.`
        });
    }

    // 3. Peor ronda individual
    let worstRound = { player: null, points: Infinity, round: 0 };
    state.gameHistory.forEach((round, roundIdx) => {
        round.pts.forEach((pts, pIdx) => {
            if (pts < worstRound.points) {
                worstRound = {
                    player: state.players[pIdx].name,
                    points: pts,
                    round: round.round || roundIdx + 1
                };
            }
        });
    });

    if (worstRound.player && worstRound.points < 0) {
        insights.push({
            icon: '💥',
            title: 'Peor Ronda',
            player: worstRound.player,
            description: `${worstRound.points} puntos en la ronda ${worstRound.round}. Todos tenemos nuestros momentos.`
        });
    }

    // 4. Mejor racha
    const bestStreak = sorted.reduce((best, current) => {
        return (current.maxStreak || 0) > (best.maxStreak || 0) ? current : best;
    }, sorted[0]);

    if (bestStreak && bestStreak.maxStreak >= 3) {
        insights.push({
            icon: '🔥',
            title: 'Mejor Racha',
            player: bestStreak.player.name,
            description: `${bestStreak.maxStreak} aciertos seguidos. Impresionante.`
        });
    }

    // 5. Jugador más constante (menor variación en puntos por ronda)
    const mostStable = sorted.reduce((best, current) => {
        const bestAvg = Math.abs(parseFloat(current.avgPointsPerRound || 0));
        const currentAvg = Math.abs(parseFloat(current.avgPointsPerRound || 0));
        // Preferir quien tiene promedio más cercano a valores moderados (no extremos)
        return Math.abs(currentAvg - 5) < Math.abs(bestAvg - 5) ? current : best;
    }, sorted[0]);

    if (insights.length < 4 && mostStable) {
        const avg = parseFloat(mostStable.avgPointsPerRound || 0).toFixed(1);
        insights.push({
            icon: '⚖️',
            title: 'Jugador Más Estable',
            player: mostStable.player.name,
            description: `${avg} puntos promedio por ronda. Consistencia sobre todo.`
        });
    }

    if (insights.length === 0) return;

    container.innerHTML = `
        <h3 class="editorial-title">📰 Crónica de la Partida</h3>
        <div class="editorial-insights">
            ${insights.map(insight => `
                <div class="editorial-insight">
                    <div class="insight-icon">${insight.icon}</div>
                    <div class="insight-content">
                        <div class="insight-title">${insight.title}</div>
                        <div class="insight-player">${insight.player}</div>
                        <div class="insight-description">${insight.description}</div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

/**
 * Configura el comportamiento del scroll para ocultar/mostrar la action-bar
 */
function setupActionBarScroll() {
    const finalResults = $('#final-results');
    if (!finalResults) return;

    const mainContent = finalResults.querySelector('.final-results-main-content');
    const actionBar = finalResults.querySelector('.action-bar');

    if (!mainContent || !actionBar) return;

    let lastScrollTop = 0;
    let scrollTimeout = null;

    const handleScroll = () => {
        const scrollTop = mainContent.scrollTop;
        const scrollHeight = mainContent.scrollHeight;
        const clientHeight = mainContent.clientHeight;

        // Si está cerca del final, mostrar siempre
        if (scrollTop + clientHeight >= scrollHeight - 50) {
            actionBar.classList.remove('action-bar-hidden');
            return;
        }

        // Si está en el top, mostrar siempre
        if (scrollTop < 50) {
            actionBar.classList.remove('action-bar-hidden');
            return;
        }

        // Ocultar al hacer scroll hacia abajo, mostrar al hacer scroll hacia arriba
        if (scrollTop > lastScrollTop && scrollTop > 100) {
            // Scrolling down
            actionBar.classList.add('action-bar-hidden');
        } else if (scrollTop < lastScrollTop) {
            // Scrolling up
            actionBar.classList.remove('action-bar-hidden');
        }

        lastScrollTop = scrollTop;

        // Limpiar timeout anterior
        if (scrollTimeout) clearTimeout(scrollTimeout);

        // Después de dejar de hacer scroll, mostrar la barra
        scrollTimeout = setTimeout(() => {
            actionBar.classList.remove('action-bar-hidden');
        }, 1500);
    };

    // Remover listener anterior si existe
    mainContent.removeEventListener('scroll', handleScroll);
    // OPTIMIZACIÓN: Listener pasivo para no bloquear scroll
    mainContent.addEventListener('scroll', handleScroll, { passive: true });
}

/**
 * Configura el scroll para ocultar/mostrar el header (incluye texto de victoria)
 */
function setupHeaderScroll() {
    const finalResults = $('#final-results');
    if (!finalResults) return;

    const mainContent = finalResults.querySelector('.final-results-main-content');
    const header = finalResults.querySelector('.final-results-header');

    if (!mainContent || !header) return;

    let lastScrollTop = 0;
    let ticking = false;
    let isHeaderVisible = true;

    const handleScroll = () => {
        if (!ticking) {
            window.requestAnimationFrame(() => {
                const scrollTop = mainContent.scrollTop;

                // Ocultar header inmediatamente al hacer scroll hacia abajo (después de 10px)
                if (scrollTop > lastScrollTop && scrollTop > 10) {
                    // Scrolling down - ocultar inmediatamente
                    if (isHeaderVisible) {
                        header.classList.add('header-hidden');
                        isHeaderVisible = false;
                    }
                } else if (scrollTop < lastScrollTop || scrollTop <= 10) {
                    // Scrolling up o cerca del top - mostrar
                    if (!isHeaderVisible) {
                        header.classList.remove('header-hidden');
                        isHeaderVisible = true;
                    }
                }

                lastScrollTop = scrollTop;
                ticking = false;
            });
            ticking = true;
        }
    };

    // Remover listener anterior si existe
    mainContent.removeEventListener('scroll', handleScroll);
    mainContent.addEventListener('scroll', handleScroll, { passive: true });

    // Ocultar header inicialmente si ya hay scroll
    if (mainContent.scrollTop > 10) {
        header.classList.add('header-hidden');
        isHeaderVisible = false;
    }
}

/**
 * Configura los botones de la pantalla final
 */
function setupFinalResultsButtons() {
    // Botón de menú (arriba derecha)
    const menuBtn = $('#final-results-menu-btn');

    if (menuBtn) {
        menuBtn.onclick = () => {
            showScreen('menu');
        };
    }

    // Botón flotante de repetir partida
    const newGameFloat = $('#final-results-new-game-float');

    if (newGameFloat) {
        newGameFloat.onclick = () => {
            // Ir al menú y activar nueva partida
            showScreen('menu');
            setTimeout(() => {
                const newGameCard = $('#new-game-card');
                if (newGameCard) {
                    newGameCard.click();
                }
            }, 100);
        };
    }

    // Botón de replay/spectator
    const replayBtn = $('#action-replay');
    if (replayBtn) {
        replayBtn.onclick = () => {
            import('../state/replay-system.js').then(({ startReplay }) => {
                const gameHistory = getGameHistory();
                const currentGame = gameHistory.find(g => g.id === state.currentGameId);
                if (currentGame && currentGame.replayEvents) {
                    startReplay(currentGame);
                } else {
                    // Si no hay eventos guardados, crear desde el historial actual
                    startReplay({
                        replayEvents: state.gameHistory.map((round, idx) => ({
                            type: 'round_end',
                            data: {
                                round: idx + 1,
                                results: state.players.map((p, i) => ({
                                    player: p.name,
                                    bid: round.bids[i] || 0,
                                    made: round.made[i] || 0,
                                    points: round.pts[i] || 0
                                })),
                                leader: state.players[state.scores.indexOf(Math.max(...state.scores))].name,
                                leaderScore: Math.max(...state.scores)
                            },
                            timestamp: Date.now() - (state.gameHistory.length - idx) * 60000
                        }))
                    });
                }
            });
        };
    }
}

/**
 * Renderiza el historial narrativo en la sección de highlights
 */
function renderNarrativeHistory(narrative) {
    const highlightSection = $('#highlight-moment-section');
    if (!highlightSection) return;

    // Crear sección de narrativa si no existe
    let narrativeSection = $('#narrative-history-section');
    if (!narrativeSection) {
        narrativeSection = document.createElement('section');
        narrativeSection.id = 'narrative-history-section';
        narrativeSection.className = 'final-section final-section-narrative';

        const mainContent = $('.final-results-main-content');
        if (mainContent) {
            // Insertar después de la sección de highlight
            if (highlightSection.nextSibling) {
                mainContent.insertBefore(narrativeSection, highlightSection.nextSibling);
            } else {
                mainContent.appendChild(narrativeSection);
            }
        }
    }

    // Renderizar contenido narrativo con nuevo formato
    narrativeSection.innerHTML = `
        <div class="narrative-container glass-panel">
            <div class="narrative-header">
                <h3 class="narrative-title">📖 ${narrative.title || 'Crónica de la Partida'}</h3>
                ${narrative.highlightPlayer ? `
                    <div class="narrative-highlight-player">
                        <span class="highlight-badge">⭐</span>
                        <span class="highlight-player-name">${narrative.highlightPlayer}</span>
                    </div>
                ` : ''}
            </div>
            <div class="narrative-summary">
                ${Array.isArray(narrative.summary)
            ? narrative.summary.map((sentence, idx) => `
                        <p class="narrative-sentence ${idx === 0 ? 'narrative-first' : ''} ${idx === narrative.summary.length - 1 ? 'narrative-last' : ''}">
                            ${sentence}
                        </p>
                    `).join('')
            : `<p class="narrative-text">${narrative.summary}</p>`
        }
            </div>
            ${narrative.highlights && narrative.highlights.length > 0 ? `
                <div class="narrative-highlights">
                    <h4 class="narrative-subtitle">Momentos Destacados</h4>
                    <div class="highlights-list">
                        ${narrative.highlights.map(highlight => `
                            <div class="highlight-item">
                                <span class="highlight-icon">${highlight.icon}</span>
                                <div class="highlight-content">
                                    <div class="highlight-title">${highlight.title}</div>
                                    <div class="highlight-text">${highlight.text}</div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : ''}
        </div>
    `;

    // Animar entrada
    setTimeout(() => {
        narrativeSection.style.opacity = '1';
        narrativeSection.style.transform = 'translateY(0)';
    }, 800);
}