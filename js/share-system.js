/* SHARE-SYSTEM.JS
   Sistema de Compartir Partida
   Genera JSON comprimido con resumen narrativo, resultado final, MVP y código de replay
*/

import { state } from './state/game-state.js';
import { generateGameNarrative } from './narrative-history.js';
import { exportReplayEvents } from './state/replay-system.js';
import { calculateGameStats } from './domain/game-logic.js';

const SHARE_VERSION = '1.0';

/**
 * Genera el payload compartible de una partida
 * @param {string} gameId - ID de la partida (opcional, usa la actual si no se proporciona)
 * @returns {Object} Payload compartible
 */
export function generateSharePayload(gameId = null) {
    // Si no se proporciona gameId, usar la partida actual
    const targetGameId = gameId || state.currentGameId;

    if (!targetGameId) {
        throw new Error('No hay partida para compartir');
    }

    // Obtener datos de la partida
    const gameData = getGameData(targetGameId);
    if (!gameData) {
        throw new Error('Partida no encontrada');
    }

    // Generar narrativa
    const narrative = generateGameNarrative();

    // Calcular MVP
    const mvp = calculateMVP(gameData);

    // Obtener eventos de replay
    const replayEvents = gameData.replayEvents || exportReplayEvents();

    // Construir payload
    const payload = {
        version: SHARE_VERSION,
        timestamp: Date.now(),
        players: gameData.players.map(p => p.name),
        result: {
            winner: getWinner(gameData),
            finalScores: gameData.finalScores || state.scores,
            duration: gameData.duration || state.elapsedTime,
            totalRounds: gameData.gameHistory?.length || 0
        },
        narrative: {
            title: narrative.title,
            summary: narrative.summary,
            highlightPlayer: narrative.highlightPlayer
        },
        mvp: mvp,
        events: replayEvents.map(event => ({
            type: event.type,
            timestamp: event.timestamp,
            payload: event.payload
        })),
        metadata: {
            deck: gameData.deck || state.deck,
            gameMode: gameData.gameMode || state.gameMode,
            date: gameData.date || Date.now()
        }
    };

    return payload;
}

/**
 * Comprime el payload a Base64
 * @param {Object} payload - Payload a comprimir
 * @returns {string} Código Base64 comprimido
 */
export function compressSharePayload(payload) {
    const jsonString = JSON.stringify(payload);

    // Comprimir usando LZ-string si está disponible, sino usar Base64 simple
    if (typeof LZString !== 'undefined') {
        const compressed = LZString.compressToBase64(jsonString);
        return compressed;
    } else {
        // Fallback: Base64 simple (sin compresión)
        return btoa(unescape(encodeURIComponent(jsonString)));
    }
}

/**
 * Descomprime un código compartido
 * @param {string} compressedCode - Código Base64 comprimido
 * @returns {Object} Payload descomprimido
 */
export function decompressSharePayload(compressedCode) {
    try {
        let jsonString;

        // Intentar descomprimir con LZ-string
        if (typeof LZString !== 'undefined') {
            jsonString = LZString.decompressFromBase64(compressedCode);
            if (!jsonString) {
                // Fallback: intentar como Base64 simple
                jsonString = decodeURIComponent(escape(atob(compressedCode)));
            }
        } else {
            // Fallback: Base64 simple
            jsonString = decodeURIComponent(escape(atob(compressedCode)));
        }

        return JSON.parse(jsonString);
    } catch (error) {
        throw new Error('Código de partida inválido');
    }
}

/**
 * Genera un código compartible de la partida
 * @param {string} gameId - ID de la partida (opcional)
 * @returns {string} Código Base64 comprimido
 */
export function generateShareCode(gameId = null) {
    const payload = generateSharePayload(gameId);
    return compressSharePayload(payload);
}

/**
 * Genera un enlace compartible (si hay un servidor de compartir)
 * @param {string} shareCode - Código compartible
 * @returns {string} URL compartible
 */
