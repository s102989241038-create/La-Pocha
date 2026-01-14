/* SEASONS-TITLES.JS (UI Layer Wrapper)
   Re-exports from domain layer.
   Domain logic lives in ./domain/seasons-titles.js and ./domain/metagame/
*/

// Re-export everything from domain
export * from './domain/seasons-titles.js';

// Also available individual imports from metagame
export {
    getCurrentSeason,
    getSeasonIdForDate,
    filterGamesBySeason,
    calculateSeasonRanking,
    getSeasonsHistory,
    SEASON_TYPES,
    SEASON_DURATIONS
} from './domain/metagame/seasons.js';

export {
    calculatePlayerTitles,
    TITLES
} from './domain/metagame/titles.js';

export {
    calculateMVP,
    MVPCriteria
} from './domain/metagame/mvp.js';
