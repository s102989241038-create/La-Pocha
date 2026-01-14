/* EASTER-EGGS.JS
   Sistema de easter eggs y sorpresas para dar vida al producto
*/

import { showToast, showEpicMoment } from './ui/core.js';
import { playConfetti } from './utils.js';
import { settings } from './state/game-state.js';

// Contador de clicks en elementos secretos
let secretClicks = 0;
const SECRET_CLICKS_NEEDED = 7;

// Mensajes variados para diferentes contextos
export const VARIED_MESSAGES = {
    gameSaved: [
        'Partida guardada ✓',
        '¡Progreso guardado!',
        'Todo listo para continuar después',
        'Partida guardada con éxito'
    ],
    achievementUnlocked: [
        '¡Logro desbloqueado! 🏆',
        '¡Nuevo logro conseguido!',
        '¡Felicidades! Logro desbloqueado',
        '¡Otro logro más! 🎉'
    ],
    roundCompleted: [
        'Ronda completada',
        '¡Buena ronda!',
        'Siguiente ronda en camino',
        '¡Hacia la siguiente ronda!'
    ],
    gameFinished: [
        '¡Partida finalizada!',
        '¡Gran partida!',
        'Fin de partida',
        '¡Gracias por jugar!'
    ]
};

/**
 * Obtiene un mensaje aleatorio de un grupo
 */
export function getRandomMessage(group) {
    const messages = VARIED_MESSAGES[group] || [];
    if (messages.length === 0) return '';
    return messages[Math.floor(Math.random() * messages.length)];
}

/**
 * Detectar easter eggs en interacciones
 */
export function initEasterEggs() {
    // Easter egg: Click múltiple en el logo
    const logo = document.querySelector('.logo');
    if (logo) {
        logo.addEventListener('click', () => {
            secretClicks++;
            if (secretClicks >= SECRET_CLICKS_NEEDED) {
                triggerSecretEasterEgg();
                secretClicks = 0;
            } else {
                // Reset contador después de 2 segundos
                setTimeout(() => {
                    secretClicks = 0;
                }, 2000);
            }
        });
    }

    // Easter egg: Click en la versión
    const versionEl = document.querySelector('.game-version');
    if (versionEl) {
        let versionClicks = 0;
        versionEl.addEventListener('click', () => {
            versionClicks++;
            if (versionClicks >= 3) {
                showToast('¡Has encontrado un secreto! 🎯', 'info', 2000);
                versionClicks = 0;
                // Mostrar mensaje especial
                setTimeout(() => {
                    showEpicMoment('¡Easter Egg!', 'Has descubierto algo especial. Sigue explorando...', '🎁');
                }, 500);
            }
        });
    }

    // Easter egg: Comando Konami (↑↑↓↓←→←→BA)
    let konamiCode = [];
    const konamiSequence = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];

    document.addEventListener('keydown', (e) => {
        konamiCode.push(e.code);
        konamiCode = konamiCode.slice(-konamiSequence.length);

        if (konamiCode.join(',') === konamiSequence.join(',')) {
            triggerKonamiEasterEgg();
            konamiCode = [];
        }
    });

    // Easter egg: Botón de secretos en "Acerca de"
    const secretBtn = document.getElementById('easter-egg-trigger');
    if (secretBtn) {
        secretBtn.addEventListener('click', () => {
            showSecretMessage();
        });
    }
}

/**
 * Trigger del easter egg secreto principal
 */
function triggerSecretEasterEgg() {
    playConfetti();
    showEpicMoment(
        '¡Sorpresa! 🎊',
        'Has encontrado un easter egg secreto. ¡Sigue explorando para encontrar más!',
        '🌟'
    );

    // Cambiar temporalmente el color del tema
    const body = document.body;
    const originalTheme = body.dataset.theme;
    body.dataset.theme = 'dark';
    body.style.filter = 'hue-rotate(90deg)';

    setTimeout(() => {
        body.style.filter = '';
        if (originalTheme) {
            body.dataset.theme = originalTheme;
        }
    }, 3000);
}

/**
 * Trigger del easter egg de Konami Code
 */
function triggerKonamiEasterEgg() {
    playConfetti();
    showEpicMoment(
        '¡Código Konami Activado!',
        'Has desbloqueado el easter egg clásico. ¡Bien jugado!',
        '🎮'
    );

    // Efecto visual especial
    document.body.style.animation = 'pulse 0.5s ease';
    setTimeout(() => {
        document.body.style.animation = '';
    }, 500);
}

/**
 * Muestra mensaje secreto en "Acerca de"
 */
function showSecretMessage() {
    const messages = [
        'Este juego fue hecho con pasión y muchas horas de desarrollo. ¡Gracias por usarlo! 💙',
        '¿Sabías que puedes encontrar easter eggs si haces click en el logo varias veces? 🎯',
        'La Pocha es un juego tradicional que une a familias y amigos. ¡Que siga así por muchas generaciones! 🃏',
        'Cada detalle de esta app está pensado para que disfrutes jugando. ¡Esperamos que lo notes! ✨',
        'Si encuentras algún bug o tienes sugerencias, nos encantaría escucharlas. ¡Gracias por ser parte de esto! 🚀'
    ];

    const randomMessage = messages[Math.floor(Math.random() * messages.length)];
    showToast(randomMessage, 'info', 4000);
}

/**
 * Mensaje especial al cumplir ciertos hitos
 */
export function triggerSpecialMessage(context) {
    const messages = {
        firstGame: {
            title: '¡Primera Partida!',
            subtitle: 'Bienvenido a La Pocha. ¡Que disfrutes mucho!',
            icon: '🎉'
        },
        tenGames: {
            title: '¡10 Partidas!',
            subtitle: 'Ya estás cogiendo el ritmo. ¡Sigue así!',
            icon: '🔥'
        },
        perfectRound: {
            title: '¡Ronda Perfecta!',
            subtitle: 'Acertaste todas tus bazas. ¡Increíble!',
            icon: '⭐'
        }
    };

    const message = messages[context];
    if (message) {
        showEpicMoment(message.title, message.subtitle, message.icon);
    }
}

