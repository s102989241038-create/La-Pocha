/* CONFIG.JS
   Application configuration and versioning.
   Central place for app metadata and environment settings.
*/

// === VERSION ===
export const APP_VERSION = '2.2.0';
export const APP_BUILD = 'beta.1';
export const APP_FULL_VERSION = `${APP_VERSION}-${APP_BUILD}`;

// === APP INFO ===
export const APP_NAME = 'La Pocha - Ultimate Edition';
export const APP_SHORT_NAME = 'La Pocha';
export const APP_AUTHOR = 'La Pocha Team';

// === ENVIRONMENT ===
export const IS_PRODUCTION = location.hostname !== 'localhost' &&
    !location.hostname.includes('127.0.0.1');
export const IS_PWA = window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

// === FEATURE FLAGS ===
export const FEATURES = {
    cloudSync: true,
    achievements: true,
    narratives: true,
    replay: true,
    ai: true,
    shakeToShuffle: true,
    debugMode: !IS_PRODUCTION
};

// === STORAGE KEYS ===
export const STORAGE_KEYS = {
    settings: 'pochaSettings',
    globalStats: 'pochaGlobalStats',
    gameHistory: 'pochaGameHistory',
    currentSession: 'pochaCurrentSession',
    houseRules: 'pochaHouseRules',
    achievements: 'pochaUnlockedAchievements',
    userId: 'pochaUserId',
    guestMode: 'pochaGuestMode'
};

// === API ENDPOINTS (for future use) ===
export const API = {
    base: IS_PRODUCTION ? 'https://api.lapocha.app' : 'http://localhost:3000',
    leaderboard: '/api/leaderboard',
    sync: '/api/sync'
};

// === PWA ===
export const PWA = {
    swPath: '/sw.js',
    manifestPath: '/manifest.json'
};

// === REGISTER SERVICE WORKER ===
export async function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) {
        console.log('[Config] Service Worker not supported');
        return null;
    }

    try {
        const registration = await navigator.serviceWorker.register(PWA.swPath);
        console.log('[Config] Service Worker registered:', registration.scope);

        // Check for updates periodically
        registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing;
            console.log('[Config] New Service Worker version found');

            newWorker.addEventListener('statechange', () => {
                if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                    // New version available - auto-reload to apply updates
                    console.log('[Config] New version installed, reloading page...');
                    dispatchEvent(new CustomEvent('sw-update-available'));

                    // Auto-reload after brief delay to let user save state
                    setTimeout(() => {
                        window.location.reload();
                    }, 1000);
                }
            });
        });

        // Force immediate update check
        registration.update();

        return registration;
    } catch (error) {
        console.error('[Config] Service Worker registration failed:', error);
        return null;
    }
}

// === ONLINE/OFFLINE STATUS ===
let isOnline = navigator.onLine;

export function getOnlineStatus() {
    return isOnline;
}

window.addEventListener('online', () => {
    isOnline = true;
    dispatchEvent(new CustomEvent('app-online'));
});

window.addEventListener('offline', () => {
    isOnline = false;
    dispatchEvent(new CustomEvent('app-offline'));
});

// === DEBUG ===
if (FEATURES.debugMode) {
    window.__POCHA_CONFIG__ = {
        APP_VERSION,
        APP_FULL_VERSION,
        IS_PRODUCTION,
        IS_PWA,
        FEATURES,
        STORAGE_KEYS
    };
    console.log('[Config] Debug mode enabled. Access config via window.__POCHA_CONFIG__');
}
