/* GAME-STATE.JS
   Fuente canónica del estado de la aplicación.
   Centraliza todas las variables reactivas y la persistencia de datos.
   
   ARQUITECTURA:
   - Este archivo define la estructura del estado (shape)
   - Las mutaciones deben hacerse via dispatch() + reducers
   - El objeto 'state' mutable se mantiene para compatibilidad durante la migración
*/

// --- CONSTANTES ---

export const avatarColors = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#fb8c00', '#8e24aa', '#00acc1', '#d81b60'];

export const gameModeRules = {
    normal: {
        title: "Partida Normal",
        content: "El objetivo es acertar el número de bazas que te harás en cada ronda. Las rondas van subiendo de 1 carta hasta el máximo posible, se juegan tantas rondas como jugadores en el máximo, y luego se baja hasta 1 carta de nuevo."
    },
    rapid: {
        title: "Pocha Rápida",
        content: "Una versión acelerada de la Pocha. En todas las rondas se juega con el número máximo de cartas posible. Ideal para partidas más cortas y directas."
    },
    'rapid-normal': {
        title: "Rápida Normal",
        content: "Se juega siempre con el máximo de cartas. Las apuestas son clásicas: el que reparte es el último en pedir y no puede pedir un número de bazas que haga que la suma total sea igual a las cartas en juego."
    },
    'rapid-auction': {
        title: "Rápida Subasta",
        content: "Se juega siempre con el máximo de cartas. Antes de empezar la ronda, los jugadores pujan para decidir quién elige el palo que pinta. El ganador de la subasta debe hacerse, como mínimo, las bazas que ha pujado."
    }
};

export const defaultSettings = {
    theme: 'light',
    atmosphere: 'casino', // Tema profesional por defecto (Taberna desactivado)
    fontSize: 'normal',
    animations: true,
    vibration: true,
    autosave: true,
    historyLimit: 20,
    showTimer: true,
    showAdvancedStats: true,
    language: 'es',
    screenKeepAlive: false, // MEJORA: Nueva opción por defecto
    scoring: {
        hitBase: 10,
        hitPerTrick: 5,
        missPerTrick: -5
    }
};

// --- CONTENEDOR DE ESTADO DEL JUEGO (GAME STATE) ---
// 
// ENTIDAD: PARTIDA
// Este objeto representa la PARTIDA actual (en curso o recién finalizada)
// 
// Reglas:
// - Si isFinished = false → Partida en curso (editable)
// - Si isFinished = true → Partida finalizada (solo lectura, pasa a Historial)
//
export const state = {
    // === PARTIDA: Jugadores y Configuración ===
    players: [], // Jugadores de esta partida
    deck: 40, // Baraja usada en esta partida
    max: 0, // Máximo de cartas por ronda

    // === PARTIDA: Progreso ===
    round: 1, // Ronda actual
    deal: 0, // Índice del jugador que reparte
    cards: 0, // Cartas en la ronda actual
    firstDealer: 0, // Primer repartidor (para referencia)
    maxRoundsPlayed: 0, // Rondas jugadas hasta ahora

    // === PARTIDA: Estado de la ronda actual ===
    bids: [], // Apuestas de la ronda actual
    made: [], // Bazas hechas en la ronda actual
    tempMade: [], // Temporal mientras se introducen resultados
    scores: [], // Puntuaciones acumuladas de cada jugador

    // === PARTIDA: Historial de esta partida ===
    log: [], // Log de acciones (para debugging)
    gameHistory: [], // Historial de rondas de ESTA partida (cada ronda con bids, made, pts)
    actionHistory: [], // Para la función UNDO (historial de acciones reversibles)

    // === PARTIDA: Configuración ===
    gameMode: 'normal', // Modo de juego (normal, rapid)
    rapidRoundCount: 0, // Contador de rondas en modo rápido
    rapidType: 'normal', // Tipo de rápida (normal, auction)
    scoringRules: { hitBase: 10, hitPerTrick: 5, missPerTrick: -5 }, // Reglas de puntuación
    setupOrigin: 'new-game-submenu', // De dónde vino la configuración

    // === PARTIDA: Subasta (solo para modo rapid-auction) ===
    auctionBids: [], // Pujas de la subasta
    auctionWinner: null, // Ganador de la subasta
    auctionSuit: null, // Palo elegido por el ganador
    auctionOrosX2: false, // Si los oros valen doble en esta ronda

    // === PARTIDA: Sesión y Tiempos ===
    currentGameId: null, // ID único de esta partida
    gameStartTime: null, // Cuándo empezó la partida
    gameTimerInterval: null, // Referencia al intervalo del temporizador
    elapsedTime: 0, // Tiempo transcurrido
    isTimerPaused: false, // Si el temporizador está pausado
    isFinished: false, // CRÍTICO: true = Partida finalizada (solo lectura), false = En curso (editable)

    // Instancias de Gráficos (Chart.js)
    scoreChart: null,
    finalChart: null,
    oracleChart: null, // Mini-gráfico de El Oráculo

    // UI Helpers y Control de Flujo
    activeBidderIndex: null, // MEJORA: Crucial para restaurar estados en Bids
    preEditState: null,

    // Sistema
    wakeLockSentinel: null // MEJORA: Referencia al bloqueo de pantalla nativo
};

