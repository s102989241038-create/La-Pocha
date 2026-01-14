/* ACHIEVEMENTS.JS (Domain Layer)
   Achievement definitions and pure logic.
   No DOM manipulation - UI functions are in ui/achievements-ui.js
*/

import { state } from '../state/game-state.js';

// Tipos de logros
export const ACHIEVEMENT_TYPES = {
    INSTANT: 'instant',      // Se desbloquea en un momento
    PROGRESSIVE: 'progressive', // Requiere progreso acumulado
    HIDDEN: 'hidden'         // No visible hasta desbloquear
};

// Recompensas visuales
export const ACHIEVEMENT_REWARDS = {
    AVATAR_FRAME: 'avatar_frame',  // Marco de avatar
    BADGE: 'badge',                 // Insignia en mesa
    TITLE: 'title',                 // Título bajo el nombre
    NONE: 'none'
};

export const ACHIEVEMENTS = [
    // === LOGROS PROGRESIVOS CON NARRATIVA ===
    {
        id: 'the_accountant',
        title: 'El Contable',
        narrative: 'La precisión es tu virtud. Cada cálculo, cada suma, perfectamente ejecutada.',
        description: 'Acertar 50 rondas sin fallar ninguna',
        icon: '📊',
        type: ACHIEVEMENT_TYPES.PROGRESSIVE,
        hidden: false,
        progress: {
            target: 50,
            current: (gameHistory, scores, playerIndex = null) => {
                // Contar aciertos consecutivos para un jugador específico o el mejor
                let maxStreak = 0;
                const players = playerIndex !== null ? [playerIndex] : Array.from({ length: scores.length }, (_, i) => i);

                players.forEach(idx => {
                    let streak = 0;
                    for (const round of gameHistory) {
                        if (round.bids[idx] === round.made[idx] && round.bids[idx] !== null) {
                            streak++;
                            maxStreak = Math.max(maxStreak, streak);
                        } else {
                            streak = 0;
                        }
                    }
                });
                return maxStreak;
            }
        },
        reward: ACHIEVEMENT_REWARDS.AVATAR_FRAME,
        rewardData: { frame: 'golden-accountant' },
        condition: (gameHistory, scores) => {
            for (let i = 0; i < scores.length; i++) {
                let streak = 0;
                for (const round of gameHistory) {
                    if (round.bids[i] === round.made[i] && round.bids[i] !== null) {
                        streak++;
                        if (streak >= 50) return true;
                    } else {
                        streak = 0;
                    }
                }
            }
            return false;
        }
    },
    {
        id: 'the_seer',
        title: 'El Vidente',
        narrative: 'El futuro te pertenece. Ves más allá de las cartas, más allá del azar.',
        description: 'Acertar 10 rondas seguidas',
        icon: '🔮',
        type: ACHIEVEMENT_TYPES.INSTANT,
        hidden: false,
        progress: {
            target: 10,
            current: (gameHistory, scores) => {
                if (gameHistory.length < 10) return 0;
                let maxStreak = 0;
                for (let i = 0; i < scores.length; i++) {
                    let streak = 0;
                    for (let round = gameHistory.length - 1; round >= 0; round--) {
                        const roundData = gameHistory[round];
                        if (roundData.bids[i] === roundData.made[i] && roundData.bids[i] !== null) {
                            streak++;
                        } else {
                            break;
                        }
                    }
                    maxStreak = Math.max(maxStreak, streak);
                }
                return Math.min(maxStreak, 10);
            }
        },
        reward: ACHIEVEMENT_REWARDS.TITLE,
        rewardData: { title: 'El Vidente' },
        condition: (gameHistory, scores) => {
            if (gameHistory.length < 10) return false;
            for (let i = 0; i < scores.length; i++) {
                let streak = 0;
                for (let round = gameHistory.length - 1; round >= 0 && streak < 10; round--) {
                    const roundData = gameHistory[round];
                    if (roundData.bids[i] === roundData.made[i] && roundData.bids[i] !== null) {
                        streak++;
                    } else {
                        break;
                    }
                }
                if (streak >= 10) return true;
            }
            return false;
        }
    },
    {
        id: 'rookie_to_legend',
        title: 'De Rookie a Leyenda',
        narrative: 'El camino comienza con un paso. Y luego otro. Y otro más.',
        description: 'Jugar 100 partidas',
        icon: '⭐',
        type: ACHIEVEMENT_TYPES.PROGRESSIVE,
        hidden: false,
        progress: {
            target: 100,
            current: () => {
                try {
                    const history = JSON.parse(localStorage.getItem('pochaGameHistory') || '[]');
                    return history.length;
                } catch {
                    return 0;
                }
            }
        },
        reward: ACHIEVEMENT_REWARDS.AVATAR_FRAME,
        rewardData: { frame: 'legendary' },
        condition: () => {
            try {
                const history = JSON.parse(localStorage.getItem('pochaGameHistory') || '[]');
                return history.length >= 100;
            } catch {
                return false;
            }
        }
    },
    {
        id: 'sniper',
        title: 'Sniper',
        narrative: 'Precisión quirúrgica. Cada apuesta, un tiro al blanco.',
        description: 'Acertar 5 rondas seguidas',
        icon: '🎯',
        type: ACHIEVEMENT_TYPES.INSTANT,
        hidden: false,
        progress: {
            target: 5,
            current: (gameHistory, scores) => {
                if (gameHistory.length < 5) return 0;
                let maxStreak = 0;
                for (let i = 0; i < scores.length; i++) {
                    let streak = 0;
                    for (let round = gameHistory.length - 1; round >= 0; round--) {
                        const roundData = gameHistory[round];
                        if (roundData.bids[i] === roundData.made[i] && roundData.bids[i] !== null) {
                            streak++;
                        } else {
                            break;
                        }
                    }
                    maxStreak = Math.max(maxStreak, streak);
                }
                return Math.min(maxStreak, 5);
            }
        },
        reward: ACHIEVEMENT_REWARDS.BADGE,
        rewardData: { badge: 'sniper' },
        condition: (gameHistory, scores) => {
            if (gameHistory.length < 5) return false;
            for (let i = 0; i < scores.length; i++) {
                let streak = 0;
                for (let round = gameHistory.length - 1; round >= 0 && streak < 5; round--) {
                    const roundData = gameHistory[round];
                    if (roundData.bids[i] === roundData.made[i] && roundData.bids[i] !== null) {
                        streak++;
                    } else {
                        break;
                    }
                }
                if (streak >= 5) return true;
            }
            return false;
        }
    },
    {
        id: 'the_wall',
        title: 'El Muro',
        narrative: 'Inamovible. Imparable. Una fortaleza de puntos.',
        description: 'Ganar una partida con más de 200 puntos',
        icon: '🧱',
        type: ACHIEVEMENT_TYPES.INSTANT,
        hidden: false,
        reward: ACHIEVEMENT_REWARDS.TITLE,
        rewardData: { title: 'El Muro' },
        condition: (gameHistory, scores) => {
            const maxScore = Math.max(...scores);
            return maxScore > 200;
        }
    },
    {
        id: 'kamikaze',
        title: 'Kamikaze',
        narrative: 'Sin miedo, sin límites. Todo o nada, y tú lo ganaste.',
        description: 'Pedir más de la mitad de las cartas y acertar',
        icon: '💥',
        type: ACHIEVEMENT_TYPES.INSTANT,
        hidden: false,
        reward: ACHIEVEMENT_REWARDS.BADGE,
        rewardData: { badge: 'kamikaze' },
        condition: (gameHistory, scores) => {
            for (const round of gameHistory) {
                const halfCards = Math.ceil(round.cards / 2);
                for (let i = 0; i < round.bids.length; i++) {
                    if (round.bids[i] > halfCards && round.bids[i] === round.made[i]) {
                        return true;
                    }
                }
            }
            return false;
        }
    },
    {
        id: 'the_spoon',
        title: 'La Cuchara',
        narrative: 'Todos tenemos nuestros momentos. Este fue... especial.',
        description: 'Quedar último en una partida',
        icon: '🥄',
        type: ACHIEVEMENT_TYPES.INSTANT,
        hidden: false,
        reward: ACHIEVEMENT_REWARDS.NONE,
        condition: (gameHistory, scores) => {
            const minScore = Math.min(...scores);
            const maxScore = Math.max(...scores);
            return scores.filter(s => s === minScore).length === 1 && minScore < maxScore;
        }
    },
    {
        id: 'perfect_round',
        title: 'Sincronía Perfecta',
        narrative: 'Por un momento, todos fuimos uno. Todos acertamos. Todos ganamos.',
        description: 'Todos los jugadores acertaron en la misma ronda',
        icon: '✨',
        type: ACHIEVEMENT_TYPES.INSTANT,
        hidden: false,
        reward: ACHIEVEMENT_REWARDS.BADGE,
        rewardData: { badge: 'perfect' },
        condition: (gameHistory, scores) => {
            for (const round of gameHistory) {
                const allHit = round.bids.every((bid, i) => bid === round.made[i] && bid !== null);
                if (allHit) return true;
            }
            return false;
        }
    },
    {
        id: 'comeback',
        title: 'Remontada Épica',
        narrative: 'De las cenizas al trono. La victoria más dulce es la que parecía imposible.',
        description: 'Ganar después de estar último a mitad de partida',
        icon: '📈',
        type: ACHIEVEMENT_TYPES.INSTANT,
        hidden: false,
        reward: ACHIEVEMENT_REWARDS.TITLE,
        rewardData: { title: 'El Remontador' },
        condition: (gameHistory, scores) => {
            if (gameHistory.length < 4) return false;
            const midPoint = Math.floor(gameHistory.length / 2);
            const midScores = Array(scores.length).fill(0);
            for (let i = 0; i <= midPoint; i++) {
                gameHistory[i].pts.forEach((pts, idx) => {
                    midScores[idx] += pts;
                });
            }
            const finalScores = scores;
            const minMidScore = Math.min(...midScores);
            const maxFinalScore = Math.max(...finalScores);
            const winnerIndex = finalScores.indexOf(maxFinalScore);
            return midScores[winnerIndex] === minMidScore && maxFinalScore > Math.max(...midScores);
        }
    },

    // === LOGROS OCULTOS ===
    {
        id: 'first_blood',
        title: 'Primera Sangre',
        narrative: 'El primero siempre se recuerda.',
        description: 'Jugar tu primera partida',
        icon: '🩸',
        type: ACHIEVEMENT_TYPES.INSTANT,
        hidden: true,
        reward: ACHIEVEMENT_REWARDS.NONE,
        condition: () => {
            try {
                const history = JSON.parse(localStorage.getItem('pochaGameHistory') || '[]');
                return history.length >= 1;
            } catch {
                return false;
            }
        }
    },
    {
        id: 'night_owl',
        title: 'Búho Nocturno',
        narrative: 'Cuando todos duermen, tú sigues jugando.',
        description: 'Jugar una partida después de medianoche',
        icon: '🦉',
        type: ACHIEVEMENT_TYPES.INSTANT,
        hidden: true,
        reward: ACHIEVEMENT_REWARDS.BADGE,
        rewardData: { badge: 'night-owl' },
        condition: () => {
            const hour = new Date().getHours();
            return hour >= 0 && hour < 6;
        }
    },
    {
        id: 'zero_hero',
        title: 'Héroe Cero',
        narrative: 'Pedir cero bazas y acertar. La humildad también tiene su recompensa.',
        description: 'Pedir 0 bazas y acertar en una ronda',
        icon: '0️⃣',
        type: ACHIEVEMENT_TYPES.INSTANT,
        hidden: true,
        reward: ACHIEVEMENT_REWARDS.BADGE,
        rewardData: { badge: 'zero-hero' },
        condition: (gameHistory, scores) => {
            for (const round of gameHistory) {
                for (let i = 0; i < round.bids.length; i++) {
                    if (round.bids[i] === 0 && round.made[i] === 0) {
                        return true;
                    }
                }
            }
            return false;
        }
    },
    {
        id: 'perfectionist',
        title: 'Perfeccionista',
        narrative: 'No es suficiente con ganar. Necesitas hacerlo perfecto.',
        description: 'Acertar todas las rondas de una partida',
        icon: '💎',
        type: ACHIEVEMENT_TYPES.INSTANT,
        hidden: true,
        reward: ACHIEVEMENT_REWARDS.AVATAR_FRAME,
        rewardData: { frame: 'diamond' },
        condition: (gameHistory, scores) => {
            if (gameHistory.length === 0) return false;
            for (let i = 0; i < scores.length; i++) {
                let allCorrect = true;
                for (const round of gameHistory) {
                    if (round.bids[i] !== round.made[i] || round.bids[i] === null) {
                        allCorrect = false;
                        break;
                    }
                }
                if (allCorrect && gameHistory.length >= 5) return true;
            }
            return false;
        }
    }
];

