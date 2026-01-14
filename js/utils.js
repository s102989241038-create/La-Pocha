// === UTILS.JS - UTILITY FUNCTIONS ===

import { dispatch } from './state/store.js';

// NEW simple $ selector for backward compatibility
export function $(selector) {
    return document.querySelector(selector);
}

// Export $$ for querySelectorAll
export function $$(selector) {
    return document.querySelectorAll(selector);
}

// Safe round to 2 decimals
export function roundTo2(num) {
    return Math.round(num * 100) / 100;
}

// Format duration in MM:SS
export function formatDuration(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

// === ARRAY SHUFFLING ===

export function shuffleArray(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

// === CONFETTI & EFFECTS ===

export function playConfetti() {
    if (window.confetti) {
        confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#FFD700', '#FF6B35', '#4ECDC4', '#45B7D1']
        });
    }
}

export function vibrate(pattern = [100]) {
    if (navigator.vibrate) {
        navigator.vibrate(pattern);
    }
}

// Alias for backward compatibility
export const vibrateAction = vibrate;

// === GAME MATH ===

export function calculateMaxRounds(numPlayers, deckSize) {
    return Math.floor(deckSize / numPlayers);
}

export function generateRoundSequence(maxRounds) {
    const sequence = [];
    for (let i = 1; i <= maxRounds; i++) {
        sequence.push(i);
    }
    for (let i = maxRounds - 1; i >= 1; i--) {
        sequence.push(i);
    }
    return sequence;
}

// === STORAGE HELPERS ===

export function loadFromStorage(key, fallback = null) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : fallback;
    } catch {
        return fallback;
    }
}

export function saveToStorage(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
        console.warn('Failed to save to localStorage:', e);
    }
}

// === ANIMATIONS ===

export function animateValue(element, start, end, duration = 1000) {
    const range = end - start;
    const increment = range / (duration / 16);
    let current = start;

    const timer = setInterval(() => {
        current += increment;
        if ((increment > 0 && current >= end) || (increment < 0 && current <= end)) {
            current = end;
            clearInterval(timer);
        }
        element.textContent = Math.round(current);
    }, 16);
}

// === ROUND TABLE RENDERING ===

export function updateRoundTable(currentRound, roundSequence) {
    const container = $('#round-table-container');
    if (!container) return;

    container.innerHTML = '';
    roundSequence.forEach((cards, index) => {
        const cell = document.createElement('div');
        cell.className = 'round-cell';
        cell.textContent = cards;
        if (index === currentRound) {
            cell.classList.add('current-round');
        }
        container.appendChild(cell);
    });
}

// === DOM HELPERS (Restored for InputController) ===

/**
 * Actualiza las opciones del mazo con filtrado dinámico por número de jugadores.
 * Solo muestra barajas que dividan exactamente (sin decimales).
 * @param {number} customValue - Valor personalizado para baraja custom
 */
export function updateDeckOptions(customValue = null) {
    const deckSelect = document.getElementById('deck');
    if (!deckSelect) return;

    // Contar jugadores activos
    const playerInputs = document.querySelectorAll('.player-name');
    const numPlayers = Array.from(playerInputs).filter(input => input && input.value && input.value.trim().length > 0).length;

    // Opciones estándar de barajas españolas
    const standardDecks = [40, 48];
    let options = [...standardDecks];

    // Si hay un valor custom, añadirlo
    if (customValue && !options.includes(customValue)) {
        options.push(customValue);
        options.sort((a, b) => a - b);
    }

    // FILTRAR: Solo mostrar barajas que dividan exactamente
    if (numPlayers > 0) {
        options = options.filter(deckSize => {
            const division = deckSize / numPlayers;
            return division === Math.floor(division); // Solo divisiones exactas
        });
    }

    // Si no quedan opciones válidas (muy raro), mantener al menos 40
    if (options.length === 0) {
        options = [40];
    }

    // Guardar valor actual
    const currentValue = parseInt(deckSelect.value);

    // Limpiar y rellenar select
    deckSelect.innerHTML = '';
    options.forEach(size => {
        const option = document.createElement('option');
        option.value = size;
        option.textContent = `${size} cartas`;
        deckSelect.appendChild(option);
    });

    // Determinar qué valor seleccionar
    if (customValue && options.includes(customValue)) {
        // Si hay custom value y es válido
        deckSelect.value = customValue;
    } else if (currentValue && options.includes(currentValue)) {
        // Si el valor actual sigue siendo válido, mantenerlo
        deckSelect.value = currentValue;
    } else {
        // Si el valor actual ya no es válido, elegir el más cercano
        const nearest = findNearestValidDeck(currentValue || 40, options);
        deckSelect.value = nearest;
    }

    // Actualizar info del mazo
    const deckInfo = document.getElementById('deck-info');

    if (deckInfo && numPlayers > 0) {
        const deckSize = parseInt(deckSelect.value) || 40;
        const division = deckSize / numPlayers;
        const maxCards = Math.floor(division);
        const isExact = division === maxCards;

        let infoHTML = `${numPlayers} jugadores: `;

        // Como solo mostramos opciones exactas, siempre debería ser exacto
        infoHTML += `<span style="color: var(--success, #4ade80);">✓ ${maxCards} cartas/ronda (exacto)</span>`;

        deckInfo.innerHTML = infoHTML;
        deckInfo.style.display = 'block';
    } else if (deckInfo) {
        deckInfo.style.display = 'none';
    }
}

/**
 * Encuentra la baraja válida más cercana al valor dado.
 */
function findNearestValidDeck(target, validOptions) {
    if (validOptions.length === 0) return 40;
    if (validOptions.length === 1) return validOptions[0];

    // Encontrar el más cercano
    return validOptions.reduce((prev, curr) => {
        return Math.abs(curr - target) < Math.abs(prev - target) ? curr : prev;
    });
}

/**
 * Encuentra el número de cartas más cercano que divida exactamente.
 */
function findExactDeck(players, currentDeck) {
    const lower = Math.floor(currentDeck / players) * players;
    const upper = Math.ceil(currentDeck / players) * players;

    if (lower >= players * 3 && lower !== currentDeck) {
        return lower;
    }

    if (upper !== currentDeck && upper <= currentDeck + 8) {
        return upper;
    }

    return null;
}

/**
 * Añade un input para un nuevo jugador.
 * @param {string} name - Nombre inicial
 */
export function addPlayerInput(name = '') {
    const container = document.getElementById('player-inputs');
    if (!container) return;

    const row = document.createElement('div');
    row.className = 'player-row fade-in';

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'player-name';
    input.placeholder = `Jugador ${container.children.length + 1}`;
    input.value = name;
    input.maxLength = 20;

    // IMPORTANTE: Al cambiar el nombre, actualizar las opciones del mazo
    input.addEventListener('input', () => {
        updateDeckOptions();
    });

    const removeBtn = document.createElement('button');
    removeBtn.className = 'remove-player';
    removeBtn.textContent = '×';
    removeBtn.onclick = () => {
        row.remove();
        updateDeckOptions(); // Actualizar opciones al quitar jugador
    };

    row.appendChild(input);
    row.appendChild(removeBtn);
    container.appendChild(row);

    // Pequeña animación
    setTimeout(() => row.classList.add('visible'), 10);
}