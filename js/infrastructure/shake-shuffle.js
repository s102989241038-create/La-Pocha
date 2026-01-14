/* SHAKE-SHUFFLE.JS
   Sistema de sorteo inicial mediante acelerómetro (Shake to Shuffle)
*/

import { state } from '../state/game-state.js';
import { $, $$ } from '../utils.js';
import { showToast } from '../ui/core.js';
import { playConfetti } from '../utils.js';

let shakeThreshold = 15; // Sensibilidad del agite
let lastShakeTime = 0;
let shakeCount = 0;
let motionHandler = null;

export function initShakeShuffle() {
    // Verificar si el dispositivo soporta DeviceMotionEvent
    if (typeof DeviceMotionEvent === 'undefined' || !DeviceMotionEvent.requestPermission) {
        // Fallback para navegadores que no soportan la API
        return false;
    }
    return true;
}

export function showShakeModal(onComplete) {
    const modal = document.createElement('div');
    modal.id = 'shake-shuffle-modal';
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content glass-panel shake-modal-content">
            <div class="shake-modal-header">
                <h3>🎲 ¡Agita para decidir quién empieza!</h3>
                <p>Mueve el dispositivo con fuerza para sortear el primer repartidor</p>
            </div>
            <div id="shake-players-container" class="shake-players-container"></div>
            <div class="shake-fallback">
                <button id="shake-fallback-btn" class="btn-primary-large">🎲 Barajar</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    // Renderizar jugadores con animación shake
    const container = $('#shake-players-container');
    state.players.forEach((player, index) => {
        const playerEl = document.createElement('div');
        playerEl.className = 'shake-player-item';
        playerEl.dataset.index = index;
        playerEl.innerHTML = `
            <div class="shake-player-avatar">${player.name.charAt(0).toUpperCase()}</div>
            <div class="shake-player-name">${player.name}</div>
        `;
        container.appendChild(playerEl);
    });

    // Botón fallback
    $('#shake-fallback-btn').onclick = () => {
        selectRandomDealer(onComplete);
        closeShakeModal();
    };

    // Listener para la tecla Escape - cerrar modal y seleccionar dealer
    const escapeHandler = (e) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            document.removeEventListener('keydown', escapeHandler);
            selectRandomDealer(onComplete);
            closeShakeModal();
        }
    };
    document.addEventListener('keydown', escapeHandler);

    // Permitir clic fuera del modal para cerrar (también selecciona dealer)
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            document.removeEventListener('keydown', escapeHandler);
            selectRandomDealer(onComplete);
            closeShakeModal();
        }
    });

    // Iniciar detección de movimiento
    startShakeDetection(onComplete);
}

function startShakeDetection(onComplete) {
    // Solicitar permiso en iOS 13+
    if (typeof DeviceMotionEvent.requestPermission === 'function') {
        DeviceMotionEvent.requestPermission()
            .then(permissionState => {
                if (permissionState === 'granted') {
                    setupMotionListener(onComplete);
                } else {
                    showToast('Permiso de movimiento denegado. Usa el botón "Barajar"', 'warning');
                }
            })
            .catch(() => {
                showToast('Error al solicitar permiso. Usa el botón "Barajar"', 'warning');
            });
    } else {
        // Navegadores que no requieren permiso
        setupMotionListener(onComplete);
    }
}

function setupMotionListener(onComplete) {
    let lastX = 0, lastY = 0, lastZ = 0;

    motionHandler = (e) => {
        const acceleration = e.accelerationIncludingGravity || e.acceleration;
        if (!acceleration) return;

        const { x, y, z } = acceleration;
        const deltaX = Math.abs(x - lastX);
        const deltaY = Math.abs(y - lastY);
        const deltaZ = Math.abs(z - lastZ);

        const totalDelta = deltaX + deltaY + deltaZ;

        if (totalDelta > shakeThreshold) {
            const currentTime = Date.now();
            if (currentTime - lastShakeTime > 500) { // Evitar detecciones múltiples
                lastShakeTime = currentTime;
                shakeCount++;

                // Animar jugadores
                $$('.shake-player-item').forEach(item => {
                    item.classList.add('shake-animation');
                    setTimeout(() => item.classList.remove('shake-animation'), 500);
                });

                // Si se detectan 3 agites fuertes, seleccionar dealer
                if (shakeCount >= 3) {
                    selectRandomDealer(onComplete);
                    closeShakeModal();
                }
            }
        }

        lastX = x;
        lastY = y;
        lastZ = z;
    };

    window.addEventListener('devicemotion', motionHandler);
}

function selectRandomDealer(onComplete) {
    const randomIndex = Math.floor(Math.random() * state.players.length);
    state.deal = randomIndex;
    state.firstDealer = randomIndex;

    // Destacar jugador seleccionado
    const selectedPlayer = $(`.shake-player-item[data-index="${randomIndex}"]`);
    if (selectedPlayer) {
        selectedPlayer.classList.add('selected-dealer');
        playConfetti();
        showToast(`¡${state.players[randomIndex].name} empieza repartiendo!`, 'success', 3000);
    }

    setTimeout(() => {
        if (onComplete) onComplete();
    }, 2000);
}

function closeShakeModal() {
    if (motionHandler) {
        window.removeEventListener('devicemotion', motionHandler);
        motionHandler = null;
    }

    const modal = $('#shake-shuffle-modal');
    if (modal) {
        modal.classList.add('hidden');
        setTimeout(() => modal.remove(), 300);
    }

    shakeCount = 0;
    lastShakeTime = 0;
}













