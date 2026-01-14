/* UI-BOT-SETUP.JS
   UI para configurar bots antes de iniciar una partida
*/

import { $, $$ } from '../utils.js';
import { createBot, DIFFICULTIES, PERSONALITIES } from '../ai/index.js';
import { getActionDispatcher } from '../ai/index.js';

/**
 * Configuración de bots para la partida
 */
let botConfig = {
    enabled: false,
    bots: new Map() // playerIndex -> { difficulty, personality }
};

/**
 * Inicializa la UI de configuración de bots
 */
export function initBotSetupUI() {
    const container = $('#bot-config-container');
    const toggle = $('#enable-bots-toggle');

    if (!container || !toggle) return;

    // Listener para toggle
    toggle.addEventListener('change', (e) => {
        botConfig.enabled = e.target.checked;
        updateBotConfigUI();
    });

    // Inicializar UI
    updateBotConfigUI();
}

/**
 * Actualiza la UI de configuración de bots
 */
export function updateBotConfigUI() {
    const container = $('#bot-config-container');
    if (!container) return;

    // Obtener jugadores actuales
    const playerInputs = $$('.player-row');
    if (playerInputs.length === 0) {
        container.innerHTML = '<p style="opacity: 0.6; font-size: 0.9rem;">Añade jugadores primero</p>';
        return;
    }

    if (!botConfig.enabled) {
        container.innerHTML = '<p style="opacity: 0.6; font-size: 0.9rem;">Habilita los bots para configurarlos</p>';
        return;
    }

    // Crear UI para cada jugador
    let html = '<div style="display: flex; flex-direction: column; gap: 1rem;">';

    playerInputs.forEach((playerRow, index) => {
        const playerNameInput = playerRow.querySelector('.player-name');
        const playerName = playerNameInput ? playerNameInput.value.trim() : `Jugador ${index + 1}`;

        const currentBotConfig = botConfig.bots.get(index) || {
            isBot: false,
            difficulty: 'normal',
            personality: 'BALANCED'
        };

        html += `
            <div class="bot-config-row glass-panel p-3" style="border: 1px solid var(--glass-border); border-radius: 8px;">
                <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.75rem;">
                    <label style="display: flex; align-items: center; gap: 0.5rem; font-weight: 600;">
                        <input type="checkbox" class="bot-toggle" data-player-index="${index}" 
                            ${currentBotConfig.isBot ? 'checked' : ''}
                            style="width: 18px; height: 18px; cursor: pointer;">
                        <span>${playerName || `Jugador ${index + 1}`}</span>
                    </label>
                </div>
                <div class="bot-config-options" data-player-index="${index}" 
                    style="display: ${currentBotConfig.isBot ? 'flex' : 'none'}; flex-direction: column; gap: 0.75rem; margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid rgba(255,255,255,0.1);">
                    <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                        <label style="font-size: 0.9rem; opacity: 0.8;">Dificultad:</label>
                        <select class="bot-difficulty" data-player-index="${index}" 
                            style="padding: 0.5rem; border-radius: 6px; background: var(--glass-bg); border: 1px solid var(--glass-border); color: var(--text);">
                            <option value="easy" ${currentBotConfig.difficulty === 'easy' ? 'selected' : ''}>Fácil</option>
                            <option value="normal" ${currentBotConfig.difficulty === 'normal' ? 'selected' : ''}>Normal</option>
                            <option value="hard" ${currentBotConfig.difficulty === 'hard' ? 'selected' : ''}>Difícil</option>
                            <option value="expert" ${currentBotConfig.difficulty === 'expert' ? 'selected' : ''}>Experto</option>
                        </select>
                    </div>
                    <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                        <label style="font-size: 0.9rem; opacity: 0.8;">Personalidad:</label>
                        <select class="bot-personality" data-player-index="${index}"
                            style="padding: 0.5rem; border-radius: 6px; background: var(--glass-bg); border: 1px solid var(--glass-border); color: var(--text);">
                            <option value="BALANCED" ${currentBotConfig.personality === 'BALANCED' ? 'selected' : ''}>Equilibrado</option>
                            <option value="CONSERVATIVE" ${currentBotConfig.personality === 'CONSERVATIVE' ? 'selected' : ''}>Conservador</option>
                            <option value="KAMIKAZE" ${currentBotConfig.personality === 'KAMIKAZE' ? 'selected' : ''}>Kamikaze</option>
                            <option value="CALCULATOR" ${currentBotConfig.personality === 'CALCULATOR' ? 'selected' : ''}>Calculador</option>
                            <option value="CHAOTIC" ${currentBotConfig.personality === 'CHAOTIC' ? 'selected' : ''}>Caótico</option>
                            <option value="VENGEFUL" ${currentBotConfig.personality === 'VENGEFUL' ? 'selected' : ''}>Vengativo</option>
                            <option value="BLUFFER" ${currentBotConfig.personality === 'BLUFFER' ? 'selected' : ''}>Bluffer</option>
                        </select>
                    </div>
                    <div class="bot-preview" data-player-index="${index}" style="font-size: 0.85rem; opacity: 0.7; padding: 0.5rem; background: rgba(255,255,255,0.05); border-radius: 4px;">
                        ${getPersonalityPreview(currentBotConfig.personality, currentBotConfig.difficulty)}
                    </div>
                </div>
            </div>
        `;
    });

    html += '</div>';
    container.innerHTML = html;

    // Añadir listeners
    setupBotConfigListeners();
}

