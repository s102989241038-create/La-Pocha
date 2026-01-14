
/* USER-AUTH.JS
   Sistema de autenticación y sincronización de usuarios con Firebase.
   Permite guardar partidas en la nube y acceder desde cualquier dispositivo.
*/

// Importar las funciones necesarias de Firebase
// IMPORTANTE: El usuario necesitará configurar su proyecto Firebase
// y añadir las credenciales en este archivo o mediante variables de entorno

// Para usar Firebase, descomentar estas líneas y configurar con las credenciales del proyecto:
// import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
// import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
// import { getFirestore, collection, doc, setDoc, getDoc, getDocs, deleteDoc } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';


// Configuración de Firebase (REEMPLAZAR CON TUS PROPIAS CREDENCIALES)
const firebaseConfig = {
    apiKey: "TU_API_KEY",
    authDomain: "TU_AUTH_DOMAIN",
    projectId: "TU_PROJECT_ID",
    storageBucket: "TU_STORAGE_BUCKET",
    messagingSenderId: "TU_MESSAGING_SENDER_ID",
    appId: "TU_APP_ID"
};

// Estado de autenticación
let firebaseApp = null;
let auth = null;
let db = null;
let currentUser = null;
let authInitialized = false;

// Inicializar Firebase (se llamará desde main.js)
export async function initFirebase(config = null) {
    try {
        // Si no se proporciona configuración, intentar cargar desde localStorage o usar configuración por defecto
        const firebaseConfigToUse = config || getFirebaseConfig();

        if (!firebaseConfigToUse || !firebaseConfigToUse.apiKey || firebaseConfigToUse.apiKey === "TU_API_KEY") {
            // Firebase no configurado - modo silencioso (solo log en desarrollo)
            if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
                console.info('Firebase no configurado. Funcionará solo con localStorage.');
            }
            return false;
        }

        // NOTA: El usuario debe descomentar las importaciones de Firebase y ajustar según la versión
        // Por ahora, usamos una implementación simulada que funciona con localStorage
        // pero preparada para Firebase real

        // Para implementación real de Firebase, descomentar:
        /*
        firebaseApp = initializeApp(firebaseConfigToUse);
        auth = getAuth(firebaseApp);
        db = getFirestore(firebaseApp);
        
        onAuthStateChanged(auth, (user) => {
            currentUser = user;
            if (user) {
                console.log('Usuario autenticado:', user.email);
                localStorage.setItem('pochaUserId', user.uid);
                localStorage.setItem('pochaUserEmail', user.email);
                document.dispatchEvent(new CustomEvent('pocha:user-logged-in', { detail: { userId: user.uid, email: user.email } }));
            } else {
                localStorage.removeItem('pochaUserId');
                localStorage.removeItem('pochaUserEmail');
                document.dispatchEvent(new CustomEvent('pocha:user-logged-out'));
            }
        });
        */

        authInitialized = true;

        // Cargar usuario desde localStorage si existe
        const savedUserId = localStorage.getItem('pochaUserId');
        const savedUserEmail = localStorage.getItem('pochaUserEmail');
        if (savedUserId && savedUserEmail) {
            currentUser = { uid: savedUserId, email: savedUserEmail };
            document.dispatchEvent(new CustomEvent('pocha:user-logged-in', { detail: { userId: savedUserId, email: savedUserEmail } }));
        }

        return true;
    } catch (error) {
        console.error('Error inicializando Firebase:', error);
        authInitialized = false;
        return false;
    }
}

// Obtener configuración de Firebase desde localStorage o usar la por defecto
function getFirebaseConfig() {
    try {
        const saved = localStorage.getItem('pochaFirebaseConfig');
        if (saved) {
            return JSON.parse(saved);
        }
    } catch (e) {
        console.error('Error cargando configuración de Firebase:', e);
    }
    return firebaseConfig;
}

// Guardar configuración de Firebase
export function saveFirebaseConfig(config) {
    try {
        localStorage.setItem('pochaFirebaseConfig', JSON.stringify(config));
        return true;
    } catch (e) {
        console.error('Error guardando configuración de Firebase:', e);
        return false;
    }
}

// Registrar nuevo usuario
export async function registerUser(email, password, displayName = null) {
    try {
        if (!authInitialized || !auth) {
            throw new Error('Firebase no está inicializado. Por favor, configura Firebase primero.');
        }

        // Para implementación real:
        /*
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        if (displayName) {
            await updateProfile(user, { displayName });
        }
        
        // Crear perfil de usuario en Firestore
        await setDoc(doc(db, 'users', user.uid), {
            email: user.email,
            displayName: displayName || user.email.split('@')[0],
            createdAt: new Date().toISOString()
        });
        
        return { success: true, userId: user.uid, email: user.email };
        */

        // Implementación simulada para testing (usar solo si Firebase no está disponible)
        // En producción, usar la implementación real arriba
        const userId = 'local_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem('pochaUserId', userId);
        localStorage.setItem('pochaUserEmail', email);
        currentUser = { uid: userId, email: email };

        document.dispatchEvent(new CustomEvent('pocha:user-logged-in', { detail: { userId, email } }));

        return { success: true, userId, email };

    } catch (error) {
        console.error('Error registrando usuario:', error);
        return { success: false, error: error.message };
    }
}

