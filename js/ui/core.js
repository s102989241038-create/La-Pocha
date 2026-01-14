/* UI-CORE.JS - VERSIÓN DE EMERGENCIA (ESTABILIDAD TOTAL)
   Eliminadas todas las animaciones y transiciones asíncronas.
   Prioridad: Funcionalidad y Navegación sólida.
*/

import { state, gameModeRules, settings, saveCurrentSession, saveSettings } from '../state/game-state.js';
import { $, $$, formatDuration } from '../utils.js';
import { t } from '../infrastructure/i18n.js';

// --- GESTIÓN DE PANTALLAS ---

// Mapa de navegación
const navigationMap = {
    'menu': { label: 'Menú' },
    'setup': { label: 'Configuración', parent: 'menu' },
    'game': { label: 'Partida', parent: 'menu' },
    'final-results': { label: 'Resultados', parent: 'game' },
    'history-menu': { label: 'Historial', parent: 'menu' },
    'global-stats-menu': { label: 'Estadísticas', parent: 'menu' },
    'rules-menu': { label: 'Reglas', parent: 'menu' },
    'profile-menu': { label: 'Perfil', parent: 'menu' },
    'achievements-menu': { label: 'Logros', parent: 'profile-menu' },
    'settings-menu': { label: 'Ajustes', parent: 'menu' },
    'changelog-menu': { label: 'Novedades', parent: 'settings-menu' },
    'about-menu': { label: 'Acerca de', parent: 'settings-menu' }
};

export function showScreen(screenId, skipHistory = false) {
    console.log(`%c[Nav] 🎯 Navegando a: ${screenId}`, 'color: #3b82f6; font-weight: bold');

    // 1. VALIDACIÓN: Verificar que el elemento existe
    const target = document.getElementById(screenId);
    if (!target) {
        console.error(`%c[Nav] ❌ ERROR: No existe la pantalla "${screenId}"`, 'color: #ef4444; font-weight: bold');

        // Fallback de seguridad al menú
        if (screenId !== 'menu') {
            console.warn('[Nav] ⚠️ Redirigiendo al menú por seguridad...');
            return showScreen('menu');
        }

        // Si incluso el menú no existe, mostrar error crítico
        showCriticalError('El sistema de navegación ha fallado. Por favor, recarga la página.');
        return;
    }

    // 2. DEBUG: Verificar estado actual
    // CRÍTICO: Incluir TANTO .screen COMO .submenu para evitar superposiciones
    const allScreens = document.querySelectorAll('.screen, .submenu');
    console.log(`[Nav] 📊 Total pantallas navegables: ${allScreens.length}`);

    const currentActive = document.querySelector('.screen.active, .submenu.active');
    if (currentActive) {
        console.log(`[Nav] 📍 Pantalla actual: ${currentActive.id}`);
    }

    // 3. GESTIÓN DEL HISTORIAL
    if (!skipHistory && screenId !== 'menu' && screenId !== 'welcome-screen') {
        try {
            let navStack = JSON.parse(sessionStorage.getItem('nav_stack') || '[]');

            if (currentActive && currentActive.id !== screenId) {
                // Evitar duplicados consecutivos
                if (navStack[navStack.length - 1] !== currentActive.id) {
                    navStack.push(currentActive.id);
                    // Limite de seguridad
                    if (navStack.length > 20) navStack.shift();
                    sessionStorage.setItem('nav_stack', JSON.stringify(navStack));
                    console.log(`[Nav] 📝 Guardado en historial: ${currentActive.id}`);
                }
            }
        } catch (e) {
            console.warn('[Nav] ⚠️ Error en historial:', e);
            sessionStorage.setItem('nav_stack', '[]');
        }
    }

    // 4. CAMBIO DE PANTALLA - CRÍTICO: Ocultar .screen Y .submenu
    console.log(`[Nav] 🔄 Ocultando TODAS las pantallas y submenus...`);
    allScreens.forEach(screen => {
        screen.classList.remove('active');
        screen.classList.add('hidden');
        // Dejar que CSS maneje la visibilidad - SIN inline styles
    });

    console.log(`[Nav] ✅ Mostrando pantalla: ${screenId}`);
    target.classList.remove('hidden');
    target.classList.add('active');
    // Dejar que CSS maneje la visibilidad completamente

    // 5. VERIFICACIÓN POST-CAMBIO
    setTimeout(() => {
        const computedStyle = window.getComputedStyle(target);
        const isVisible = computedStyle.display !== 'none' && computedStyle.opacity !== '0';

        if (!isVisible) {
            console.error(`%c[Nav] ❌ FALLO: La pantalla "${screenId}" no es visible`, 'color: #ef4444; font-weight: bold');
            console.error('[Nav] 🔍 Computed style:', {
                display: computedStyle.display,
                opacity: computedStyle.opacity,
                visibility: computedStyle.visibility,
                zIndex: computedStyle.zIndex
            });

            // Intento de recuperación
            console.log('[Nav] 🔧 Forzando visibilidad...');
            target.style.display = 'flex';
            target.style.opacity = '1';
        } else {
            console.log(`%c[Nav] ✅ Pantalla "${screenId}" visible correctamente`, 'color: #10b981');
        }
    }, 100);

    // 6. LIMPIEZA ADICIONAL
    window.scrollTo(0, 0);

    // Gestión de botones "Volver"
    const fixedBackButtons = document.querySelectorAll('.back-btn-fixed');
    fixedBackButtons.forEach(btn => {
        if (screenId === 'welcome-screen' || screenId === 'menu') {
            btn.style.display = 'none';
        } else {
            btn.style.display = 'flex';
        }
    });

    // Gestión de Header/Navbar
    updateInterfaceForScreen(screenId);

    // Guardar persistencia básica
    try {
        if (screenId !== 'setup') {
            localStorage.setItem('current_screen', screenId);
            localStorage.setItem('last_active_view', screenId);
        }
    } catch (e) {
        console.warn('[Nav] ⚠️ No se pudo guardar en localStorage:', e);
    }

    console.log(`%c[Nav] 🎉 Navegación completada`, 'color: #10b981; font-weight: bold');
}