// Funciones de utilidad
export function getUnlockedAchievements() {
    try {
        const stored = localStorage.getItem('pochaAchievements');
        return stored ? JSON.parse(stored) : [];
    } catch {
        return [];
    }
}

export function unlockAchievement(achievementId) {
    const unlocked = getUnlockedAchievements();
    if (!unlocked.includes(achievementId)) {
        unlocked.push(achievementId);
        localStorage.setItem('pochaAchievements', JSON.stringify(unlocked));

        // Disparar evento para actualizar UI
        document.dispatchEvent(new CustomEvent('pocha:achievement-unlocked', {
            detail: { achievementId }
        }));
    }
}

export function getAchievementProgress(achievement, gameHistory = null, scores = null) {
    if (!achievement.progress) return null;

    // Usar el historial de la partida actual o el global
    const history = gameHistory || state.gameHistory || [];
    const gameScores = scores || state.scores || [];

    // Para logros que necesitan historial global (como rookie_to_legend)
    let current;
    if (achievement.id === 'rookie_to_legend') {
        try {
            const allHistory = JSON.parse(localStorage.getItem('pochaGameHistory') || '[]');
            current = allHistory.filter(g => g.isFinished === true).length;
        } catch {
            current = 0;
        }
    } else {
        current = achievement.progress.current(history, gameScores);
    }

    const target = achievement.progress.target;
    const percentage = Math.min((current / target) * 100, 100);

    return {
        current,
        target,
        percentage,
        completed: current >= target
    };
}