// --- GESTIÓN DE CONFIGURACIÓN (SETTINGS) ---

export let settings = { ...defaultSettings };

export function loadSettings() {
    try {
        const savedSettings = JSON.parse(localStorage.getItem('pochaSettings'));
        settings = { ...defaultSettings, ...savedSettings };
        if (!settings.scoring) {
            settings.scoring = { ...defaultSettings.scoring };
        }

        // FIX: Eliminar modo Taberna forzosamente
        if (settings.atmosphere === 'taberna') {
            settings.atmosphere = 'casino';
            saveSettings(); // Actualizar storage
        }

        return settings;
    } catch (e) {
        console.error("Error cargando settings, usando defaults", e);
        settings = { ...defaultSettings };
        return settings;
    }
}

export function saveSettings() {
    localStorage.setItem('pochaSettings', JSON.stringify(settings));
}

// --- GESTIÓN DE ESTADÍSTICAS GLOBALES ---
//
// ENTIDAD: USUARIO (Estadísticas Agregadas)
// Este objeto contiene estadísticas agregadas del usuario a través de todas sus partidas
//
// Contiene:
// - players: Estadísticas por jugador (victorias, partidas, puntos totales, etc.)
// - records: Récords históricos (puntuación más alta, etc.)
//
// Reglas:
// - Se actualiza cuando finaliza una partida
// - Es solo lectura para el usuario (se muestra, no se edita directamente)
// - Se calcula automáticamente desde el Historial
//
export let globalStats = {
    players: {}, // Estadísticas agregadas por nombre de jugador
    records: { highestScoreEver: { score: 0, playerName: '-', date: null } } // Récords históricos
};

export function loadGlobalStats() {
    try {
        // Primero intentar cargar desde localStorage del usuario si hay userId guardado
        const userId = localStorage.getItem('pochaUserId');
        const isGuest = localStorage.getItem('pochaGuestMode') === 'true';

        // Si hay usuario y no es invitado, cargar desde su almacenamiento
        if (userId && !isGuest) {
            const userStats = localStorage.getItem(`pochaGlobalStats_${userId}`);
            if (userStats) {
                const stats = JSON.parse(userStats);
                if (stats && stats.players) {
                    globalStats = stats;
                    return;
                }
            }
        }

        // Fallback: cargar desde localStorage global (modo invitado o sin cuenta)
        const stats = JSON.parse(localStorage.getItem('pochaGlobalStats'));
        if (stats && stats.players) {
            globalStats = stats;
        } else {
            globalStats = { players: {}, records: { highestScoreEver: { score: 0, playerName: '-', date: null } } };
        }
    } catch (e) {
        console.error('error_loading_global_stats', e);
        globalStats = { players: {}, records: { highestScoreEver: { score: 0, playerName: '-', date: null } } };
    }
}

export function saveGlobalStats() {
    // Importar dinámicamente para evitar dependencias circulares
    import('../infrastructure/auth.js').then(({ getAuthState, saveGlobalStatsToCloud, isGuestMode }) => {
        const authState = getAuthState();

        // Guardar en localStorage (con prefijo de usuario si está autenticado)
        if (authState.isAuthenticated) {
            localStorage.setItem(`pochaGlobalStats_${authState.user.uid}`, JSON.stringify(globalStats));
            // Intentar guardar en la nube de forma asíncrona (no en modo invitado)
            if (!isGuestMode()) {
                saveGlobalStatsToCloud(globalStats).catch(error => {
                    console.error('Error guardando estadísticas en la nube:', error);
                });
            }
        } else {
            // Modo invitado o sin cuenta: guardar solo localmente
            localStorage.setItem('pochaGlobalStats', JSON.stringify(globalStats));
        }
    }).catch(() => {
        // Fallback si no se puede importar
        localStorage.setItem('pochaGlobalStats', JSON.stringify(globalStats));
    });
}

// --- GESTIÓN DE SESIÓN ACTIVA (F5 Persistence) ---

