/* NEMESIS-UI.JS (UI Layer)
   Rendering functions for the nemesis/rivalry system.
   Imports pure logic from domain layer.
*/

import { state } from '../state/game-state.js';
import { getTopNemesis } from '../domain/nemesis-system.js';

/**
 * Renderiza la sección de rivalidades en los resultados finales
 * @param {HTMLElement} container - Contenedor donde renderizar
 */
export function renderNemesisSection(container) {
    if (!container) return;

    const topRivalry = getTopNemesis();

    if (!topRivalry || topRivalry.count < 2) {
        // No mostrar si no hay rivalidades significativas
        return;
    }

    const nemesisPlayer = state.players.find(p => p.name === topRivalry.nemesis);
    const victimPlayer = state.players.find(p => p.name === topRivalry.victim);

    if (!nemesisPlayer || !victimPlayer) return;

    container.innerHTML = `
        <div class="nemesis-section">
            <h3 class="nemesis-title">💀 Rivalidades</h3>
            <div class="nemesis-card">
                <div class="nemesis-content">
                    <span class="nemesis-nemesis">${nemesisPlayer.name}</span>
                    <span class="nemesis-text">fue el Némesis de</span>
                    <span class="nemesis-victim">${victimPlayer.name}</span>
                    <span class="nemesis-count">(le hizo fallar ${topRivalry.count} veces)</span>
                </div>
            </div>
        </div>
    `;
}