export function getActiveRewards() {
    const unlocked = getUnlockedAchievements();
    const rewards = {
        avatarFrame: null,
        badges: [],
        title: null
    };

    ACHIEVEMENTS.forEach(achievement => {
        if (unlocked.includes(achievement.id) && achievement.reward !== ACHIEVEMENT_REWARDS.NONE) {
            switch (achievement.reward) {
                case ACHIEVEMENT_REWARDS.AVATAR_FRAME:
                    // Priorizar marcos más raros
                    if (!rewards.avatarFrame || achievement.id === 'perfectionist' || achievement.id === 'rookie_to_legend') {
                        rewards.avatarFrame = achievement.rewardData.frame;
                    }
                    break;
                case ACHIEVEMENT_REWARDS.BADGE:
                    rewards.badges.push(achievement.rewardData.badge);
                    break;
                case ACHIEVEMENT_REWARDS.TITLE:
                    // Priorizar títulos más épicos
                    if (!rewards.title || achievement.id === 'comeback') {
                        rewards.title = achievement.rewardData.title;
                    }
                    break;
            }
        }
    });

    return rewards;
}

/**
 * Verifica y desbloquea logros. Retorna array de logros nuevos.
 * La UI debe manejar las notificaciones.
 * @returns {Array} Array de logros recién desbloqueados
 */
