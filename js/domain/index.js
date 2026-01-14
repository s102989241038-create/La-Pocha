/* DOMAIN/INDEX.JS
   Central export file for the domain layer.
   Contains pure game logic with no UI dependencies.
*/

// Game logic and scoring
export {
    calculateRoundPoints,
    computeTotalScores,
    getValidDecks,
    isValidBidSum,
    getForbiddenBid,
    calculateNewGlobalStats,
    calculateGameStats,
    getAISummary
} from './game-logic.js';

// House rules (pure data and logic only)
export {
    HOUSE_RULES,
    getActiveHouseRules,
    isHouseRuleActive,
    setHouseRuleActive,
    loadHouseRulesFromData,
    getHouseRulesData
} from './house-rules.js';

// Achievements system (pure data and logic only)
export {
    ACHIEVEMENT_TYPES,
    ACHIEVEMENT_REWARDS,
    ACHIEVEMENTS,
    getUnlockedAchievements,
    unlockAchievement,
    getAchievementProgress,
    getActiveRewards,
    checkAchievements,
    IMPORTANT_ACHIEVEMENTS,
    getImportantAchievements,
    getPrimaryAchievementTitle,
    getActiveBadges,
    getActiveAchievementsForProfile
} from './achievements.js';

// Moment detection
export {
    MOMENT_TYPES,
    detectMoments,
    getMomentsHistory,
    clearMomentsHistory
} from './moment-system.js';

// Nemesis/Rivalry system (pure calculation only)
export {
    calculateNemesisRivalries,
    getTopNemesis
} from './nemesis-system.js';

// Seasons and titles
export * from './seasons-titles.js';

// Metagame components
export * from './metagame/mvp.js';
export * from './metagame/seasons.js';
export * from './metagame/titles.js';

// Deck system (Spanish cards)
export * from './deck.js';
