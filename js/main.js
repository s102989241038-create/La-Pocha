/* MAIN.JS - BOOTSTRAPPER */
console.log('🚀 Main JS loading with Modular Architecture');

// 1. Theme Initialization (Critical to prevent FOUC)
// Keeping this inline as it needs to run ASAP
(function loadSavedTheme() {
    try {
        const savedTheme = localStorage.getItem('user_theme_pref') || 'light';
        let savedAtmosphere = localStorage.getItem('pochaAtmosphere') || savedTheme;

        // FIX CRÍTICO: Eliminar Taberna (migración forzosa)
        if (savedAtmosphere === 'taberna') {
            console.log('🧹 [Bootstrap] Migrando Taberna -> Casino');
            savedAtmosphere = 'casino';
            localStorage.setItem('pochaAtmosphere', 'casino');
        }

        console.log('🎨 [Bootstrap] Restoring theme:', savedTheme, 'atmosphere:', savedAtmosphere);

        const html = document.documentElement;
        const body = document.body;

        // Clean previous theme classes
        body.classList.remove('dark', 'light', 'casino', 'casino-royale', 'cyberpunk', 'taberna');

        // Apply theme based on saved preference
        if (savedTheme === 'light' && savedAtmosphere === 'light') {
            // Pure Light Mode
            html.setAttribute('data-theme', 'light');
            body.setAttribute('data-theme', 'light');
            body.removeAttribute('data-atmosphere');
            body.classList.add('light');
        } else if (savedAtmosphere === 'dark' || savedTheme === 'dark') {
            // Pure Dark Mode
            html.setAttribute('data-theme', 'dark');
            body.setAttribute('data-theme', 'dark');
            body.removeAttribute('data-atmosphere');
            body.classList.add('dark');
        } else {
            // Atmosphere modes (casino, cyberpunk) - TABERNA BLOQUEADO
            // Doble verificación: si todavía es taberna aquí, forzar casino
            if (savedAtmosphere === 'taberna') {
                savedAtmosphere = 'casino';
            }

            html.setAttribute('data-theme', 'dark'); // Base theme is dark
            body.removeAttribute('data-theme');
            body.setAttribute('data-atmosphere', savedAtmosphere);
            body.classList.add('dark', savedAtmosphere);
        }

        console.log('🎨 [Bootstrap] Theme applied:', {
            'data-theme': body.getAttribute('data-theme'),
            'data-atmosphere': body.getAttribute('data-atmosphere'),
            'classes': body.className
        });
    } catch (e) {
        console.error('Theme init failed', e);
        // Fallback to light mode
        document.documentElement.setAttribute('data-theme', 'light');
        document.body.classList.add('light');
    }
})();

// 2. Imports
import { dispatch, getState, subscribe } from './state/store.js';
import { init as initInput, setupNewGameScreen } from './controllers/InputController.js';
import * as GameLoop from './core/GameLoop.js';
import { initFirebase } from './infrastructure/auth.js';
import { setLanguage } from './infrastructure/i18n.js';
import { showScreen, updateHeader, showToast, hideAppLoader, renderApp } from './ui/core.js';
import { restoreState } from './state/actions.js';

// 3. Reactive UI Subscription
subscribe((state, action, prevState) => {
    // Call the orchestration layer
    renderApp(state, action, prevState);
});

// 3. Initialization Logic
async function startApp() {
    console.log('%c🚀 Iniciando App (Modo Robusto)...', 'color: #3b82f6; font-weight: bold');

    try {
        // CRÍTICO: Remover todas las clases .hidden-init que pueden estar en el HTML
        console.log('[Init] 🧹 Limpiando clases .hidden-init...');
        document.querySelectorAll('.hidden-init').forEach(el => {
            el.classList.remove('hidden-init');
            console.log('[Init] ✅ Removida .hidden-init de:', el.id || el.tagName);
        });

        // Initialize Auth
        await initFirebase();

        // Initialize Input Controller (Listeners)
        console.log('🔌 Calling initInput()...');
        initInput();

        // Initialize Language
        // (Defaults to ES, logic for saved language usually in i18n or state)
        // dispatch(setLanguage('es')); // Example

        // 4. Session Restoration
        try {
            const savedSession = localStorage.getItem('pocha_current_session');
            if (savedSession) {
                const session = JSON.parse(savedSession);

                // Validación estricta: verificar que la sesión tenga datos válidos
                const isValidSession = session
                    && session.currentGameId
                    && !session.isFinished
                    && session.game?.players?.length >= 2  // Al menos 2 jugadores
                    && session.game?.cards > 0;             // Cartas > 0

                if (isValidSession) {
                    // Restore state to store
                    dispatch(restoreState(session));

                    // Navigate to correct screen
                    // Use session.currentScreen or default to 'game'
                    const screen = session.currentScreen || 'game';
                    // If in game, ensure GameLoop state is synced if needed (store handles it)

                    // Show screen logic
                    if (screen === 'game') {
                        showScreen('game');
                        updateHeader();
                        // trigger resume logic if specific
                    } else {
                        showScreen(screen);
                    }
                    showToast('Sesión restaurada', 'info');
                } else {
                    // Sesión inválida o corrupta - limpiar
                    console.warn('Sesión corrupta detectada, limpiando...');
                    GameLoop.clearCurrentSession();
                    setupNewGameScreen(); // Show setup or welcome
                    showScreen('menu'); // Default start
                }
            } else {
                // No session, show default
                console.log('[Init] 📋 No hay sesión guardada, mostrando menú principal...');
                showScreen('menu'); // Or welcome if not auth
                setupNewGameScreen();
            }
        } catch (e) {
            console.error('[Init] ❌ Session restore failed:', e);
            setupNewGameScreen();
            showScreen('menu');
        }

    } catch (error) {
        console.error('%c❌ Error fatal en arranque:', 'color: #ef4444; font-weight: bold', error);
        // Mostrar el menú aunque haya error
        showScreen('menu');
    } finally {
        // 6. Finalize Bootstrapping
        console.log('[Init] 🎉 App inicializada, ocultando loader...');
        hideAppLoader();

        // VERIFICACIÓN FINAL: Asegurar que el menú está visible
        setTimeout(() => {
            const menu = document.getElementById('menu');
            if (menu) {
                const computedStyle = window.getComputedStyle(menu);
                const isVisible = computedStyle.display !== 'none' && computedStyle.opacity !== '0' && computedStyle.visibility !== 'hidden';

                if (isVisible) {
                    console.log('%c[Init] ✅ Menú principal visible correctamente', 'color: #10b981; font-weight: bold');
                } else {
                    console.error('%c[Init] ❌ PROBLEMA: Menú principal NO es visible', 'color: #ef4444; font-weight: bold');
                    console.error('[Init] 🔍 Estado del menú:', {
                        display: computedStyle.display,
                        opacity: computedStyle.opacity,
                        visibility: computedStyle.visibility,
                        classes: menu.className
                    });
                }
            } else {
                console.error('%c[Init] ❌ ERROR CRÍTICO: No existe elemento #menu en el DOM', 'color: #ef4444; font-weight: bold');
            }
        }, 500);
    }
}

// Lógica de arranque universal (funciona aunque el evento ya haya pasado)
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startApp);
} else {
    startApp();
}

// Debug
window.__POCHA_DEBUG__ = true;