export function checkAchievements() {
    const unlocked = getUnlockedAchievements();
    const newAchievements = [];

    ACHIEVEMENTS.forEach(achievement => {
        if (!unlocked.includes(achievement.id)) {
            if (achievement.condition(state.gameHistory || [], state.scores || [])) {
                unlockAchievement(achievement.id);
                newAchievements.push(achievement);
            }
        }
    });

    return newAchievements;
}

// Los 5 logros importantes que cambian cómo se ve el usuario
export const IMPORTANT_ACHIEVEMENTS = [
    'rookie_to_legend',    // Constancia: 100 partidas
    'the_seer',            // Habilidad: 10 rondas seguidas
    'sniper',              // Habilidad: 5 rondas seguidas
    'the_accountant',      // Experiencia: 50 rondas sin fallar
    'the_wall'             // Experiencia: 200 puntos en una partida
];

/**
 * Obtiene los 5 logros importantes con su progreso
 * @param {Array} gameHistory - Historial de la partida actual (opcional, para logros de partida específica)
 * @param {Array} scores - Puntuaciones de la partida actual (opcional)
 */
export function getImportantAchievements(gameHistory = null, scores = null) {
    return ACHIEVEMENTS.filter(a => IMPORTANT_ACHIEVEMENTS.includes(a.id))
        .map(achievement => {
            // Para logros que necesitan historial global (rookie_to_legend), pasar null para usar el global
            let progress;
            if (achievement.id === 'rookie_to_legend') {
                progress = getAchievementProgress(achievement, null, null);
            } else {
                progress = getAchievementProgress(achievement, gameHistory, scores);
            }
            const unlocked = getUnlockedAchievements().includes(achievement.id);
            return {
                ...achievement,
                progress,
                unlocked
            };
        });
}

