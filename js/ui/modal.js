import { $ } from '../utils.js';
import { t } from '../infrastructure/i18n.js';

/**
 * Actualiza el mensaje del modal de continuación basándose en el estado del juego.
 * Se llama cuando se llega al "pico" de cartas (Plateau) o al final de un ciclo rápido.
 */
export function updateContinueModalMessage() {
    const messageEl = $('#continue-message');
    if (!messageEl) return;

    // Mensaje por defecto para la transición de subida a bajada o fin de ciclo
    messageEl.textContent = t('continue_modal_message') || "¿Has llegado al máximo de cartas. ¿Deseas continuar con la bajada o terminar la partida aquí?";
}

/**
 * Muestra u oculta el modal de "Continuar".
 * @param {boolean} show - true para mostrar, false para ocultar
 */
export function toggleContinueModal(show) {
    const modal = $('#continue-modal');
    if (modal) {
        if (show) modal.classList.remove('hidden');
        else modal.classList.add('hidden');
    }
}
