/* CONTROLLERS/INPUTCONTROLLER.JS
   Handles all user input (Mouse, Keyboard, Touch).
   Maps events to GameLoop actions or UI updates.
*/

import * as GameLoop from '../core/GameLoop.js';
import { dispatch, getState } from '../state/store.js';
import {
    resetGame,
    setGameMode,
    updateSettings,
    undoAction,
    setGameDirection,
    setPlayers,
    setDeck
} from '../state/actions.js';
import {
    showToast,
    showConfirmModal,
    showScreen,
    showSubmenu,
    updateHeader,
    applyTheme
} from '../ui/core.js';
import { t } from '../infrastructure/i18n.js';
import { $, $$, updateDeckOptions, addPlayerInput, updateRoundTable } from '../utils.js';
import { initBids, setActiveBidder } from '../ui/bids.js';
import { showResults } from '../ui/results.js';
import { initBotSetupUI, resetBotConfig, enableAIModeInSetup, setupAIModeGame } from '../ui/bot-setup.js';
import { renderGlobalStatsTable } from '../ui/charts.js';
// Static imports for stability in local file protocol
import { renderProfileScreen } from '../ui/profile-screen.js';
import { renderAchievementsScreen } from '../ui/achievements-ui.js';
import { renderHistoryEmptyState, shouldShowEmptyState } from '../ui/history-empty-state.js';

const getGame = () => getState().game;
const getSettings = () => getState().settings;

export function init() {
    console.log('🎮 InputController inicializado y escuchando...');
    setupDelegatedListeners();
    setupGlobalListeners();
    setupThemeListeners();
    // Setup initial screen inputs if needed
}

export function setupNewGameScreen() {
    initBotSetupUI();
    try {
        const savedPlayers = JSON.parse(localStorage.getItem('pochaPlayers')) || [];
        const container = document.getElementById('player-inputs');
        if (container) {
            container.innerHTML = '';
            if (savedPlayers.length > 0) {
                savedPlayers.forEach(p => addPlayerInput(p.name));
            } else {
                addPlayerInput(''); addPlayerInput('');
            }
        }
    } catch (e) {
        const c = document.getElementById('player-inputs');
        if (c) {
            c.innerHTML = '';
            addPlayerInput(''); addPlayerInput('');
        }
    }

    const hitBase = document.getElementById('hit-base');
    const hitTrick = document.getElementById('hit-trick');
    const missTrick = document.getElementById('miss-trick');
    const s = getSettings();
    if (hitBase && s.scoring?.hitBase) hitBase.value = s.scoring.hitBase;
    if (hitTrick && s.scoring?.hitPerTrick) hitTrick.value = s.scoring.hitPerTrick;
    if (missTrick && s.scoring?.missPerTrick) missTrick.value = s.scoring.missPerTrick;

    import('../ui/house-rules-ui.js').then(({ renderHouseRules }) => renderHouseRules());
    updateDeckOptions();
    validateStartButton();
    setTimeout(() => updateRoundTable(), 100);

    // Setup deck editing buttons
    setupDeckEditListeners();

    // Add input validation listeners
    setTimeout(() => {
        const inputs = document.querySelectorAll('.player-name');
        inputs.forEach(input => {
            input.addEventListener('input', validateStartButton);
        });
    }, 100);
}

