/* INFRASTRUCTURE/INDEX.JS
   Central export file for the infrastructure layer.
   Contains external integrations, platform features, and data sync.
*/

// Authentication and cloud sync
export {
    initFirebase,
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser,
    isUserAuthenticated,
    isGuestMode,
    setGuestMode,
    getAuthState,
    saveGameToCloud,
    loadGamesFromCloud,
    saveGlobalStatsToCloud,
    loadGlobalStatsFromCloud,
    saveUserSettingsToCloud,
    loadUserSettingsFromCloud,
    syncLocalToCloud
} from './auth.js';

// Internationalization (i18n)
export {
    currentLanguage,
    translations,
    t,
    applyTranslations,
    setLanguage
} from './i18n.js';

// Audio system
export {
    initAudioSystem,
    adjustMusicIntensity,
    startBackgroundMusic,
    stopBackgroundMusic,
    playSound
} from './audio.js';

// Shake to shuffle
export * from './shake-shuffle.js';

// Changelog
export * from './changelog.js';