export function generateShareLink(shareCode) {
    // Por ahora, generar un enlace de datos o usar URL con parámetro
    const baseUrl = window.location.origin + window.location.pathname;
    return `${baseUrl}?share=${encodeURIComponent(shareCode)}`;
}

/**
 * Restaura una partida desde un código compartido
 * @param {string} shareCode - Código compartible
 * @returns {Object} Datos de la partida restaurada
 */
export function restoreFromShareCode(shareCode) {
    const payload = decompressSharePayload(shareCode);

    // Validar versión
    if (payload.version !== SHARE_VERSION) {
        console.warn(`Versión de compartir diferente: ${payload.version} vs ${SHARE_VERSION}`);
    }

    return {
        players: payload.players.map(name => ({ name, streak: 0 })),
        gameHistory: payload.events ? reconstructGameHistoryFromEvents(payload.events) : [],
        finalScores: payload.result.finalScores,
        replayEvents: payload.events,
        narrative: payload.narrative,
        mvp: payload.mvp,
        metadata: payload.metadata
    };
}

/**
 * Calcula el MVP de la partida
 */
function calculateMVP(gameData) {
    if (!gameData.gameHistory || gameData.gameHistory.length === 0) {
        return null;
    }

    const stats = calculateGameStats({
        players: gameData.players,
        gameHistory: gameData.gameHistory,
        finalScores: gameData.finalScores || state.scores,
        scoringRules: state.scoringRules
    });

    if (!stats || !stats.playerStats || stats.playerStats.length === 0) {
        return null;
    }

    // Calcular score MVP (combinación de varios factores)
    const mvpScores = stats.playerStats.map(stat => {
        const hitRate = stat.totalRounds > 0 ? (stat.hitPercentage / 100) : 0;
        const avgPoints = stat.totalRounds > 0 ? (stat.totalPoints / stat.totalRounds) : 0;
        const streakBonus = stat.maxStreak * 2;
        const leadershipBonus = stat.leadRoundsCount * 1.5;

        // Score MVP = hitRate * 30 + avgPoints * 0.5 + streakBonus + leadershipBonus
        return {
            player: stat.player,
            score: (hitRate * 30) + (avgPoints * 0.5) + streakBonus + leadershipBonus,
            stats: {
                hitRate: stat.hitPercentage,
                avgPoints,
                maxStreak: stat.maxStreak,
                roundsLed: stat.leadRoundsCount
            }
        };
    });

    // Ordenar por score MVP
    mvpScores.sort((a, b) => b.score - a.score);

    return {
        player: mvpScores[0].player.name,
        score: mvpScores[0].score,
        stats: mvpScores[0].stats
    };
}

/**
 * Obtiene el ganador de la partida
 */
function getWinner(gameData) {
    const scores = gameData.finalScores || state.scores;
    const maxScore = Math.max(...scores);
    const winnerIndex = scores.indexOf(maxScore);
    return {
        name: gameData.players[winnerIndex].name,
        score: maxScore
    };
}

/**
 * Obtiene los datos de una partida del historial
 */
function getGameData(gameId) {
    try {
        const history = JSON.parse(localStorage.getItem('pochaGameHistory') || '[]');
        return history.find(g => g.id === gameId);
    } catch (e) {
        console.error('Error obteniendo datos de partida:', e);
        return null;
    }
}

/**
 * Reconstruye el historial de juego desde eventos (para restauración)
 */
function reconstructGameHistoryFromEvents(events) {
    // Filtrar solo eventos de rondas
    const roundEvents = events.filter(e =>
        e.type === 'ROUND_WON' || e.type === 'round_end'
    );

    return roundEvents.map(event => ({
        round: event.payload.round,
        cards: event.payload.cards,
        deal: event.payload.deal,
        bids: event.payload.bids || [],
        made: event.payload.made || [],
        pts: event.payload.points || [],
        oro: event.payload.oro || false
    }));
}

/**
 * Copia el código compartible al portapapeles
 */