function setupGlobalListeners() {
    // Listeners not fitting into simple delegation (e.g. custom events)
    // Listeners not fitting into simple delegation (e.g. custom events)
    document.addEventListener('pocha:finish-round', (e) => {
        const { editContext } = e.detail || {};
        if (editContext) GameLoop.finishEditingRound(editContext);
        else GameLoop.finishRound();
    });

    // Nuevo listener para finalizar apuestas (Conecta botón Continuar)
    document.addEventListener('pocha:finish-bidding', () => {
        console.log('✅ Bidding finished (Event received)');
        const bids = document.getElementById('bids');
        if (bids) bids.classList.add('hidden'); // Ocultar overlay
        showToast('¡A jugar! Introduce los resultados', 'info'); // Mensaje más preciso

        // Mostrar pantalla de resultados
        showResults();
    });

    // Inputs that need 'change' or 'input' events (not just click)
    const deckSelect = document.getElementById('deck');
    if (deckSelect) {
        deckSelect.addEventListener('change', () => {
            updateDeckOptions();
            updateRoundTable();
        });
    }

    // Direction handling (Pure state)
    const directionSelect = document.getElementById('direction');
    if (directionSelect) {
        directionSelect.addEventListener('change', (e) => {
            dispatch(setGameDirection(e.target.value));
            import('../ui/core.js').then(({ updateHeader }) => updateHeader());
        });
    }

    // Dynamic Bids logic (handled via delegation in ui/bidsjs usually, but here we have a global click for 'bids-ok')
    // We can merge this into our main delegation if we add data-action="submit-bids" to #bids-ok

    // Timer Pause Button
    const pauseBtn = document.getElementById('pause-timer-btn');
    if (pauseBtn) {
        pauseBtn.addEventListener('click', () => {
            GameLoop.toggleGameTimer();
        });
    }

    // Close profile menu when clicking outside
    document.addEventListener('click', (e) => {
        const profileWrapper = document.querySelector('.profile-menu-wrapper');
        const menu = document.getElementById('profile-dropdown-menu');

        if (profileWrapper && menu && !menu.classList.contains('hidden')) {
            // Check if click was outside the wrapper
            if (!profileWrapper.contains(e.target)) {
                menu.classList.add('hidden');
            }
        }
    });
}

function setupDelegatedListeners() {
    document.addEventListener('click', (e) => {
        const target = e.target.closest('[data-action]');
        if (!target) return;

        // Skip if disabled
        if (target.disabled) return;

        e.preventDefault();
        e.stopImmediatePropagation(); // Evitar que otros listeners (como el de cerrar el menú) se ejecuten antes
        e.stopPropagation();

        const action = target.dataset.action;
        console.log('👆 Click en:', target, 'Action:', action);
        handleAction(action, target);
    });
}