// Nueva función para mostrar errores críticos
function showCriticalError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.id = 'critical-error-screen';
    errorDiv.innerHTML = `
        <div style="
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 999999;
            padding: 2rem;
        ">
            <div style="
                background: rgba(239, 68, 68, 0.1);
                border: 2px solid #ef4444;
                border-radius: 16px;
                padding: 2rem;
                max-width: 400px;
                text-align: center;
                color: #fff;
            ">
                <div style="font-size: 3rem; margin-bottom: 1rem;">⚠️</div>
                <h2 style="color: #fca5a5; margin-bottom: 1rem;">Error de Navegación</h2>
                <p style="color: #e5e7eb; margin-bottom: 1.5rem;">${message}</p>
                <button onclick="location.reload()" style="
                    background: #3b82f6;
                    color: white;
                    border: none;
                    padding: 0.75rem 1.5rem;
                    border-radius: 8px;
                    font-size: 1rem;
                    font-weight: 600;
                    cursor: pointer;
                ">
                    🔄 Recargar Página
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(errorDiv);
}

export { showCriticalError };

export function goBack() {
    try {
        const navStack = JSON.parse(sessionStorage.getItem('nav_stack') || '[]');
        console.log('[Nav] Stack actual:', navStack);

        if (navStack.length > 0) {
            const previousScreen = navStack.pop();
            sessionStorage.setItem('nav_stack', JSON.stringify(navStack));

            // Verificar que la pantalla existe antes de ir
            if (document.getElementById(previousScreen)) {
                showScreen(previousScreen, true); // true = no guardar en historial al volver
                return;
            }
        }
    } catch (e) {
        console.error('Error al volver atrás:', e);
    }

    // Fallback por defecto: Ir al Menú
    console.log('[Nav] Historial vacío o error, volviendo al menú.');
    showScreen('menu', true);
}

// Función auxiliar para limpiar la UI según la pantalla
function updateInterfaceForScreen(screenId) {
    const headerSection = document.querySelector('.header-section');
    const mobileNav = document.getElementById('mobile-bottom-nav');

    // Configuración por pantalla
    if (screenId === 'menu') {
        if (headerSection) headerSection.classList.remove('hidden');
        if (mobileNav) mobileNav.style.display = 'none'; // O 'flex' si quieres nav en menú
    } else if (screenId === 'game') {
        if (headerSection) headerSection.classList.add('hidden'); // En juego solemos querer espacio
    } else {
        // Pantallas secundarias
        if (headerSection) headerSection.classList.add('hidden');
    }

    // Actualizar sidebars si existen
    import('./sidebars.js').then(mod => {
        if (mod.updateSidebars) mod.updateSidebars(screenId);
    }).catch(() => { });
}

// --- RESTO DE FUNCIONES UI (Mantenemos las utilidades pero sin tocar navegación) ---

export function showToast(message, type = 'info') {
    // Implementación simplificada para asegurar que se ve
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;

    container.appendChild(toast);

    // Forzar reflow
    toast.offsetHeight;
    toast.classList.add('toast-visible');

    setTimeout(() => {
        toast.remove();
    }, 3000);
}

// Stubs para evitar errores de importación en otros ficheros
export function updateMobileNav() { }
export function updateBreadcrumbLabel() { }
export function showSubmenu(id) {
    const submenu = document.getElementById(id);
    if (!submenu) {
        console.error(`[Nav] ❌ Submenu "${id}" no encontrado`);
        return;
    }

    console.log(`[Nav] 📂 Abriendo submenu: ${id}`);

    // 1. Ocultar el menú principal
    const mainMenu = document.getElementById('menu');
    if (mainMenu) {
        mainMenu.classList.remove('active');
        mainMenu.classList.add('hidden');
    }

    // 2. Ocultar cualquier otro submenu activo
    document.querySelectorAll('.submenu.active').forEach(sub => {
        if (sub.id !== id) {
            sub.classList.remove('active');
            sub.classList.add('hidden');
        }
    });

    // 3. Mostrar el submenu solicitado
    submenu.classList.remove('hidden');
    submenu.classList.add('active');

    // 4. Guardar en historial para navegación "volver"
    try {
        let navStack = JSON.parse(sessionStorage.getItem('nav_stack') || '[]');
        if (navStack[navStack.length - 1] !== 'menu') {
            navStack.push('menu');
            sessionStorage.setItem('nav_stack', JSON.stringify(navStack));
        }
    } catch (e) {
        console.warn('[Nav] Error guardando historial:', e);
    }

    console.log(`[Nav] ✅ Submenu "${id}" abierto correctamente`);
}
export function renderPlayerName(p) { return p ? p.name : ''; }
export function renderApp(state, action) {
    // Mantenemos la lógica reactiva básica para actualizar datos
    if (action && action.type === 'UPDATE_HEADER') updateHeader();
}
export function updateHeader() {
    // Lógica simple de header
}
export function hideAppLoader() {
    const loader = document.getElementById('app-loader');
    if (loader) loader.remove();

    // CRÍTICO: Remover clase 'loading' del body para que las pantallas sean visibles
    document.body.classList.remove('loading');
    console.log('[Loader] ✅ Preloader ocultado y clase .loading removida del body');
}
export function applyTheme() {
    // Dejar vacío por ahora para no romper estilos, el CSS se encarga
}

// --- UTILIDADES UI ---

export function toggleFullScreen(elementId) {
    const el = $(elementId);
    if (!el) return;

    el.classList.toggle('fullscreen-mode');

    if (el.classList.contains('fullscreen-mode')) {
        document.body.style.overflow = 'hidden';
    } else {
        document.body.style.overflow = '';
    }
}

// Función para activar fullscreen de toda la página (Modo Zen)
export function togglePageFullscreen() {
    if (!document.fullscreenElement && !document.webkitFullscreenElement && !document.mozFullScreenElement && !document.msFullscreenElement) {
        // Entrar en fullscreen
        const element = document.documentElement;
        if (element.requestFullscreen) {
            element.requestFullscreen();
        } else if (element.webkitRequestFullscreen) {
            element.webkitRequestFullscreen();
        } else if (element.mozRequestFullScreen) {
            element.mozRequestFullScreen();
        } else if (element.msRequestFullscreen) {
            element.msRequestFullscreen();
        }
    } else {
        // Salir de fullscreen
        if (document.exitFullscreen) {
            document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
        } else if (document.mozCancelFullScreen) {
            document.mozCancelFullScreen();
        } else if (document.msExitFullscreen) {
            document.msExitFullscreen();
        }
    }
}

/**
 * Calcula el momentum (tendencia) de un jugador basado en las últimas rondas
 * @param {number} playerIndex - Índice del jugador
 * @param {number} roundsToCheck - Número de rondas a analizar (default: 3)
 * @returns {number} - Pendiente/momentum (positivo = subiendo, negativo = bajando)
 */
function calculateMomentum(playerIndex, roundsToCheck = 3) {
    if (state.gameHistory.length < 2) return 0;

    const recentRounds = state.gameHistory.slice(-roundsToCheck);
    if (recentRounds.length < 2) return 0;

    // Calcular puntos acumulados por ronda
    const scores = [];
    let accumulated = 0;
    const startIndex = state.gameHistory.length - recentRounds.length;

    for (let i = 0; i < startIndex; i++) {
        accumulated += state.gameHistory[i].pts[playerIndex];
    }

    recentRounds.forEach((round, idx) => {
        accumulated += round.pts[playerIndex];
        scores.push(accumulated);
    });

    // Calcular pendiente simple (regresión lineal básica)
    if (scores.length < 2) return 0;

    const n = scores.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;

    scores.forEach((score, idx) => {
        const x = idx + 1;
        sumX += x;
        sumY += score;
        sumXY += x * score;
        sumX2 += x * x;
    });

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    return slope || 0;
}

/**
 * Actualiza El Oráculo: mini-gráfico de tendencia y mensaje dinámico
 */
export function updateOracle() {
    const oracleContainer = $('#oracle-container');
    const oracleMessage = $('#oracle-message');
    const oracleChart = $('#oracle-chart');

    if (!oracleContainer || !oracleMessage || !oracleChart) return;

    // Solo mostrar si hay al menos 2 rondas completadas
    if (!state.gameHistory || state.gameHistory.length < 2) {
        oracleContainer.classList.add('hidden');
        return;
    }

    oracleContainer.classList.remove('hidden');

    // Calcular momentum para todos los jugadores
    const playerMomenta = state.players.map((player, index) => ({
        index,
        name: player.name,
        score: state.scores[index],
        momentum: calculateMomentum(index, 3)
    }));

    // Ordenar por momentum (mejor tendencia primero)
    playerMomenta.sort((a, b) => b.momentum - a.momentum);

    // Obtener los 2 jugadores con mejor momentum
    const top2 = playerMomenta.slice(0, 2);

    // Generar mensaje dinámico
    let message = '';
    if (top2.length > 0 && top2[0].momentum > 2) {
        message = `📈 <span class="player-name">${top2[0].name}</span> está remontando`;
    } else if (top2.length > 0 && top2[0].momentum > 0) {
        message = `✨ <span class="player-name">${top2[0].name}</span> tiene buena inercia`;
    } else if (top2.length > 0 && top2[0].momentum < -2) {
        message = `📉 <span class="player-name">${top2[0].name}</span> está perdiendo terreno`;
    } else {
        // Comparar por puntuación total si no hay momentum claro
        const sortedByScore = [...playerMomenta].sort((a, b) => b.score - a.score);
        if (sortedByScore.length > 0) {
            message = `👑 <span class="player-name">${sortedByScore[0].name}</span> lidera con ${sortedByScore[0].score} puntos`;
        }
    }

    oracleMessage.innerHTML = message || 'Analizando tendencias...';

    // Crear mini-gráfico con Chart.js
    if (window.Chart && oracleChart) {
        const last5Rounds = state.gameHistory.slice(-5);
        const labels = last5Rounds.map((_, idx) => `R${state.gameHistory.length - last5Rounds.length + idx + 1}`);

        // Datos acumulados para los 2 mejores
        const datasets = top2.slice(0, 2).map((player, idx) => {
            const dataPoints = [];
            let accumulated = 0;
            const startIdx = state.gameHistory.length - last5Rounds.length;

            for (let i = 0; i < startIdx; i++) {
                accumulated += state.gameHistory[i].pts[player.index];
            }

            last5Rounds.forEach(round => {
                accumulated += round.pts[player.index];
                dataPoints.push(accumulated);
            });

            const colors = ['#00d2ff', '#ff0099', '#ffff00', '#00e676'];
            return {
                label: player.name,
                data: dataPoints,
                borderColor: colors[idx % colors.length],
                backgroundColor: colors[idx % colors.length] + '40',
                borderWidth: 2,
                pointRadius: 2,
                pointHoverRadius: 4,
                tension: 0.3
            };
        });

        // Destruir gráfico anterior si existe
        if (state.oracleChart) {
            state.oracleChart.destroy();
        }

        state.oracleChart = new Chart(oracleChart, {
            type: 'line',
            data: { labels, datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: { enabled: true }
                },
                scales: {
                    x: { display: false },
                    y: { display: false }
                },
                elements: {
                    point: { radius: 0, hoverRadius: 4 }
                },
                animation: { duration: 0 }
            }
        });
    }
}

export function showRulesModal() {
    // Stub para evitar errores
}

export function applyAtmosphere() {
    // Stub para evitar errores
}

export function showMicroConfirm() {
    // Stub para evitar errores
}

export function showEpicMoment() {
    // Stub para evitar errores
}

export function showConfirmModal() {
    // Stub para evitar errores
    return Promise.resolve(false);
}