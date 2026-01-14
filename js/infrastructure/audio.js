/* AUDIO-MANAGER.JS
   Motor de Audio Adaptativo
   Maneja efectos de sonido y música que cambia según la intensidad del juego
*/

import { $ } from '../utils.js';
import { settings, saveSettings } from '../state/game-state.js';

let audioContext = null;
let backgroundMusic = null;
let currentMusicVolume = 0.3;

// Actualizar volumen de la música
function updateMusicVolume(volumePercent) {
    const audioSettings = JSON.parse(localStorage.getItem('pochaAudioSettings')) || { musicVolume: 50 };
    const volume = (volumePercent || audioSettings.musicVolume) / 100;
    currentMusicVolume = volume * 0.5; // Máximo 50% del volumen del sistema

    if (backgroundMusic) {
        backgroundMusic.volume = currentMusicVolume;
    }
}

// Inicializar sistema de audio
export function initAudioSystem() {
    // Cargar preferencias desde localStorage
    const audioSettings = JSON.parse(localStorage.getItem('pochaAudioSettings')) || {
        sfxEnabled: true,
        musicEnabled: true
    };

    // Renderizar controles en settings
    renderAudioSettings(audioSettings);

    // Inicializar AudioContext si está disponible
    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
        console.warn('AudioContext no disponible:', e);
    }
}

// Renderizar controles de audio en settings
function renderAudioSettings(audioSettings) {
    const container = $('#audio-settings-container');
    if (!container) return;

    // Valores por defecto si no existen
    if (audioSettings.musicVolume === undefined) audioSettings.musicVolume = 50;
    if (audioSettings.sfxVolume === undefined) audioSettings.sfxVolume = 70;

    container.innerHTML = `
        <div class="setting-card glass-panel">
            <h3>🔊 Sonido y Atmósfera</h3>
            <div class="setting-row">
                <label for="sfx-toggle">Efectos de Sonido (SFX)</label>
                <div class="toggle-switch">
                    <input type="checkbox" id="sfx-toggle" ${audioSettings.sfxEnabled ? 'checked' : ''}>
                    <label for="sfx-toggle" class="slider"></label>
                </div>
            </div>
            <div class="setting-row">
                <label for="sfx-volume">Volumen SFX: <span id="sfx-volume-value">${audioSettings.sfxVolume}</span>%</label>
                <input type="range" id="sfx-volume" min="0" max="100" value="${audioSettings.sfxVolume}" class="volume-slider">
            </div>
            <div class="setting-row">
                <label for="music-toggle">Música Adaptativa</label>
                <div class="toggle-switch">
                    <input type="checkbox" id="music-toggle" ${audioSettings.musicEnabled ? 'checked' : ''}>
                    <label for="music-toggle" class="slider"></label>
                </div>
            </div>
            <div class="setting-row">
                <label for="music-volume">Volumen Música: <span id="music-volume-value">${audioSettings.musicVolume}</span>%</label>
                <input type="range" id="music-volume" min="0" max="100" value="${audioSettings.musicVolume}" class="volume-slider">
            </div>
        </div>
    `;

    // Event listeners
    const sfxToggle = $('#sfx-toggle');
    const musicToggle = $('#music-toggle');
    const sfxVolumeSlider = $('#sfx-volume');
    const musicVolumeSlider = $('#music-volume');
    const sfxVolumeValue = $('#sfx-volume-value');
    const musicVolumeValue = $('#music-volume-value');

    if (sfxToggle) {
        sfxToggle.addEventListener('change', (e) => {
            audioSettings.sfxEnabled = e.target.checked;
            saveAudioSettings(audioSettings);
        });
    }

    if (musicToggle) {
        musicToggle.addEventListener('change', (e) => {
            audioSettings.musicEnabled = e.target.checked;
            saveAudioSettings(audioSettings);
            if (!e.target.checked && backgroundMusic) {
                backgroundMusic.pause();
            } else if (e.target.checked) {
                startBackgroundMusic();
            }
        });
    }

    if (sfxVolumeSlider && sfxVolumeValue) {
        sfxVolumeSlider.addEventListener('input', (e) => {
            const volume = parseInt(e.target.value);
            audioSettings.sfxVolume = volume;
            sfxVolumeValue.textContent = volume;
            saveAudioSettings(audioSettings);
        });
    }

    if (musicVolumeSlider && musicVolumeValue) {
        musicVolumeSlider.addEventListener('input', (e) => {
            const volume = parseInt(e.target.value);
            audioSettings.musicVolume = volume;
            musicVolumeValue.textContent = volume;
            saveAudioSettings(audioSettings);
            updateMusicVolume(volume);
        });
    }
}