export async function copyShareCodeToClipboard(shareCode) {
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(shareCode);
            return true;
        } else {
            // Fallback para navegadores antiguos
            const textArea = document.createElement('textarea');
            textArea.value = shareCode;
            textArea.style.position = 'fixed';
            textArea.style.opacity = '0';
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            return true;
        }
    } catch (error) {
        console.error('Error copiando al portapapeles:', error);
        return false;
    }
}

/**
 * Comparte la partida usando Web Share API si está disponible
 */
export async function shareGameNative(shareCode) {
    const payload = decompressSharePayload(shareCode);
    const shareData = {
        title: `Partida de La Pocha: ${payload.narrative.title}`,
        text: `${payload.narrative.summary.join(' ')}\n\nGanador: ${payload.result.winner.name} (${payload.result.winner.score} pts)\nMVP: ${payload.mvp?.player || 'N/A'}`,
        url: generateShareLink(shareCode)
    };

    if (navigator.share) {
        try {
            await navigator.share(shareData);
            return true;
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.error('Error compartiendo:', error);
            }
            return false;
        }
    }

    return false;
}

/**
 * Muestra un modal para compartir la partida
 */
export function showShareModal(shareCode, shareLink) {
    // Crear modal si no existe
    let shareModal = document.getElementById('share-modal');
    if (!shareModal) {
        shareModal = document.createElement('div');
        shareModal.id = 'share-modal';
        shareModal.className = 'modal hidden';
        shareModal.innerHTML = `
            <div class="modal-content glass-panel share-modal-content">
                <div class="share-modal-header">
                    <h3>📤 Compartir Partida</h3>
                    <button id="share-modal-close" class="modal-close-btn">✕</button>
                </div>
                <div class="share-modal-body">
                    <div class="share-code-section">
                        <label class="share-label">Código de Partida:</label>
                        <div class="share-code-input-group">
                            <input type="text" id="share-code-input" class="share-code-input" readonly value="${shareCode}">
                            <button id="share-copy-btn" class="share-copy-btn" title="Copiar">📋</button>
                        </div>
                        <p class="share-hint">Comparte este código para que otros puedan ver el replay de la partida</p>
                    </div>
                    <div class="share-link-section">
                        <label class="share-label">Enlace:</label>
                        <div class="share-code-input-group">
                            <input type="text" id="share-link-input" class="share-code-input" readonly value="${shareLink}">
                            <button id="share-link-copy-btn" class="share-copy-btn" title="Copiar">📋</button>
                        </div>
                    </div>
                    <div class="share-preview">
                        <div class="share-preview-title">Vista Previa</div>
                        <div class="share-preview-summary">
                            <p>Resumen narrativo de la partida</p>
                            <p>Incluye resultado final, MVP y código de replay</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(shareModal);

        // Event listeners
        document.getElementById('share-modal-close').addEventListener('click', () => {
            shareModal.classList.add('hidden');
        });

        document.getElementById('share-copy-btn').addEventListener('click', async () => {
            const codeInput = document.getElementById('share-code-input');
            const copied = await copyShareCodeToClipboard(codeInput.value);
            if (copied) {
                import('./ui/core.js').then(({ showToast }) => {
                    showToast('Código copiado al portapapeles', 'success');
                });
            }
        });

        document.getElementById('share-link-copy-btn').addEventListener('click', async () => {
            const linkInput = document.getElementById('share-link-input');
            const copied = await copyShareCodeToClipboard(linkInput.value);
            if (copied) {
                import('./ui/core.js').then(({ showToast }) => {
                    showToast('Enlace copiado al portapapeles', 'success');
                });
            }
        });

        // Cerrar al hacer clic fuera
        shareModal.addEventListener('click', (e) => {
            if (e.target === shareModal) {
                shareModal.classList.add('hidden');
            }
        });
    }

    // Actualizar contenido
    const codeInput = document.getElementById('share-code-input');
    const linkInput = document.getElementById('share-link-input');
    if (codeInput) codeInput.value = shareCode;
    if (linkInput) linkInput.value = shareLink;

    // Mostrar modal
    shareModal.classList.remove('hidden');
}

