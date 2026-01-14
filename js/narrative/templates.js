/* TEMPLATES.JS
   Plantillas narrativas para generación de historias
   Funciones puras que retornan plantillas
*/

/**
 * Obtiene todas las plantillas narrativas
 * @returns {object} Plantillas organizadas por tipo
 */
export function getNarrativeTemplates() {
    return {
        title: {
            comeback: 'Remontada épica',
            domination: 'Dominación total',
            close: 'Hasta el último punto',
            battle: 'Batalla de titanes',
            streak: 'Racha imparable',
            default: 'Victoria de {winner}'
        },
        summary: {
            dominance: [
                '{player} dominó la partida desde el inicio.',
                'Lideró {rounds} de {total} rondas, demostrando una consistencia impecable.'
            ],
            comeback: {
                start: '{player} comenzó en una posición difícil.',
                turnaround: 'Cuando parecía todo decidido, {player} dio la vuelta a la partida.',
                final: 'El desenlace se decidió en las últimas rondas.'
            },
            close: {
                intro: 'Una de las partidas más ajustadas hasta ahora.',
                result: '{winner} se impuso por apenas {diff} puntos sobre {second}.',
                final: 'Cada ronda fue crucial hasta el final.'
            },
            leadership: {
                intro: 'La partida fue un constante vaivén de liderazgo.',
                changes: 'Hubo {changes} cambios de líder a lo largo de las rondas.',
                final: 'Finalmente, {winner} se alzó con la victoria.'
            },
            standard: {
                start: '{winner} se alzó con la victoria.',
                second: 'Superó a {second} por {diff} puntos.'
            }
        }
    };
}

/**
 * Obtiene una plantilla específica por clave
 * @param {string} category - Categoría (title, summary)
 * @param {string} key - Clave de la plantilla
 * @returns {string|Array<string>} Plantilla
 */
export function getTemplate(category, key) {
    const templates = getNarrativeTemplates();
    return templates[category]?.[key] || '';
}