async function handleAction(action, target) {
    switch (action) {
        case 'main-start':
        case 'start-game-main': // Fallback legacy
            handleStartGameMain(target);
            break;

        case 'main-restart':
            handleRestartGame();
            break;

        case 'reset-game':
            handleResetGame();
            break;

        case 'start-game':
            // CRÍTICO: Guardar jugadores y baraja antes de iniciar partida
            const playerInputs = document.querySelectorAll('.player-name');
            const players = Array.from(playerInputs)
                .map(input => ({ name: input.value.trim() }))
                .filter(p => p.name.length > 0);

            if (players.length < 2) {
                showToast('Mínimo 2 jugadores', 'warning');
                return;
            }

            // Guardar jugadores en el store
            dispatch(setPlayers(players));

            // Guardar baraja en el store
            const deckSelect = document.getElementById('deck');
            if (deckSelect) {
                dispatch(setDeck(parseInt(deckSelect.value) || 40));
            }

            console.log('[Input] ✅ Jugadores guardados:', players.map(p => p.name));

            // Ahora iniciar el juego
            GameLoop.startGame();
            break;

        case 'start-round': // Alias?
            GameLoop.startGame();
            break;

        case 'undo':
            GameLoop.handleUndoAction();
            break;

        case 'exit-menu':
            showContextualExitConfirm();
            break;

        case 'confirm-exit-game':
            console.log('✅ Ejecutando salida del juego...');
            document.getElementById('exit-game-modal').classList.add('hidden');
            GameLoop.clearCurrentSession(); // Optional: Clear session if fully quitting
            showScreen('menu'); // Go back to main menu
            break;

        case 'cancel-exit-game':
            document.getElementById('exit-game-modal').classList.add('hidden');
            break;

        case 'continue-yes':
            document.getElementById('continue-modal').classList.add('hidden');
            const g = getGame();
            if (g.gameMode === 'normal') {
                const dirEl = document.getElementById('direction');
                if (dirEl) dirEl.value = 'down';
            }
            GameLoop.nextRound();
            break;

        case 'continue-no':
            document.getElementById('continue-modal').classList.add('hidden');
            GameLoop.finalizeGame();
            break;

        case 'add-player':
            addPlayerInput();
            break;

        case 'go-back':
            const currentScreen = document.querySelector('.screen:not(.hidden)');
            if (currentScreen && currentScreen.id === 'game') {
                // Confirmar salida si hay partida activa
                showContextualExitConfirm();
            } else {
                // Usar navegación contextual hacia atrás
                import('../ui/core.js').then(({ goBack }) => {
                    goBack();
                });
            }
            break;

        case 'toggle-profile-menu':
            const menu = document.getElementById('profile-dropdown-menu');
            if (menu) menu.classList.toggle('hidden');
            break;

        // New cases for navigation
        case 'guest-login':
            import('../infrastructure/auth.js').then(({ setGuestMode }) => {
                setGuestMode(true);
                showScreen('menu');
                showToast('Modo invitado activado', 'info');
            });
            break;

        case 'setup-game':
            const mode = target.dataset.mode;
            dispatch(setGameMode(mode));
            showScreen('setup');
            setupNewGameScreen();
            break;

        case 'view-history':
            showScreen('history-menu');
            showSubmenu('registry-submenu');
            // Render empty state if no games played
            showSubmenu('registry-submenu');
            // Render empty state if no games played
            if (shouldShowEmptyState()) {
                renderHistoryEmptyState();
            }
            break;

        case 'view-profile':
            showScreen('profile-menu');
            // Render profile with dynamic data
            try {
                renderProfileScreen();
            } catch (error) {
                console.error("Error rendering profile:", error);
                showToast("Error al cargar perfil", "error");
            }
            break;

        case 'view-settings':
            showScreen('settings-menu');
            break;

        case 'view-achievements':
            showScreen('achievements-menu');
            // Render achievements when screen is shown
            renderAchievementsScreen();
            break;

        case 'login':
            showToast('Próximamente', 'info');
            break;

        case 'organize-table':
            showOrganizeTableModal();
            break;

        case 'open-ai-mode':
            showSubmenu('ai-mode-submenu');
            break;

        case 'setup-ai-game':
            // Limpiar cualquier sesión anterior para evitar conflictos
            GameLoop.clearCurrentSession();
            dispatch(resetGame());

            const aiMode = target.dataset.mode;
            dispatch(setGameMode(aiMode));
            showScreen('setup');
            // Inicializar UI base (sin cargar jugadores guardados)
            initBotSetupUI();
            import('../ui/house-rules-ui.js').then(({ renderHouseRules }) => renderHouseRules());
            setupDeckEditListeners();
            // Configurar jugadores específicos para modo IA
            setupAIModeGame(addPlayerInput);
            updateDeckOptions();
            validateStartButton();
            setTimeout(() => updateRoundTable(), 100);
            break;

        case 'play-card':
            const cardIndex = parseInt(target.dataset.index);
            if (!isNaN(cardIndex)) {
                import('../core/GameLoop.js').then(({ handleHumanCardPlay }) => {
                    handleHumanCardPlay(cardIndex);
                });
            }
            break;

        case 'submit-bid':
            const bidVal = parseInt(target.dataset.bid);
            if (!isNaN(bidVal)) {
                import('../core/GameLoop.js').then(({ handleHumanBidInput }) => {
                    handleHumanBidInput(bidVal);
                });
            }
            break;

        case 'submit-bids':
            // Verificar si estamos en Modo IA (bots habilitados)
            import('../ui/bot-setup.js').then(async ({ getBotConfig }) => {
                const botConfig = getBotConfig();
                const isAIMode = botConfig && botConfig.enabled;

                if (isAIMode) {
                    // Modo IA: Mostrar UI de juego de bazas
                    const { initCardsUI, showCardsPlaySection } = await import('../ui/cards-ui.js');

                    // Inicializar UI de cartas (usando el estado ya existente)
                    initCardsUI();
                    showCardsPlaySection();
                } else {
                    // Modo normal: ir a la pantalla de resultados
                    import('../ui/results.js').then(({ showResults }) => {
                        showResults();
                    });
                }
            });
            break;

        // Add more actions here as we migrate them
    }
}

// Action Handlers