/**
 * Obtiene el logro más importante desbloqueado para mostrar como título
 */
export function getPrimaryAchievementTitle() {
    const unlocked = getUnlockedAchievements();
    const importantUnlocked = ACHIEVEMENTS
        .filter(a => IMPORTANT_ACHIEVEMENTS.includes(a.id) && unlocked.includes(a.id))
        .sort((a, b) => {
            // Priorizar títulos sobre otros
            if (a.reward === ACHIEVEMENT_REWARDS.TITLE && b.reward !== ACHIEVEMENT_REWARDS.TITLE) return -1;
            if (a.reward !== ACHIEVEMENT_REWARDS.TITLE && b.reward === ACHIEVEMENT_REWARDS.TITLE) return 1;
            // Priorizar por importancia (rookie_to_legend es el más importante)
            const order = ['rookie_to_legend', 'the_accountant', 'the_seer', 'the_wall', 'sniper'];
            const aIndex = order.indexOf(a.id);
            const bIndex = order.indexOf(b.id);
            if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
            return 0;
        });

    if (importantUnlocked.length > 0) {
        const primary = importantUnlocked[0];
        if (primary.reward === ACHIEVEMENT_REWARDS.TITLE) {
            return primary.rewardData.title;
        }
        return primary.title;
    }
    return null;
}

/**
 * Obtiene insignias activas de los logros importantes
 */
export function getActiveBadges() {
    const unlocked = getUnlockedAchievements();
    return ACHIEVEMENTS
        .filter(a => IMPORTANT_ACHIEVEMENTS.includes(a.id) &&
            unlocked.includes(a.id) &&
            a.reward === ACHIEVEMENT_REWARDS.BADGE)
        .map(a => ({
            id: a.id,
            icon: a.icon,
            title: a.title
        }));
}

// Obtener logros activos para mostrar en el perfil
export function getActiveAchievementsForProfile() {
    const unlocked = getUnlockedAchievements();
    return ACHIEVEMENTS.filter(a => unlocked.includes(a.id))
        .sort((a, b) => {
            // Priorizar logros con recompensas visuales
            if (a.reward !== ACHIEVEMENT_REWARDS.NONE && b.reward === ACHIEVEMENT_REWARDS.NONE) return -1;
            if (a.reward === ACHIEVEMENT_REWARDS.NONE && b.reward !== ACHIEVEMENT_REWARDS.NONE) return 1;
            return 0;
        })
        .slice(0, 6); // Mostrar los 6 más relevantes
}