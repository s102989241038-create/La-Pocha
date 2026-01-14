/* HOUSE-RULES-UI.JS (UI Layer)
   Rendering and event handling for house rules.
   Imports pure logic from domain layer.
*/

import { $, $$ } from '../utils.js';
import {
    HOUSE_RULES,
    setHouseRuleActive,
    getHouseRulesData,
    loadHouseRulesFromData
} from '../domain/house-rules.js';

// LocalStorage key
const STORAGE_KEY = 'pochaHouseRules';

/**
 * Cargar reglas desde localStorage
 */
export function loadHouseRules() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        try {
            const savedRules = JSON.parse(saved);
            loadHouseRulesFromData(savedRules);
        } catch (e) {
            console.warn('Error loading house rules:', e);
        }
    }
    return HOUSE_RULES;
}

/**
 * Guardar reglas en localStorage
 */
export function saveHouseRules() {
    const rulesData = getHouseRulesData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rulesData));
}

/**
 * Renderizar el grid de reglas en la UI
 */
export function renderHouseRules() {
    const container = $('#house-rules-container');
    if (!container) return;

    // Cargar estado guardado
    loadHouseRules();

    container.innerHTML = `
        <details class="house-rules-details">
            <summary class="house-rules-summary">
                <span class="house-rules-icon">📜</span>
                <span class="house-rules-title">Reglas de la Casa</span>
            </summary>
            <div class="house-rules-grid">
                ${HOUSE_RULES.map(rule => `
                    <div class="rule-card ${rule.active ? 'rule-card--active' : ''}" data-rule-id="${rule.id}">
                        <div class="rule-card-icon">${rule.icon}</div>
                        <div class="rule-card-content">
                            <h4 class="rule-card-title">${rule.title}</h4>
                            <p class="rule-card-description">${rule.description}</p>
                        </div>
                        <div class="rule-card-toggle">
                            <input type="checkbox" id="rule-${rule.id}" ${rule.active ? 'checked' : ''}>
                            <label for="rule-${rule.id}" class="rule-toggle-label"></label>
                        </div>
                    </div>
                `).join('')}
            </div>
        </details>
    `;

    // Event listeners para los toggles
    HOUSE_RULES.forEach(rule => {
        const checkbox = $(`#rule-${rule.id}`);
        if (checkbox) {
            checkbox.addEventListener('change', (e) => {
                setHouseRuleActive(rule.id, e.target.checked);
                saveHouseRules();
                updateRuleCardVisual(rule.id, e.target.checked);
            });
        }
    });
}

/**
 * Actualizar visual de la tarjeta
 */
function updateRuleCardVisual(ruleId, isActive) {
    const card = $(`.rule-card[data-rule-id="${ruleId}"]`);
    if (card) {
        if (isActive) {
            card.classList.add('rule-card--active');
        } else {
            card.classList.remove('rule-card--active');
        }
    }
}