/**
 * Configura los listeners de la UI de bots
 */
function setupBotConfigListeners() {
    // Toggle de bot por jugador
    $$('.bot-toggle').forEach(toggle => {
        toggle.addEventListener('change', (e) => {
            const playerIndex = parseInt(e.target.dataset.playerIndex);
            const isBot = e.target.checked;

            if (isBot) {
                // Inicializar configuración por defecto
                if (!botConfig.bots.has(playerIndex)) {
                    botConfig.bots.set(playerIndex, {
                        isBot: true,
                        difficulty: 'normal',
                        personality: 'BALANCED'
                    });
                } else {
                    botConfig.bots.get(playerIndex).isBot = true;
                }
            } else {
                // Desactivar bot
                if (botConfig.bots.has(playerIndex)) {
                    botConfig.bots.get(playerIndex).isBot = false;
                }
            }

            // Mostrar/ocultar opciones
            const options = $(`.bot-config-options[data-player-index="${playerIndex}"]`);
            if (options) {
                options.style.display = isBot ? 'flex' : 'none';
            }

            updateBotPreview(playerIndex);
        });
    });

    // Selector de dificultad
    $$('.bot-difficulty').forEach(select => {
        select.addEventListener('change', (e) => {
            const playerIndex = parseInt(e.target.dataset.playerIndex);
            const difficulty = e.target.value;

            if (botConfig.bots.has(playerIndex)) {
                botConfig.bots.get(playerIndex).difficulty = difficulty;
            }

            updateBotPreview(playerIndex);
        });
    });

    // Selector de personalidad
    $$('.bot-personality').forEach(select => {
        select.addEventListener('change', (e) => {
            const playerIndex = parseInt(e.target.dataset.playerIndex);
            const personality = e.target.value;

            if (botConfig.bots.has(playerIndex)) {
                botConfig.bots.get(playerIndex).personality = personality;
            }

            updateBotPreview(playerIndex);
        });
    });
}

/**
 * Actualiza la vista previa de un bot
 */
function updateBotPreview(playerIndex) {
    const preview = $(`.bot-preview[data-player-index="${playerIndex}"]`);
    if (!preview) return;

    const config = botConfig.bots.get(playerIndex);
    if (!config || !config.isBot) {
        preview.textContent = '';
        return;
    }

    preview.innerHTML = getPersonalityPreview(config.personality, config.difficulty);
}

/**
 * Obtiene el texto de vista previa de una personalidad
 */
function getPersonalityPreview(personality, difficulty) {
    const personalityNames = {
        'BALANCED': 'Equilibrado',
        'CONSERVATIVE': 'Conservador',
        'KAMIKAZE': 'Kamikaze',
        'CALCULATOR': 'Calculador',
        'CHAOTIC': 'Caótico',
        'VENGEFUL': 'Vengativo',
        'BLUFFER': 'Bluffer'
    };

    const difficultyNames = {
        'easy': 'Fácil',
        'normal': 'Normal',
        'hard': 'Difícil',
        'expert': 'Experto'
    };

    const personalityDesc = {
        'BALANCED': 'Juega de forma equilibrada',
        'CONSERVATIVE': 'Evita riesgos, juega seguro',
        'KAMIKAZE': 'Muy agresivo, apuesta alto',
        'CALCULATOR': 'Estratégico y calculador',
        'CHAOTIC': 'Impredecible y caótico',
        'VENGEFUL': 'Recuerda derrotas y busca venganza',
        'BLUFFER': 'Engaña constantemente'
    };

    return `
        <strong>${personalityNames[personality]}</strong> (${difficultyNames[difficulty]})<br>
        <span style="font-size: 0.8rem;">${personalityDesc[personality]}</span>
    `;
}