// Iniciar sesión
export async function loginUser(email, password) {
    try {
        if (!authInitialized || !auth) {
            throw new Error('Firebase no está inicializado. Por favor, configura Firebase primero.');
        }

        // Para implementación real:
        /*
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        return { success: true, userId: user.uid, email: user.email };
        */

        // Implementación simulada
        const savedEmail = localStorage.getItem('pochaUserEmail');
        if (savedEmail === email) {
            const userId = localStorage.getItem('pochaUserId') || 'local_' + Date.now();
            currentUser = { uid: userId, email: email };
            document.dispatchEvent(new CustomEvent('pocha:user-logged-in', { detail: { userId, email } }));
            return { success: true, userId, email };
        } else {
            return { success: false, error: 'Usuario no encontrado. Por favor, regístrate primero.' };
        }

    } catch (error) {
        console.error('Error iniciando sesión:', error);
        return { success: false, error: error.message };
    }
}

// Cerrar sesión
export async function logoutUser() {
    try {
        if (auth) {
            // await signOut(auth);
        }

        currentUser = null;
        localStorage.removeItem('pochaUserId');
        localStorage.removeItem('pochaUserEmail');
        localStorage.removeItem('pochaGuestMode');
        document.dispatchEvent(new CustomEvent('pocha:user-logged-out'));

        return { success: true };
    } catch (error) {
        console.error('Error cerrando sesión:', error);
        return { success: false, error: error.message };
    }
}

// Obtener usuario actual
export function getCurrentUser() {
    if (currentUser) {
        return currentUser;
    }

    const savedUserId = localStorage.getItem('pochaUserId');
    const savedUserEmail = localStorage.getItem('pochaUserEmail');

    if (savedUserId && savedUserEmail) {
        currentUser = { uid: savedUserId, email: savedUserEmail };
        return currentUser;
    }

    return null;
}

// Verificar si hay un usuario autenticado
export function isUserAuthenticated() {
    return getCurrentUser() !== null;
}

// Verificar si está en modo invitado
export function isGuestMode() {
    return localStorage.getItem('pochaGuestMode') === 'true';
}

// Activar modo invitado
export function setGuestMode(guest = true) {
    if (guest) {
        localStorage.setItem('pochaGuestMode', 'true');
        // Limpiar datos de usuario si existen
        localStorage.removeItem('pochaUserId');
        localStorage.removeItem('pochaUserEmail');
        currentUser = null;
        document.dispatchEvent(new CustomEvent('pocha:guest-mode-enabled'));
    } else {
        localStorage.removeItem('pochaGuestMode');
    }
}

// Obtener estado de autenticación completo
export function getAuthState() {
    const user = getCurrentUser();
    const guest = isGuestMode();

    return {
        isAuthenticated: user !== null,
        isGuest: guest,
        user: user
    };
}

// Guardar partida en Firebase
export async function saveGameToCloud(gameData) {
    // No guardar en la nube si está en modo invitado
    if (isGuestMode()) {
        return { success: false, error: 'Modo invitado', local: true };
    }

    const user = getCurrentUser();
    if (!user) {
        console.warn('No hay usuario autenticado. Guardando solo en localStorage.');
        return { success: false, error: 'No autenticado' };
    }

    try {
        if (!db) {
            // Si no hay Firebase, guardar en localStorage con prefijo de usuario
            const userHistory = getUserLocalHistory();
            const existingIndex = userHistory.findIndex(game => game.id === gameData.id);

            if (existingIndex !== -1) {
                userHistory[existingIndex] = gameData;
            } else {
                userHistory.push(gameData);
            }

            saveUserLocalHistory(userHistory);
            return { success: true, local: true };
        }

        // Implementación real con Firestore:
        /*
        const gameRef = doc(db, 'users', user.uid, 'games', gameData.id.toString());
        await setDoc(gameRef, {
            ...gameData,
            userId: user.uid,
            updatedAt: new Date().toISOString()
        });
        */

        return { success: true };
    } catch (error) {
        console.error('Error guardando partida en la nube:', error);
        return { success: false, error: error.message };
    }
}

// Cargar partidas desde Firebase
export async function loadGamesFromCloud() {
    const user = getCurrentUser();
    if (!user) {
        return [];
    }

    try {
        if (!db) {
            // Si no hay Firebase, cargar desde localStorage con prefijo de usuario
            return getUserLocalHistory();
        }

        // Implementación real con Firestore:
        /*
        const gamesRef = collection(db, 'users', user.uid, 'games');
        const snapshot = await getDocs(gamesRef);
        const games = [];
        snapshot.forEach(doc => {
            games.push(doc.data());
        });
        return games.sort((a, b) => (b.date || 0) - (a.date || 0));
        */

        return getUserLocalHistory();
    } catch (error) {
        console.error('Error cargando partidas desde la nube:', error);
        return [];
    }
}

