/* UI/INDEX.JS
   Central export file for the UI layer.
   Contains rendering, screens, and user interaction.
*/

// Core UI (screens, navigation, toasts)
export {
    updateMobileNav,
    showScreen,
    showSubmenu,
    showRulesModal,
    renderPlayerName,
    updateHeader,
    applyAtmosphere,
    applyTheme,
    showToast,
    showMicroConfirm,
    showEpicMoment,
    showConfirmModal,
    toggleFullScreen,
    togglePageFullscreen,
    updateOracle,
    updateBreadcrumbLabel
} from './core.js';

// Bidding UI
export { initBids, setActiveBidder } from './bids.js';

// Results UI
export { showResults } from './results.js';

// Cards rendering
export { renderUltimateTeamCards, renderPlayerCard } from './cards.js';

// Charts and visualizations
export {
    renderGlobalStatsTable,
    updateScoreChart,
    updateFinalChart,
    updateHistory,
    showFinalResults
} from './charts.js';

// Sidebars
export { updateSidebars, renderSidebarStandings } from './sidebars.js';

// Bot setup UI
export { renderBotSetupSection, collectBotConfigs } from './bot-setup.js';

// Empty states
export { EMPTY_STATES, renderEmptyState } from './empty-states.js';

// Table positioning
export { calculatePlayerPositions } from './table-positioning.js';

// House rules UI
export {
    renderHouseRules,
    loadHouseRules,
    saveHouseRules
} from './house-rules-ui.js';

// Achievements UI
export {
    showAchievementNotification,
    renderAchievementsScreen
} from './achievements-ui.js';

// Nemesis UI
export { renderNemesisSection } from './nemesis-ui.js';

// Share system
export * from './share-system.js';

// Easter eggs
export * from './easter-eggs.js';

// Narrative
export * from './narrative/narrative-engine.js';
export * from './narrative/templates.js';
export * from './narrative-history.js';

// Replay controls
export * from './replay-controls.js';