function handleStartGameMain(btn) {
    // Logic from previous listener
    // Note: The button might have data-action but also data-mode or similar in future?
    // For now it just opens submenu or resumes.
    // Ensure we handle "Resume" logic if we are "Continuing".
    // But index.html defines it with fixed action. context updates it?
    // The main.js updated the button *action*?
    // "const action = startGameMainBtn.dataset.action || 'new';"
    // So the data-action ITSELF might be 'continue'?
    // If so, our switch needs 'continue' case.

    // Check if the button instance is set to 'continue' mode via dataset
    // (The UI updates this dataset in updateContextualMenu)

    // Actually, updateContextualMenu in main.js used to set `dataset.action`.
    // We should assume that logic still exists or needs to be ported.
    // If it's pure delegation, we read the current value.
    // If the value is 'continue', it comes here?
    // Wait, if dataset.action='continue', then switch(action) hits 'continue'.
    // We need to add that case.

    // HOWEVER, I hardcoded 'main-start' in index.html.
    // The UI logic must update data-action to 'continue' if a game is active.
    // Or we handle 'main-start' and check state.

    // Better: Handle 'main-start' and check if we should resume or new.
    // But `updateContextualMenu` changes the text and icon.
    // Let's assume for now it stays 'main-start' and we check state here, OR we support 'continue' action if the UI updates it.

    // Checking Game State:
    const activeSession = JSON.parse(localStorage.getItem('pocha_current_session'));
    if (activeSession && activeSession.currentGameId && !activeSession.isFinished) {
        // Resume
        console.warn("Resuming game logic delegated...");
        dispatch({ type: 'RESTORE_STATE', payload: activeSession });
        showScreen(activeSession.currentScreen || 'game');
    } else {
        showSubmenu('new-game-submenu');
    }
}

function handleRestartGame() {
    // Check if game active
    if (getGame().currentGameId) {
        showConfirmModal(
            '¿Iniciar nueva partida?',
            'La actual se guardará en historial.'
        ).then(confirmed => {
            if (confirmed) {
                GameLoop.saveGameToHistory(false);
                dispatch(resetGame());
                GameLoop.clearCurrentSession();
                resetBotConfig();
                setTimeout(() => {
                    showScreen('menu');
                }, 50);
                showToast('Nueva partida iniciada.', 'success');
            }
        });
    }
}

async function handleResetGame() {
    const confirmed = await showConfirmModal(
        'Nueva Partida',
        '¿Estás seguro? Esto limpiará todos los datos.'
    );
    if (confirmed) {
        dispatch(resetGame());
        GameLoop.clearCurrentSession();
        resetBotConfig();
        setTimeout(() => {
            showScreen('setup');
            setupNewGameScreen();
            showToast('Listo para nueva partida', 'success');
        }, 300);
    }
}

// --- LOCAL HELPERS ---

function validateStartButton() {
    const inputs = document.querySelectorAll('.player-row .player-name');
    const players = Array.from(inputs).filter(i => i.value.trim().length > 0);
    const startBtn = document.getElementById('start');
    if (startBtn) startBtn.disabled = players.length < 2;
}

function setupDeckEditListeners() {
    const editBtn = document.getElementById('edit-deck-btn');
    const saveBtn = document.getElementById('save-deck-btn');
    const minusBtn = document.getElementById('deck-minus-btn');
    const plusBtn = document.getElementById('deck-plus-btn');
    const customInput = document.getElementById('custom-deck-input');
    const deckDisplay = document.getElementById('deck-display');
    const deckEdit = document.getElementById('deck-edit');

    if (editBtn) {
        editBtn.onclick = () => {
            deckDisplay.classList.add('hidden');
            deckEdit.classList.remove('hidden');
            const deckSelect = document.getElementById('deck');
            if (customInput && deckSelect) {
                customInput.value = deckSelect.value || 40;
            }
        };
    }

    if (saveBtn) {
        saveBtn.onclick = () => {
            const value = parseInt(customInput?.value || 40);
            if (value >= 10 && value <= 60) {
                updateDeckOptions(value);
                deckEdit.classList.add('hidden');
                deckDisplay.classList.remove('hidden');
                updateRoundTable();
                showToast(`Baraja configurada: ${value} cartas`, 'success');
            } else {
                showToast('El número de cartas debe estar entre 10 y 60', 'warning');
            }
        };
    }

    if (minusBtn && customInput) {
        minusBtn.onclick = () => {
            const val = parseInt(customInput.value || 40);
            if (val > 10) customInput.value = val - 1;
        };
    }

    if (plusBtn && customInput) {
        plusBtn.onclick = () => {
            const val = parseInt(customInput.value || 40);
            if (val < 60) customInput.value = val + 1;
        };
    }
}