// Guardar estadísticas globales en Firebase
export async function saveGlobalStatsToCloud(stats) {
    // No guardar en la nube si está en modo invitado
    if (isGuestMode()) {
        return { success: false, error: 'Modo invitado', local: true };
    }

    const user = getCurrentUser();
    if (!user) {
        return { success: false, error: 'No autenticado' };
    }

    try {
        if (!db) {
            // Guardar en localStorage con prefijo de usuario
            localStorage.setItem(`pochaGlobalStats_${user.uid}`, JSON.stringify(stats));
            return { success: true, local: true };
        }

        // Implementación real:
        /*
        const statsRef = doc(db, 'users', user.uid, 'stats', 'global');
        await setDoc(statsRef, {
            ...stats,
            userId: user.uid,
            updatedAt: new Date().toISOString()
        });
        */

        return { success: true };
    } catch (error) {
        console.error('Error guardando estadísticas en la nube:', error);
        return { success: false, error: error.message };
    }
}

// Cargar estadísticas globales desde Firebase
export async function loadGlobalStatsFromCloud() {
    const user = getCurrentUser();
    if (!user) {
        return null;
    }

    try {
        if (!db) {
            const saved = localStorage.getItem(`pochaGlobalStats_${user.uid}`);
            if (saved) {
                return JSON.parse(saved);
            }
            return null;
        }

        // Implementación real:
        /*
        const statsRef = doc(db, 'users', user.uid, 'stats', 'global');
        const statsDoc = await getDoc(statsRef);
        if (statsDoc.exists()) {
            return statsDoc.data();
        }
        */

        return null;
    } catch (error) {
        console.error('Error cargando estadísticas desde la nube:', error);
        return null;
    }
}

// Guardar configuración del usuario en Firebase
export async function saveUserSettingsToCloud(userSettings) {
    const user = getCurrentUser();
    if (!user) {
        return { success: false, error: 'No autenticado' };
    }

    try {
        if (!db) {
            localStorage.setItem(`pochaSettings_${user.uid}`, JSON.stringify(userSettings));
            return { success: true, local: true };
        }

        // Implementación real:
        /*
        const settingsRef = doc(db, 'users', user.uid, 'settings', 'user');
        await setDoc(settingsRef, {
            ...userSettings,
            userId: user.uid,
            updatedAt: new Date().toISOString()
        });
        */

        return { success: true };
    } catch (error) {
        console.error('Error guardando configuración en la nube:', error);
        return { success: false, error: error.message };
    }
}

// Cargar configuración del usuario desde Firebase
export async function loadUserSettingsFromCloud() {
    const user = getCurrentUser();
    if (!user) {
        return null;
    }

    try {
        if (!db) {
            const saved = localStorage.getItem(`pochaSettings_${user.uid}`);
            if (saved) {
                return JSON.parse(saved);
            }
            return null;
        }

        // Implementación real:
        /*
        const settingsRef = doc(db, 'users', user.uid, 'settings', 'user');
        const settingsDoc = await getDoc(settingsRef);
        if (settingsDoc.exists()) {
            return settingsDoc.data();
        }
        */

        return null;
    } catch (error) {
        console.error('Error cargando configuración desde la nube:', error);
        return null;
    }
}

// Funciones helper para localStorage con prefijo de usuario
function getUserLocalHistory() {
    const user = getCurrentUser();
    if (!user) return [];

    try {
        const saved = localStorage.getItem(`pochaGameHistory_${user.uid}`);
        return saved ? JSON.parse(saved) : [];
    } catch (e) {
        return [];
    }
}

function saveUserLocalHistory(history) {
    const user = getCurrentUser();
    if (!user) return;

    localStorage.setItem(`pochaGameHistory_${user.uid}`, JSON.stringify(history));
}

// Sincronizar datos locales con la nube
export async function syncLocalToCloud() {
    const user = getCurrentUser();
    if (!user || !db) {
        return { success: false, error: 'No hay conexión a Firebase' };
    }

    try {
        // Cargar datos locales
        const localHistory = getUserLocalHistory();
        const localStats = localStorage.getItem(`pochaGlobalStats_${user.uid}`);
        const localSettings = localStorage.getItem(`pochaSettings_${user.uid}`);

        // Subir a la nube
        if (localHistory.length > 0) {
            for (const game of localHistory) {
                await saveGameToCloud(game);
            }
        }

        if (localStats) {
            await saveGlobalStatsToCloud(JSON.parse(localStats));
        }

        if (localSettings) {
            await saveUserSettingsToCloud(JSON.parse(localSettings));
        }

        return { success: true };
    } catch (error) {
        console.error('Error sincronizando datos:', error);
        return { success: false, error: error.message };
    }
}