/**
 * Registra los bots configurados en el dispatcher
 */
export function registerConfiguredBots() {
    const dispatcher = getActionDispatcher();

    // Limpiar bots anteriores
    dispatcher.clearAllBots();

    if (!botConfig.enabled) {
        return;
    }

    // Registrar cada bot configurado
    botConfig.bots.forEach((config, playerIndex) => {
        if (config.isBot) {
            // Obtener nombre del jugador si está disponible
            const playerInputs = $$('.player-row');
            const playerRow = playerInputs[playerIndex];
            const playerNameInput = playerRow ? playerRow.querySelector('.player-name') : null;
            const playerName = playerNameInput ? playerNameInput.value.trim() : `Bot ${playerIndex + 1}`;

            const bot = createBot({
                name: playerName || `Bot ${playerIndex + 1}`,
                difficulty: config.difficulty,
                personality: config.personality // Puede ser string o instancia
            });

            dispatcher.registerBot(playerIndex, bot);
        }
    });
}

/**
 * Obtiene la configuración actual de bots
 */
export function getBotConfig() {
    return {
        enabled: botConfig.enabled,
        bots: Array.from(botConfig.bots.entries()).map(([index, config]) => ({
            playerIndex: index,
            ...config
        }))
    };
}

/**
 * Resetea la configuración de bots
 */
export function resetBotConfig() {
    botConfig = {
        enabled: false,
        bots: new Map()
    };

    const toggle = $('#enable-bots-toggle');
    if (toggle) {
        toggle.checked = false;
    }

    updateBotConfigUI();
}

/**
 * Habilita automáticamente el modo IA cuando se viene del submenú IA
 */
export function enableAIModeInSetup() {
    const toggle = $('#enable-bots-toggle');
    if (toggle && !toggle.checked) {
        toggle.checked = true;
        botConfig.enabled = true;
        updateBotConfigUI();

        // Abrir el acordeón de configuración de bots
        const accordion = document.querySelector('.bot-config-accordion');
        if (accordion) {
            accordion.open = true;
        }
    }
}

/**
 * Nombres predeterminados para los bots (divertidos y temáticos)
 */
const BOT_NAMES = [
    'Rocky 🤖',
    'Terminator 🦾',
    'HAL 9000 🔴',
    'Skynet 💀',
    'R2-D2 🔧',
    'WALL-E 🌱',
    'Ultron ⚡',
    'Jarvis 🎩'
];

/**
 * Configura la pantalla de setup específicamente para el Modo IA
 * - Limpia jugadores existentes
 * - Añade "Tú" como primer jugador (humano)
 * - Añade 3 bots con nombres predeterminados
 * - Pre-configura los bots automáticamente
 */
export function setupAIModeGame(addPlayerInputFn) {
    const container = $('#player-inputs');
    if (!container) return;

    // Limpiar jugadores existentes
    container.innerHTML = '';
    botConfig.bots.clear();

    // 1. Añadir el jugador humano ("Tú")
    addPlayerInputFn('Tú');

    // 2. Añadir 3 bots por defecto
    const numBots = 3;
    for (let i = 0; i < numBots; i++) {
        addPlayerInputFn(BOT_NAMES[i] || `Bot ${i + 1}`);

        // Pre-configurar como bot
        botConfig.bots.set(i + 1, {
            isBot: true,
            difficulty: 'normal',
            personality: getRandomPersonality()
        });
    }

    // Habilitar el modo bots
    botConfig.enabled = true;
    const toggle = $('#enable-bots-toggle');
    if (toggle) {
        toggle.checked = true;
    }

    // Abrir el acordeón
    const accordion = document.querySelector('.bot-config-accordion');
    if (accordion) {
        accordion.open = true;
    }

    // Actualizar UI de bots
    setTimeout(() => {
        updateBotConfigUI();
    }, 100);
}

/**
 * Obtiene una personalidad aleatoria para variedad
 */
function getRandomPersonality() {
    const personalities = ['BALANCED', 'CONSERVATIVE', 'KAMIKAZE', 'CALCULATOR', 'CHAOTIC'];
    return personalities[Math.floor(Math.random() * personalities.length)];
}