// Guardar configuración de audio
function saveAudioSettings(audioSettings) {
    localStorage.setItem('pochaAudioSettings', JSON.stringify(audioSettings));
}

// Reproducir efecto de sonido
export function playSFX(soundName) {
    const audioSettings = JSON.parse(localStorage.getItem('pochaAudioSettings')) || { sfxEnabled: true, sfxVolume: 70 };
    if (!audioSettings.sfxEnabled || !audioContext) return;

    // Placeholder: usar frecuencias generadas en lugar de archivos
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    // Diferentes frecuencias según el tipo de sonido
    const frequencies = {
        'click': 800,
        'success': 600,
        'error': 300
    };

    oscillator.frequency.value = frequencies[soundName] || 440;
    oscillator.type = 'sine';

    // Aplicar volumen del usuario (0-1, máximo 0.2 para SFX)
    const sfxVolume = (audioSettings.sfxVolume || 70) / 100;
    const maxSFXVolume = 0.2;
    const targetVolume = sfxVolume * maxSFXVolume;

    gainNode.gain.setValueAtTime(targetVolume, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.1);
}

// Reproducir sonido para momentos (alias para compatibilidad)
export function playSound(soundName) {
    // Mapear nombres de momentos a sonidos
    const soundMap = {
        'game_start': 'success',
        'critical': 'error',
        'leader_change': 'success',
        'perfect': 'success',
        'comeback': 'success',
        'dramatic_final': 'error'
    };

    playSFX(soundMap[soundName] || soundName);
}

// Ajustar música según intensidad (ronda)
export function adjustMusicIntensity(roundNumber, totalRounds) {
    const audioSettings = JSON.parse(localStorage.getItem('pochaAudioSettings')) || { musicEnabled: true, musicVolume: 50 };
    if (!audioSettings.musicEnabled) return;

    // Calcular intensidad (0.0 a 1.0) basada en progreso
    const progress = roundNumber / totalRounds;
    const baseVolume = (audioSettings.musicVolume || 50) / 100; // Volumen base del usuario (0-1)
    const intensityMultiplier = 0.4 + (progress * 0.6); // De 0.4 a 1.0 según progreso
    const targetVolume = baseVolume * intensityMultiplier * 0.5; // Máximo 50% del volumen del sistema

    currentMusicVolume = targetVolume;
    if (backgroundMusic) {
        backgroundMusic.volume = targetVolume;
    }
}

// Iniciar música de fondo (placeholder)
export function startBackgroundMusic() {
    const audioSettings = JSON.parse(localStorage.getItem('pochaAudioSettings')) || { musicEnabled: true, musicVolume: 50 };
    if (!audioSettings.musicEnabled || !audioContext) return;

    // Aplicar volumen inicial
    updateMusicVolume(audioSettings.musicVolume);

    // Placeholder: música generada simple
    // En producción, aquí cargarías un archivo de audio real
    console.log('🎵 Música adaptativa iniciada (placeholder)');
}

// Detener música de fondo
export function stopBackgroundMusic() {
    if (backgroundMusic) {
        backgroundMusic.pause();
        backgroundMusic = null;
    }
}