function showContextualExitConfirm() {
    const modal = document.getElementById('exit-game-modal');
    if (!modal) return;
    const game = getGame();
    let msg = '¿Seguro que quieres salir?';
    if (game.scores && game.scores.length > 0 && !game.isFinished) {
        const max = Math.max(...game.scores);
        if (game.scores[0] === max) msg = `Vas ganando (${max} pts). ¿Salir?`;
    }
    const p = modal.querySelector('p');
    if (p) p.textContent = msg;
    modal.classList.remove('hidden');
    // Using delegation for these buttons now!
}


function setupHistoryEvents() {
    // Placeholder
}


function setupThemeListeners() {
    console.log('🎨 Iniciando listeners de temas...');
    const selectors = ['atmosphere-selector', 'atmosphere-selector-welcome', 'atmosphere-selector-system'];

    // 1. Recuperar preferencia o usar default
    const saved = localStorage.getItem('user_theme_pref') || 'casino';

    // 2. Aplicar tema inmediatamente para asegurar consistencia
    applyThemeToApp(saved);

    selectors.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            // Sincronizar valor
            el.value = saved;

            // Escuchar cambios
            el.addEventListener('change', (e) => {
                const newTheme = e.target.value;
                console.log('🔄 Cambio de tema detectado:', newTheme);
                // 1. Guardar y Aplicar
                localStorage.setItem('user_theme_pref', newTheme);
                applyThemeToApp(newTheme);

                // Sincronizar los otros selectores
                selectors.forEach(otherId => {
                    const otherEl = document.getElementById(otherId);
                    if (otherEl && otherEl !== el) otherEl.value = newTheme;
                });
            });
        }
    });
}

// Helper para aplicar el tema
function applyThemeToApp(themeName) {
    // BLOQUEO: Nunca permitir taberna
    if (themeName === 'taberna') {
        themeName = 'casino';
        // Actualizar localStorage para que no vuelva
        localStorage.setItem('pochaAtmosphere', 'casino');
    }

    const isDark = ['casino', 'cyberpunk', 'dark'].includes(themeName);
    const baseMode = isDark ? 'dark' : 'light';

    document.documentElement.setAttribute('data-theme', baseMode);
    document.body.setAttribute('data-atmosphere', themeName);

    // Limpieza de clases antiguas y aplicación de nuevas
    document.body.classList.remove('light', 'dark', 'casino', 'cyberpunk');
    document.body.classList.add(baseMode);
    if (themeName !== 'light' && themeName !== 'dark') {
        document.body.classList.add(themeName);
    }

    showToast(`Ambiente: ${themeName.toUpperCase()}`, 'info');
}

function showOrganizeTableModal() {
    const modal = document.getElementById('organize-table-modal');
    if (!modal) {
        console.error('Modal de organizar mesa no encontrado');
        showToast('Error: Modal no encontrado', 'error');
        return;
    }

    // Get current players
    const playerInputs = document.querySelectorAll('.player-name');
    const players = Array.from(playerInputs)
        .filter(input => input && input.value !== undefined)
        .map(input => input.value.trim())
        .filter(name => name.length > 0);

    if (players.length < 2) {
        showToast('Añade al menos 2 jugadores primero', 'warning');
        return;
    }

    // Import and populate modal
    import('../ui/organize-table-modal.js').then(({ populateModal }) => {
        modal.classList.remove('hidden');
        populateModal(players);
    }).catch(err => {
        console.error('Error cargando módulo de organización:', err);
        showToast('Error al abrir organizar mesa', 'error');
    });
}