export function saveCurrentSession(stateOverride = null) {
    try {
        const stateToSave = stateOverride || state;
        // Crear una copia profunda del estado, excluyendo objetos no serializables
        const sessionState = JSON.parse(JSON.stringify(stateToSave, (key, value) => {
            // Excluir objetos de Chart.js y otros objetos no serializables
            if (key === 'scoreChart' || key === 'finalChart' || key === 'oracleChart') {
                return undefined; // No incluir en la serialización
            }
            if (key === 'gameTimerInterval' || key === 'wakeLockSentinel') {
                return undefined; // No serializable
            }
            // Excluir funciones
            if (typeof value === 'function') {
                return undefined;
            }
            // Excluir objetos con referencias circulares (Chart.js tiene $context.chart)
            if (value && typeof value === 'object' && value.constructor && value.constructor.name === 'Chart') {
                return undefined;
            }
            // Excluir objetos que contengan referencias a Chart
            if (value && typeof value === 'object' && '$context' in value) {
                return undefined;
            }
            return value;
        }));

        // Asegurar que los gráficos no estén presentes
        delete sessionState.scoreChart;
        delete sessionState.finalChart;
        delete sessionState.oracleChart;
        delete sessionState.gameTimerInterval;
        delete sessionState.wakeLockSentinel;

        const gameScreen = document.querySelector('#game');
        const finalScreen = document.querySelector('#final-results');

        sessionState.currentScreen = (gameScreen && gameScreen.classList.contains('active')) ? 'game' :
            ((finalScreen && finalScreen.classList.contains('active')) ? 'final-results' : 'menu');

        // Guardar fase específica para saber qué restaurar (bids = apuestas, results = resultados)
        const bidsEl = document.querySelector('#bids');
        sessionState.roundPhase = (bidsEl && !bidsEl.classList.contains('hidden')) ? 'bids' : 'results';

        const sessionJSON = JSON.stringify(sessionState);
        localStorage.setItem('pochaActiveSession', sessionJSON);

        // Espejo para compatibilidad con instrucciones de usuario
        localStorage.setItem('saved_game_data', sessionJSON);
        if (sessionState.currentScreen) {
            localStorage.setItem('current_screen', sessionState.currentScreen);
        }
    } catch (error) {
        console.error('Error saving current session:', error);
        // Fallback: intentar guardar solo los datos esenciales sin objetos complejos
        try {
            const essentialState = {
                players: state.players,
                deck: state.deck,
                max: state.max,
                round: state.round,
                deal: state.deal,
                cards: state.cards,
                firstDealer: state.firstDealer,
                maxRoundsPlayed: state.maxRoundsPlayed,
                bids: state.bids,
                made: state.made,
                tempMade: state.tempMade,
                scores: state.scores,
                gameHistory: state.gameHistory,
                actionHistory: state.actionHistory,
                gameMode: state.gameMode,
                rapidRoundCount: state.rapidRoundCount,
                rapidType: state.rapidType,
                scoringRules: state.scoringRules,
                currentGameId: state.currentGameId,
                gameStartTime: state.gameStartTime,
                elapsedTime: state.elapsedTime,
                isTimerPaused: state.isTimerPaused,
                activeBidderIndex: state.activeBidderIndex,
                isFinished: state.isFinished
            };

            const gameScreen = document.querySelector('#game');
            const finalScreen = document.querySelector('#final-results');
            essentialState.currentScreen = (gameScreen && gameScreen.classList.contains('active')) ? 'game' :
                ((finalScreen && finalScreen.classList.contains('active')) ? 'final-results' : 'menu');

            const bidsEl = document.querySelector('#bids');
            essentialState.roundPhase = (bidsEl && !bidsEl.classList.contains('hidden')) ? 'bids' : 'results';

            const essentialJSON = JSON.stringify(essentialState);
            localStorage.setItem('pochaActiveSession', essentialJSON);
            localStorage.setItem('saved_game_data', essentialJSON); // Espejo de seguridad
            if (essentialState.currentScreen) {
                localStorage.setItem('current_screen', essentialState.currentScreen);
            }
        } catch (fallbackError) {
            console.error('Fallback save also failed:', fallbackError);
        }
    }
}

export function loadCurrentSession() {
    try {
        const sessionData = localStorage.getItem('pochaActiveSession') || localStorage.getItem('saved_game_data');
        return JSON.parse(sessionData);
    } catch (e) {
        return null;
    }
}

export function clearCurrentSession() {
    localStorage.removeItem('pochaActiveSession');
}

export function resetGameState() {
    state.round = 1;
    state.rapidRoundCount = 0;
    state.log = [];
    state.gameHistory = [];
    state.scores = [];
    state.bids = [];
    state.made = [];
    state.tempMade = [];
    state.maxRoundsPlayed = 0;
    state.auctionBids = [];
    state.actionHistory = [];
    state.auctionWinner = null;
    state.auctionSuit = null;
    state.auctionOrosX2 = false;
    state.currentGameId = null;
    state.elapsedTime = 0;
    state.isTimerPaused = false;
    state.preEditState = null;
    state.activeBidderIndex = null;
    state.wakeLockSentinel = null;
    state.isFinished = false; // CRÍTICO: Asegurar que siempre se inicialice en false

    if (state.gameTimerInterval) {
        clearInterval(state.gameTimerInterval);
        state.gameTimerInterval = null;
    }
    clearCurrentSession();
}

// Función solicitada por el usuario para actualización rápida de estado
export function updateGameState() {
    saveCurrentSession();
}

// ============================================
// SINCRONIZACIÓN CON STORE (Migración Gradual)
// ============================================

/**
 * Sincroniza el objeto state mutable con el store inmutable.
 * Usar después de mutaciones directas durante la migración.
 * Objetivo: eliminar esta función cuando todas las mutaciones usen dispatch.
 */
export function syncStateToStore() {
    import('./store.js').then(({ replaceState }) => {
        replaceState({
            game: { ...state },
            settings: { ...settings },
            globalStats: { ...globalStats }
        });
    }).catch(err => {
        console.warn('syncStateToStore: store not available', err);
    });
}