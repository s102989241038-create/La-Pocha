/* HOUSE-RULES.JS (Domain Layer)
   Pure house rules data and logic.
   No DOM manipulation, no direct localStorage access.
*/

// Definición de reglas disponibles
export const HOUSE_RULES = [
    {
        id: 'bloody_golds',
        title: 'Oros Sangrientos',
        description: 'Multiplica x2 los puntos cuando el palo es Oros',
        icon: '🩸',
        active: false
    },
    {
        id: 'sudden_death',
        title: 'Muerte Súbita',
        description: 'La última ronda vale doble',
        icon: '💀',
        active: false
    },
    {
        id: 'dealer_pardon',
        title: 'Indulto del Dealer',
        description: 'Permite que el Dealer pida para cuadrar',
        icon: '🛡️',
        active: false
    }
];

/**
 * Obtener reglas activas
 * @returns {Array} Reglas que están activas
 */
export function getActiveHouseRules() {
    return HOUSE_RULES.filter(rule => rule.active);
}

/**
 * Verificar si una regla está activa
 * @param {string} ruleId - ID de la regla
 * @returns {boolean}
 */
export function isHouseRuleActive(ruleId) {
    const rule = HOUSE_RULES.find(r => r.id === ruleId);
    return rule ? rule.active : false;
}

/**
 * Establecer el estado de una regla
 * @param {string} ruleId - ID de la regla
 * @param {boolean} active - Estado activo/inactivo
 */
export function setHouseRuleActive(ruleId, active) {
    const rule = HOUSE_RULES.find(r => r.id === ruleId);
    if (rule) {
        rule.active = active;
    }
}

/**
 * Cargar estado de reglas desde objeto guardado
 * @param {Object} savedRules - Objeto con { ruleId: boolean }
 */
export function loadHouseRulesFromData(savedRules) {
    if (!savedRules) return;
    HOUSE_RULES.forEach(rule => {
        if (savedRules[rule.id] !== undefined) {
            rule.active = savedRules[rule.id];
        }
    });
}

/**
 * Obtener estado actual de reglas para guardar
 * @returns {Object} Objeto con { ruleId: boolean }
 */
export function getHouseRulesData() {
    const rulesObj = {};
    HOUSE_RULES.forEach(rule => {
        rulesObj[rule.id] = rule.active;
    });
    return rulesObj;
}
