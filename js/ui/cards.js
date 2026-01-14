/* UI-CARDS.JS
   Generador de cartas estilo "Ultimate Team" (FIFA) para el resumen final.
   MEJORA: Cálculo de stats robusto (evita NaN si scores negativos).
*/

import { t } from '../infrastructure/i18n.js';
import { avatarColors, state } from '../state/game-state.js';
import { calculatePlayerRating } from '../domain/game-logic.js';

export function renderUltimateTeamCards(playerStats, gameHistory = []) {
    const container = document.getElementById('player-profiles-grid');
    if (!container) {
        console.warn('Contenedor player-profiles-grid no encontrado');
        return;
    }

    // Validación de entrada
    if (!playerStats || !Array.isArray(playerStats) || playerStats.length === 0) {
        container.innerHTML = '';
        const msg = document.createElement('div');
        msg.style.textAlign = 'center';
        msg.style.padding = '2rem';
        msg.style.color = 'var(--text)';
        msg.textContent = 'No hay jugadores para mostrar';
        container.appendChild(msg);
        return;
    }

    container.innerHTML = ''; // Limpiar contenedor
    const frag = document.createDocumentFragment();

    // Obtener jugadores y ordenarlos por score (con validación)
    const players = playerStats
        .filter(ps => ps && ps.player && ps.player.name)
        .map(ps => ps.player);

    if (players.length === 0) {
        const msg = document.createElement('div');
        msg.style.textAlign = 'center';
        msg.style.padding = '2rem';
        msg.style.color = 'var(--text)';
        msg.textContent = 'No hay jugadores válidos para mostrar';
        container.appendChild(msg);
        return;
    }

    const sortedPlayers = [...players].sort((a, b) => (b.score || 0) - (a.score || 0));

    // Header container (Podium)
    const podiumDiv = document.createElement('div');
    podiumDiv.className = 'podium-container';
    podiumDiv.style.paddingTop = '60px';
    podiumDiv.style.textAlign = 'center';

    const title = document.createElement('h2');
    title.className = 'animate-fade-in';
    title.style.marginBottom = '30px';
    title.textContent = '🏆 CLASIFICACIÓN FINAL 🏆';
    podiumDiv.appendChild(title);

    const gridDiv = document.createElement('div');
    gridDiv.className = 'fut-grid';
    gridDiv.style.display = 'flex';
    gridDiv.style.flexWrap = 'wrap';
    gridDiv.style.justifyContent = 'center';
    gridDiv.style.gap = '20px';

    sortedPlayers.forEach((p, index) => {
        if (!p || !p.name) return;

        const originalIndex = playerStats.findIndex(ps => ps && ps.player && ps.player.name === p.name);
        const playerColorIndex = originalIndex >= 0 ? originalIndex : index;

        if (!avatarColors || avatarColors.length === 0) return;

        const rank = index;
        const isWinner = rank === 0;
        const playerScore = p.score || 0;

        const nameCode = p.name.length > 0 ? p.name.charCodeAt(0) : 65;
        const seed = (nameCode + playerScore) % 100;
        const pac = Math.min(99, Math.max(1, 70 + (seed % 20)));
        const sho = Math.min(99, Math.max(1, playerScore > 0 ? 60 + Math.min(playerScore, 39) : 60));
        const pas = Math.min(99, Math.max(1, 80 + (rank === 0 ? 10 : 0)));
        const dri = Math.min(99, Math.max(1, 75 + ((seed * 3) % 15)));
        const def = Math.min(99, Math.max(1, 50 + ((seed * 5) % 40)));
        const phy = Math.min(99, Math.max(1, 60 + ((seed * 7) % 30)));

        const card = document.createElement('div');
        card.className = isWinner ? 'fut-card winner-card' : 'fut-card';
        card.style.position = 'relative';
        card.style.width = '100%';
        card.style.maxWidth = '300px';
        card.style.background = 'linear-gradient(135deg, #a17419 0%, #f7d272 50%, #a17419 100%)';
        card.style.borderRadius = '15px';
        card.style.padding = '15px';
        card.style.marginBottom = '20px';
        card.style.color = '#000';
        card.style.boxShadow = '0 10px 30px rgba(0,0,0,0.5)';

        // Top Section
        const top = document.createElement('div');
        top.className = 'fut-top';
        top.style.cssText = 'display: flex; justify-content: space-between; font-weight: bold; font-size: 1.2rem; margin-bottom: 10px;';

        const ratingDiv = document.createElement('div');
        ratingDiv.className = 'fut-rating';
        ratingDiv.textContent = 99 - (index * 2);

        const posDiv = document.createElement('div');
        posDiv.className = 'fut-position';
        posDiv.textContent = 'MC';

        const clubDiv = document.createElement('div');
        clubDiv.className = 'fut-club';
        clubDiv.style.fontSize = '1.5rem';
        clubDiv.textContent = rank === 0 ? '🥇' : rank === 1 ? '🥈' : rank === 2 ? '🥉' : '';

        top.append(ratingDiv, posDiv, clubDiv);

        // Image Section
        const imgContainer = document.createElement('div');
        imgContainer.className = 'fut-image';
        imgContainer.style.cssText = 'text-align: center; margin: 10px 0;';

        const avatarColor = avatarColors[playerColorIndex % avatarColors.length];
        const avatarDiv = document.createElement('div');
        avatarDiv.style.cssText = `width: 120px; height: 120px; border-radius: 50%; background: linear-gradient(135deg, ${avatarColor}80, ${avatarColor}40); display: flex; align-items: center; justify-content: center; margin: 0 auto; font-size: 3em; font-weight: 900; color: ${avatarColor}; text-shadow: 0 2px 4px rgba(0,0,0,0.3);`;
        avatarDiv.textContent = (p.name && p.name.length > 0) ? p.name.charAt(0).toUpperCase() : '?';
        imgContainer.appendChild(avatarDiv);

        // Name
        const nameDiv = document.createElement('div');
        nameDiv.className = 'fut-name';
        nameDiv.style.cssText = "text-align: center; font-family: 'DIN Condensed', sans-serif; text-transform: uppercase; font-size: 1.5rem; letter-spacing: 1px; margin-bottom: 10px; border-bottom: 1px solid rgba(0,0,0,0.2); padding-bottom: 5px;";
        nameDiv.textContent = p.name || 'Jugador';

        // Stats
        const statsDiv = document.createElement('div');
        statsDiv.className = 'fut-stats';
        statsDiv.style.cssText = 'display: flex; justify-content: center; gap: 15px; font-size: 0.9rem; font-weight: bold;';

        const col1 = document.createElement('div');
        col1.className = 'stat-col';
        col1.style.cssText = 'display: flex; flex-direction: column; gap: 2px;';
        col1.innerHTML = `<div><span style="font-weight: 900;">${pac}</span> PAC</div><div><span style="font-weight: 900;">${sho}</span> TIR</div><div><span style="font-weight: 900;">${pas}</span> PAS</div>`;

        const vLine = document.createElement('div');
        vLine.className = 'stat-vertical-line';
        vLine.style.cssText = 'width: 1px; background: rgba(0,0,0,0.2);';

        const col2 = document.createElement('div');
        col2.className = 'stat-col';
        col2.style.cssText = 'display: flex; flex-direction: column; gap: 2px;';
        col2.innerHTML = `<div><span style="font-weight: 900;">${dri}</span> REG</div><div><span style="font-weight: 900;">${def}</span> DEF</div><div><span style="font-weight: 900;">${phy}</span> FIS</div>`;

        statsDiv.append(col1, vLine, col2);

        card.append(top, imgContainer, nameDiv, statsDiv);
        gridDiv.appendChild(card);
    });

    podiumDiv.appendChild(gridDiv);

    // Button Container
    const btnDiv = document.createElement('div');
    btnDiv.style.cssText = 'margin-top: 40px; text-align: center;';

    const newGameBtn = document.createElement('button');
    newGameBtn.id = 'new-game-from-results';
    newGameBtn.style.cssText = 'background: white; color: black; padding: 15px 40px; border-radius: 50px; font-weight: bold; border: none; box-shadow: 0 5px 15px rgba(255,255,255,0.2); cursor: pointer;';
    newGameBtn.textContent = 'JUGAR OTRA VEZ';

    // Add event listener directly to element
    newGameBtn.addEventListener('click', () => {
        import('./core.js').then(({ showScreen }) => {
            showScreen('menu');
        }).catch(() => window.location.reload());
    });

    btnDiv.appendChild(newGameBtn);
    podiumDiv.appendChild(btnDiv);

    frag.appendChild(podiumDiv);
    container.appendChild(frag);

    // Hide Navbar logic
    const navbar = document.querySelector('.navbar');
    const headerSection = document.querySelector('.header-section');
    const mobileNav = document.querySelector('.mobile-bottom-nav');
    if (navbar) navbar.style.display = 'none';
    if (headerSection) headerSection.style.display = 'none';
    if (mobileNav) mobileNav.style.display = 'none';
}

/**
 * Ajusta el tamaño de las cartas automáticamente según el número de jugadores
 * para que quepan todas en la pantalla sin scroll
 */
function adjustCardsSize(numPlayers) {
    const container = document.getElementById('player-profiles-grid');
    if (!container) return;

    const cards = container.querySelectorAll('.fut-card, .profile-card');
    if (cards.length === 0) return;

    // Calcular el espacio disponible
    const finalResults = document.getElementById('final-results');
    if (!finalResults) return;

    const header = finalResults.querySelector('.final-results-header');
    const actionBar = finalResults.querySelector('.action-bar');

    // Altura del viewport
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;

    // Calcular altura disponible para las cartas
    const headerHeight = header && !header.classList.contains('header-hidden') ? header.offsetHeight : 0;
    const actionBarHeight = actionBar ? actionBar.offsetHeight : 0;
    const mainContentPadding = 32; // padding top + bottom (1rem * 2)
    const sectionGap = 16; // gap entre secciones
    const cardsContainerPadding = 16; // padding del contenedor de cartas

    const availableHeight = viewportHeight - headerHeight - actionBarHeight - mainContentPadding - sectionGap - cardsContainerPadding;

    // Ancho disponible - calcular correctamente el padding del contenedor
    const cardsContainer = container.parentElement; // .final-results-cards-container
    const containerRect = cardsContainer ? cardsContainer.getBoundingClientRect() : null;

    // Obtener el ancho real del contenedor de cartas
    const containerWidth = containerRect ? containerRect.width : (container.offsetWidth || viewportWidth);
    const containerWidthForHeight = containerWidth; // Alias para claridad

    // Gap entre cartas - ajustado según número de jugadores para mejor distribución
    let cardGap;
    if (numPlayers === 2) {
        cardGap = 24; // Más espacio para 2 jugadores
    } else if (numPlayers === 3) {
        cardGap = 20; // Espacio medio para 3 jugadores
    } else {
        cardGap = 18; // Espacio normal para 4 o más jugadores
    }
    const totalGaps = cardGap * (numPlayers - 1);

    // Padding del contenedor padre (final-results-cards-container) - usar valores reales
    const containerStyle = cardsContainer ? window.getComputedStyle(cardsContainer) : null;
    const containerPaddingLeft = containerStyle ? parseFloat(containerStyle.paddingLeft) || 16 : 16;
    const containerPaddingRight = containerStyle ? parseFloat(containerStyle.paddingRight) || 16 : 16;
    const containerPaddingTotal = containerPaddingLeft + containerPaddingRight;

    // Ancho disponible = ancho del contenedor - gaps - padding del contenedor
    // Usar un margen de seguridad del 2% para evitar cortes
    const safetyMargin = containerWidth * 0.02;
    const availableWidth = containerWidth - totalGaps - containerPaddingTotal - safetyMargin;

    // Calcular tamaño máximo de carta basado en ancho disponible
    const maxWidthByWidth = availableWidth / numPlayers;

    // Usar el más restrictivo (ancho o alto)
    const aspectRatio = 2.2 / 3.5; // ratio de las cartas (ancho/alto)

    // Calcular altura basada en el ancho disponible
    const heightByWidth = maxWidthByWidth / aspectRatio;

    // Calcular ancho basado en la altura disponible
    const widthByHeight = availableHeight * aspectRatio;

    let cardWidth, cardHeight;

    // Tamaños mínimos para asegurar que se vea todo el contenido
    // Ajustar según número de jugadores para mejor organización
    let minWidthForContent, minHeightForContent;
    if (numPlayers === 4) {
        // Para 4 jugadores: tamaño mínimo ajustado para que las estadísticas encajen bien
        minWidthForContent = 230;
        minHeightForContent = 370;
    } else if (numPlayers === 3) {
        minWidthForContent = 230;
        minHeightForContent = 365;
    } else {
        // Para 2 jugadores: tamaño mínimo ajustado pero manteniendo espacio para estadísticas
        minWidthForContent = 210;
        minHeightForContent = 340;
    }

    // Determinar qué dimensión limita
    if (heightByWidth <= availableHeight) {
        // Limitado por ancho: usar el ancho calculado
        cardWidth = maxWidthByWidth;
        cardHeight = heightByWidth;
    } else {
        // Limitado por alto: usar la altura disponible
        cardHeight = availableHeight;
        cardWidth = widthByHeight;

        // Verificar que el ancho total no exceda el disponible
        const totalWidthNeeded = (cardWidth * numPlayers) + totalGaps;
        if (totalWidthNeeded > availableWidth) {
            // Recalcular basándose en el ancho disponible
            cardWidth = (availableWidth - totalGaps) / numPlayers;
            cardHeight = cardWidth / aspectRatio;
        }
    }

    // Asegurar que el tamaño calculado sea suficiente para mostrar todo el contenido
    // Esto tiene prioridad sobre otros cálculos
    if (cardWidth < minWidthForContent) {
        cardWidth = minWidthForContent;
        cardHeight = cardWidth / aspectRatio;
    }
    if (cardHeight < minHeightForContent) {
        cardHeight = minHeightForContent;
        cardWidth = cardHeight * aspectRatio;
    }

    // Si el tamaño calculado es muy pequeño, usar el mínimo para contenido
    if (cardWidth < minWidthForContent) {
        cardWidth = minWidthForContent;
        cardHeight = cardWidth / aspectRatio;
    }
    if (cardHeight < minHeightForContent) {
        cardHeight = minHeightForContent;
        cardWidth = cardHeight * aspectRatio;
    }

    // Añadir tamaño máximo solo para evitar cartas excesivamente grandes
    // Pero permitir tamaños razonables para que se vea todo el contenido
    let maxWidth, maxHeight;
    if (numPlayers === 2) {
        // Para 2 jugadores: tamaño más compacto para reducir huecos vacíos
        maxWidth = Math.min(viewportWidth * 0.32, 280); // 32% del ancho o 280px máximo (reducido)
        maxHeight = maxWidth / aspectRatio;
    } else if (numPlayers === 3) {
        // Para 3 jugadores: tamaño medio-generoso
        maxWidth = Math.min(viewportWidth * 0.30, 280);
        maxHeight = maxWidth / aspectRatio;
    } else if (numPlayers === 4) {
        // Para 4 jugadores: tamaño ligeramente reducido para que las estadísticas encajen mejor
        maxWidth = Math.min(viewportWidth * 0.22, 230); // 22% del ancho o 230px máximo
        maxHeight = maxWidth / aspectRatio;
    } else {
        // Para 5 o más jugadores: tamaño más compacto pero aún legible
        maxWidth = Math.min(viewportWidth * 0.20, 200);
        maxHeight = maxWidth / aspectRatio;
    }

    // Aplicar límites máximos solo si el tamaño calculado es excesivo
    // Pero asegurar que nunca sea menor que el mínimo para contenido
    if (cardWidth > maxWidth && cardWidth > minWidthForContent) {
        cardWidth = maxWidth;
        cardHeight = cardWidth / aspectRatio;
    }
    if (cardHeight > maxHeight && cardHeight > minHeightForContent) {
        cardHeight = maxHeight;
        cardWidth = cardHeight * aspectRatio;
    }

    // Verificar una vez más que el tamaño final sea suficiente
    // y que todas las cartas quepan en el ancho disponible
    if (cardWidth < minWidthForContent) {
        cardWidth = minWidthForContent;
        cardHeight = cardWidth / aspectRatio;
    }
    if (cardHeight < minHeightForContent) {
        cardHeight = minHeightForContent;
        cardWidth = cardHeight * aspectRatio;
    }

    // Verificar que todas las cartas quepan en el ancho disponible
    const finalTotalWidth = (cardWidth * numPlayers) + totalGaps;
    if (finalTotalWidth > availableWidth && numPlayers > 1) {
        // Si no caben, ajustar ligeramente pero mantener el mínimo de contenido
        const maxPossibleWidth = Math.max(minWidthForContent, (availableWidth - totalGaps) / numPlayers);
        if (maxPossibleWidth >= minWidthForContent) {
            cardWidth = maxPossibleWidth;
            cardHeight = cardWidth / aspectRatio;
            // Asegurar que la altura no sea menor que el mínimo
            if (cardHeight < minHeightForContent) {
                cardHeight = minHeightForContent;
                cardWidth = cardHeight * aspectRatio;
            }
        }
    }

    // Aplicar tamaño a todas las cartas y ajustar padding según número de jugadores
    // En pantallas grandes (1024px+), el grid CSS maneja el layout
    // Solo ajustar estilos internos, no dimensiones que rompan el grid
    if (window.innerWidth >= 1024) {
        // En desktop, dejar que el grid controle el tamaño
        cards.forEach(card => {
            // Solo ajustar padding interno, no dimensiones
            if (numPlayers === 2) {
                card.style.padding = '0.85rem 0.95rem';
            } else if (numPlayers === 3) {
                card.style.padding = '0.9rem 1rem';
            } else {
                card.style.padding = '1rem 1.1rem';
            }

            const avatar = card.querySelector('.fut-avatar-circle');
            if (avatar) {
                if (numPlayers === 2) {
                    avatar.style.marginTop = '2.5rem';
                } else {
                    avatar.style.marginTop = '3.5rem';
                }
            }
        });
    } else {
        // En móvil/tablet, ajustar dimensiones para mejor visualización
        cards.forEach(card => {
            card.style.width = `${cardWidth}px`;
            card.style.height = `${cardHeight}px`;
            card.style.maxWidth = `${cardWidth}px`;
            card.style.maxHeight = `${cardHeight}px`;
            card.style.minWidth = `${cardWidth}px`;
            card.style.minHeight = `${cardHeight}px`;
            card.style.flexShrink = '0';

            if (numPlayers === 2) {
                card.style.padding = '0.85rem 0.95rem';
            } else if (numPlayers === 3) {
                card.style.padding = '0.9rem 1rem';
            } else {
                card.style.padding = '1rem 1.1rem';
            }

            const avatar = card.querySelector('.fut-avatar-circle');
            if (avatar) {
                if (numPlayers === 2) {
                    avatar.style.marginTop = '2.5rem';
                } else {
                    avatar.style.marginTop = '3.5rem';
                }
            }
        });
    }

    // En pantallas grandes (1024px+), el CSS Grid maneja el layout automáticamente
    // Solo ajustar gap, no dimensiones de cartas
    if (window.innerWidth >= 1024) {
        // El grid CSS ya controla el layout, solo ajustar gap
        container.style.gap = '2rem';
        // No forzar dimensiones fijas que rompan el grid
        return; // Salir temprano, el grid CSS maneja todo
    }

    // En pantallas medianas y pequeñas, ajustar gap dinámicamente
    container.style.gap = `${cardGap}px`;

    // Calcular espacio disponible para ajustar tamaño si es necesario (solo en móvil/tablet)
    const containerParent = container.parentElement;
    let cardsAvailableWidth = window.innerWidth;

    if (containerParent) {
        const parentRect = containerParent.getBoundingClientRect();
        const parentStyle = window.getComputedStyle(containerParent);
        const parentPadding = parseFloat(parentStyle.paddingLeft) + parseFloat(parentStyle.paddingRight);
        cardsAvailableWidth = parentRect.width - parentPadding;
    } else {
        cardsAvailableWidth = window.innerWidth - 100;
    }

    const totalCardsWidth = (cardWidth * numPlayers) + totalGaps;

    // Solo ajustar tamaño en pantallas pequeñas si no caben
    if (totalCardsWidth > cardsAvailableWidth && window.innerWidth < 1024) {
        const margin = 0.95;
        const scaleFactor = ((cardsAvailableWidth * margin) - totalGaps) / (cardWidth * numPlayers);

        if (scaleFactor > 0.7) {
            const adjustedCardWidth = Math.max(Math.floor(cardWidth * scaleFactor), 120);
            const adjustedCardHeight = Math.floor(cardHeight * scaleFactor);
            const adjustedGap = Math.floor(cardGap * scaleFactor);

            cards.forEach(card => {
                card.style.width = `${adjustedCardWidth}px`;
                card.style.height = `${adjustedCardHeight}px`;
                card.style.maxWidth = `${adjustedCardWidth}px`;
                card.style.maxHeight = `${adjustedCardHeight}px`;
                card.style.minWidth = `${adjustedCardWidth}px`;
                card.style.minHeight = `${adjustedCardHeight}px`;
            });

            container.style.gap = `${adjustedGap}px`;
        }
    }

    // Asegurar que el contenedor use 100% del ancho
    container.style.width = '100%';
    container.style.minWidth = '100%';
    container.style.maxWidth = '100%';

    // Ajustar el padding del contenedor padre para mejor distribución
    if (cardsContainer) {
        // Asegurar padding adecuado según número de jugadores
        if (numPlayers === 2) {
            cardsContainer.style.padding = '1.2rem 1.5rem'; // Padding más compacto para 2 jugadores
        } else if (numPlayers === 3) {
            cardsContainer.style.padding = '1.5rem 1.5rem';
        } else {
            cardsContainer.style.padding = '1rem 1rem'; // Padding más compacto para 4 jugadores
        }
    }
    container.style.maxWidth = '100%';

    // Guardar número de jugadores como variable CSS para uso futuro
    container.style.setProperty('--num-players', numPlayers);
}

function getTierLabel(tier) {
    if (tier === 'gold') return 'ICON';
    if (tier === 'silver') return 'HERO';
    return 'RARE';
}

/**
 * Calcula si hubo remontadas (comebacks) para cada jugador
 * @param {Array} playerStats - Estadísticas de los jugadores
 * @param {Array} gameHistory - Historial de la partida
 * @returns {Object} Objeto con nombres de jugadores como keys y boolean como valor
 */
function calculateComebacks(playerStats, gameHistory) {
    const comebacks = {};

    if (!gameHistory || gameHistory.length < 4) {
        playerStats.forEach(stat => {
            comebacks[stat.player.name] = false;
        });
        return comebacks;
    }

    const midPoint = Math.floor(gameHistory.length / 2);

    // Calcular puntuaciones a mitad de partida
    const midScores = Array(playerStats.length).fill(0);
    for (let i = 0; i <= midPoint && i < gameHistory.length; i++) {
        const round = gameHistory[i];
        if (round.pts) {
            round.pts.forEach((pts, idx) => {
                if (idx < midScores.length) {
                    midScores[idx] += pts;
                }
            });
        }
    }

    // Obtener puntuaciones finales
    const finalScores = playerStats.map(stat => stat.player.score);
    const maxFinalScore = Math.max(...finalScores);
    const sortedFinalScores = [...finalScores].sort((a, b) => b - a);

    // Verificar remontadas
    playerStats.forEach((stat, idx) => {
        const playerName = stat.player.name;
        const finalScore = stat.player.score;
        const midScore = midScores[idx];

        // Estaba último a mitad de partida
        const wasLastAtMid = midScore === Math.min(...midScores);
        // Y ahora ganó o está en el top 2
        const isWinner = finalScore === maxFinalScore;
        const isTop2 = finalScore >= sortedFinalScores[1];

        comebacks[playerName] = wasLastAtMid && (isWinner || isTop2) && finalScore > Math.max(...midScores);
    });

    return comebacks;
}

/**
 * Genera los badges de rendimiento basados en estadísticas
 * @param {Object} stat - Estadísticas del jugador
 * @param {boolean} hasComeback - Si tuvo una remontada
 * @returns {string} HTML de los badges
 */
function generatePerformanceBadges(stat, hasComeback) {
    let badges = '';

    // 🔥 Fuego: Racha >= 5
    if (stat.maxStreak >= 5) {
        badges += '<span class="fut-performance-badge fire" title="Racha de fuego">🔥</span>';
    }

    // 🍀 Trébol: Suerte alta (LUK > 50)
    const luckRatio = stat.player.score > 0 ? (stat.dealerPoints / stat.player.score) : 0;
    if (luckRatio > 0.3) {
        badges += '<span class="fut-performance-badge clover" title="Suerte del dealer">🍀</span>';
    }

    // 🦅 Fénix: Remontada épica
    if (hasComeback) {
        badges += '<span class="fut-performance-badge phoenix" title="Remontada épica">🦅</span>';
    }

    return badges;
}

/**
 * Muestra una vista expandida de la carta con estadísticas detalladas
 */
/**
 * Determina el color de una estadística según su valor (0-99)
 * Basado en la guía definitiva de umbrales del juego
 * @param {string} statName - Nombre de la estadística
 * @param {number|string} value - Valor de la estadística
 * @param {Object} context - Contexto con información adicional (maxScore, totalRounds, etc.)
 * @returns {string} Color: 'good' (verde), 'medium' (amarillo), 'bad' (rojo), 'neutral'
 */
function getStatColor(statName, value, context = {}) {
    // Extraer valor numérico del string si es necesario
    let numValue = typeof value === 'string' ? parseFloat(value.replace('%', '').replace('pts', '').replace('R', '').split(':')[0]) : value;
    if (isNaN(numValue)) numValue = 0;

    // 1. PRE (Precisión / % Aciertos) - La estadística reina
    if (statName === 'Precisión') {
        // Verde >80%, Amarillo 50-79%, Rojo <50%
        if (numValue > 80) return 'good';
        if (numValue >= 50) return 'medium';
        return 'bad';
    }

    // 2. PTS (Puntos Totales - Normalizado 0-99)
    if (statName === 'Puntuación Total') {
        // Normalizar a 0-99 basado en maxScore
        const maxScore = context.maxScore || 100;
        const normalizedPTS = maxScore > 0 ? Math.min(99, Math.round((numValue / maxScore) * 99)) : 0;
        // Verde >85, Amarillo 60-84, Rojo <60
        if (normalizedPTS > 85) return 'good';
        if (normalizedPTS >= 60) return 'medium';
        return 'bad';
    }

    // 3. RCH (Racha Máxima) - Multiplicar x10 para normalizar
    if (statName === 'Mejor Racha' || statName === 'Racha Actual') {
        // Normalizar: racha x10 (ej: 5 seguidas = 50)
        const normalizedRCH = numValue * 10;
        // Verde >70 (7+ seguidas), Amarillo 40-69 (4-6), Rojo <40 (<4)
        if (normalizedRCH > 70) return 'good';
        if (normalizedRCH >= 40) return 'medium';
        return 'bad';
    }

    // 4. REG (Regularidad / Puntos por Ronda)
    if (statName === 'Puntos/Ronda') {
        // Normalizar: promedio de 20 puntos/ronda = 99, promedio de 0 = 0
        const normalizedREG = Math.min(99, Math.round((numValue / 20) * 99));
        // Verde >80, Amarillo 50-79, Rojo <50
        if (normalizedREG > 80) return 'good';
        if (normalizedREG >= 50) return 'medium';
        return 'bad';
    }

    // 5. LID (Rondas Líder) - Multiplicar x12 para normalizar
    if (statName === 'Rondas Líder') {
        // Normalizar: rondas líder x12 (ej: 2 rondas = 24)
        const normalizedLID = numValue * 12;
        // Verde >75 (6+ rondas), Amarillo 30-74 (2-5), Rojo <30 (<2)
        if (normalizedLID > 75) return 'good';
        if (normalizedLID >= 30) return 'medium';
        return 'bad';
    }

    // 6. LUK (Suerte / Puntos como Dealer)
    if (statName === 'Puntos como Dealer') {
        // Normalizar puntos como dealer a 0-99
        // Los puntos pueden ser negativos, así que necesitamos un rango estimado
        const totalRounds = context.totalRounds || 1;

        // Estimar rango: de -15 a +20 puntos por ronda como dealer
        const minPossible = -totalRounds * 15; // Peor caso: -15 por ronda
        const maxPossible = totalRounds * 20;  // Mejor caso: +20 por ronda
        const range = maxPossible - minPossible;

        // Normalizar a 0-99
        let normalizedLUK = 50; // Valor neutro por defecto
        if (range > 0) {
            normalizedLUK = Math.max(0, Math.min(99, Math.round(((numValue - minPossible) / range) * 99)));
        }

        // Verde >70, Amarillo 40-69, Rojo <40
        if (normalizedLUK > 70) return 'good';
        if (normalizedLUK >= 40) return 'medium';
        return 'bad';
    }

    // Estadísticas secundarias con lógica específica
    if (statName === 'Aciertos') {
        // Basado en porcentaje de aciertos (similar a PRE)
        const totalRounds = context.totalRounds || 1;
        const percentage = (numValue / totalRounds) * 100;
        if (percentage > 80) return 'good';
        if (percentage >= 50) return 'medium';
        return 'bad';
    }

    if (statName === 'Fallos') {
        // Menos fallos es mejor
        const totalRounds = context.totalRounds || 1;
        const percentage = (numValue / totalRounds) * 100;
        if (percentage < 20) return 'good'; // <20% de fallos
        if (percentage < 50) return 'medium'; // 20-50% de fallos
        return 'bad'; // >50% de fallos
    }

    if (statName === 'Rondas Ganadas') {
        // Comparar con total de rondas
        const totalRounds = context.totalRounds || 1;
        const percentage = (numValue / totalRounds) * 100;
        if (percentage > 50) return 'good';
        if (percentage >= 25) return 'medium';
        return 'bad';
    }

    if (statName === 'Rondas Último') {
        // Menos rondas último es mejor
        const totalRounds = context.totalRounds || 1;
        const percentage = (numValue / totalRounds) * 100;
        if (percentage < 25) return 'good';
        if (percentage < 50) return 'medium';
        return 'bad';
    }

    if (statName === 'Mejor Ronda') {
        // Extraer puntos de la cadena "R1: 60pts"
        let points = numValue;
        if (typeof value === 'string') {
            const match = value.match(/(\d+)pts/);
            if (match) points = parseFloat(match[1]);
        }
        // Verde >20pts, Amarillo 10-20pts, Rojo <10pts
        if (points > 20) return 'good';
        if (points >= 10) return 'medium';
        return 'bad';
    }

    if (statName === 'Peor Ronda') {
        // Extraer puntos de la cadena "R2: -5pts"
        let points = numValue;
        if (typeof value === 'string') {
            const match = value.match(/(-?\d+)pts/);
            if (match) points = parseFloat(match[1]);
        }
        // Verde >-5pts, Amarillo -5 a -15pts, Rojo <-15pts
        if (points > -5) return 'good';
        if (points >= -15) return 'medium';
        return 'bad';
    }

    if (statName === 'Bazas Hechas') {
        // Comparar con bazas pedidas
        const totalBids = context.totalBids || 0;
        if (totalBids === 0) return 'neutral';
        const percentage = (numValue / totalBids) * 100;
        if (percentage > 90) return 'good';
        if (percentage >= 70) return 'medium';
        return 'bad';
    }

    if (statName === 'Promedio Hecho') {
        // Comparar con promedio pedido
        const avgBid = context.avgBid || 0;
        if (avgBid === 0) return 'neutral';
        const percentage = (numValue / avgBid) * 100;
        if (percentage > 90) return 'good';
        if (percentage >= 70) return 'medium';
        return 'bad';
    }

    if (statName === 'Sobrepujas' || statName === 'Subpujas') {
        // Menos es mejor
        const totalRounds = context.totalRounds || 1;
        const percentage = (numValue / totalRounds) * 100;
        if (percentage < 20) return 'good';
        if (percentage < 40) return 'medium';
        return 'bad';
    }

    // Estadísticas neutras (no se colorean)
    if (['Rondas Jugadas', 'Bazas Pedidas', 'Promedio Pedido'].includes(statName)) {
        return 'neutral';
    }

    // Por defecto, no colorear
    return 'neutral';
}

function showExpandedCard(playerStat, gameHistory, maxScore, playerIndex) {
    const p = playerStat.player;
    const stat = playerStat;

    // Calcular estadísticas detalladas - Asegurar que todos los valores estén definidos
    const totalRounds = gameHistory.length || 0;
    const hits = stat.hits || 0;
    const misses = totalRounds - hits;
    const hitPercentage = totalRounds > 0 ? Math.round((hits / totalRounds) * 100) : 0;

    // Usar totalPoints del stat o score del player como fallback
    const totalScore = stat.totalPoints !== undefined ? stat.totalPoints : (p.score || 0);
    const avgPointsPerRound = totalRounds > 0 ? (totalScore / totalRounds).toFixed(1) : '0.0';

    const bestRound = stat.bestRound && stat.bestRound.points !== -Infinity ? stat.bestRound : { round: 0, points: 0 };

    // Calcular peor ronda
    let worstRound = { round: 0, points: Infinity };
    if (gameHistory.length > 0) {
        gameHistory.forEach((round, idx) => {
            const pts = (round.pts && round.pts[playerIndex] !== undefined) ? round.pts[playerIndex] : 0;
            if (pts < worstRound.points) {
                worstRound = { round: round.round || (idx + 1), points: pts };
            }
        });
        if (worstRound.points === Infinity) worstRound = { round: 0, points: 0 };
    }

    // Estadísticas de rondas - Calcular puntuaciones acumuladas correctamente
    let roundsWon = 0;
    let roundsLast = 0;
    let accumulatedScores = [];

    if (gameHistory.length > 0 && gameHistory[0].pts) {
        accumulatedScores = Array(gameHistory[0].pts.length).fill(0);

        gameHistory.forEach(round => {
            if (!round.pts || round.pts.length === 0) return;

            // Acumular puntos
            round.pts.forEach((pts, idx) => {
                accumulatedScores[idx] = (accumulatedScores[idx] || 0) + (pts || 0);
            });

            // Verificar si es líder después de esta ronda
            const maxScore = Math.max(...accumulatedScores);
            if (accumulatedScores[playerIndex] === maxScore) {
                roundsWon++;
            }

            // Verificar si es último después de esta ronda
            const minScore = Math.min(...accumulatedScores);
            if (accumulatedScores[playerIndex] === minScore) {
                roundsLast++;
            }
        });
    }

    // Estadísticas adicionales
    const totalBids = gameHistory.reduce((sum, round) => {
        const bid = round.bids && round.bids[playerIndex] !== null ? round.bids[playerIndex] : 0;
        return sum + (bid || 0);
    }, 0);

    const totalMade = gameHistory.reduce((sum, round) => {
        const made = round.made && round.made[playerIndex] !== null ? round.made[playerIndex] : 0;
        return sum + (made || 0);
    }, 0);

    const avgBidPerRound = totalRounds > 0 ? (totalBids / totalRounds).toFixed(1) : '0.0';
    const avgMadePerRound = totalRounds > 0 ? (totalMade / totalRounds).toFixed(1) : '0.0';

    // Calcular racha actual
    let currentStreak = 0;
    for (let i = gameHistory.length - 1; i >= 0; i--) {
        const round = gameHistory[i];
        if (round.bids && round.made && round.bids[playerIndex] === round.made[playerIndex]) {
            currentStreak++;
        } else {
            break;
        }
    }

    // Contexto para determinar colores
    const colorContext = {
        maxScore: maxScore,
        totalRounds: totalRounds,
        avgBid: parseFloat(avgBidPerRound),
        totalBids: totalBids
    };

    // Función helper para generar tarjeta de estadística con color
    const createStatCard = (label, value, statName) => {
        const color = getStatColor(statName, value, colorContext);
        const colorClass = color === 'good' ? 'stat-good' : color === 'medium' ? 'stat-medium' : color === 'bad' ? 'stat-bad' : '';
        return `
            <div class="expanded-stat-card ${colorClass}">
                <div class="expanded-stat-label">${label}</div>
                <div class="expanded-stat-value">${value}</div>
            </div>
        `;
    };

    // Crear overlay modal
    const overlay = document.createElement('div');
    overlay.className = 'expanded-card-overlay';
    overlay.innerHTML = `
        <div class="expanded-card-container">
            <button class="close-expanded-card" aria-label="Cerrar">✕</button>
            <div class="expanded-card-content">
                <div class="expanded-card-header">
                    <div class="expanded-avatar" style="background: linear-gradient(135deg, ${avatarColors[playerIndex % avatarColors.length]}80, ${avatarColors[playerIndex % avatarColors.length]}40);">
                        <div class="expanded-avatar-initial" style="color:${avatarColors[playerIndex % avatarColors.length]};">
                            ${p.name.charAt(0).toUpperCase()}
                        </div>
                    </div>
                    <div class="expanded-player-info">
                        <h2>${p.name.toUpperCase()}</h2>
                        <div class="expanded-rating">OVR ${calculatePlayerRating(stat, maxScore)}</div>
                    </div>
                </div>
                
                <div class="expanded-stats-grid">
                    ${createStatCard('Puntuación Total', totalScore, 'Puntuación Total')}
                    ${createStatCard('Rondas Jugadas', totalRounds, 'Rondas Jugadas')}
                    ${createStatCard('Aciertos', hits, 'Aciertos')}
                    ${createStatCard('Fallos', misses, 'Fallos')}
                    ${createStatCard('Precisión', `${hitPercentage}%`, 'Precisión')}
                    ${createStatCard('Puntos/Ronda', avgPointsPerRound, 'Puntos/Ronda')}
                    ${createStatCard('Mejor Racha', stat.maxStreak || 0, 'Mejor Racha')}
                    ${createStatCard('Racha Actual', currentStreak, 'Racha Actual')}
                    ${createStatCard('Rondas Líder', stat.leadRoundsCount || 0, 'Rondas Líder')}
                    ${createStatCard('Rondas Ganadas', roundsWon, 'Rondas Ganadas')}
                    ${createStatCard('Rondas Último', roundsLast, 'Rondas Último')}
                    ${createStatCard('Mejor Ronda', `R${bestRound.round}: ${bestRound.points}pts`, 'Mejor Ronda')}
                    ${createStatCard('Peor Ronda', `R${worstRound.round}: ${worstRound.points}pts`, 'Peor Ronda')}
                    ${createStatCard('Sobrepujas', stat.overbids || 0, 'Sobrepujas')}
                    ${createStatCard('Subpujas', stat.underbids || 0, 'Subpujas')}
                    ${createStatCard('Puntos como Dealer', stat.dealerPoints || 0, 'Puntos como Dealer')}
                    ${createStatCard('Bazas Pedidas', totalBids, 'Bazas Pedidas')}
                    ${createStatCard('Bazas Hechas', totalMade, 'Bazas Hechas')}
                    ${createStatCard('Promedio Pedido', avgBidPerRound, 'Promedio Pedido')}
                    ${createStatCard('Promedio Hecho', avgMadePerRound, 'Promedio Hecho')}
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(overlay);

    // Event listeners
    const closeBtn = overlay.querySelector('.close-expanded-card');
    closeBtn.onclick = () => overlay.remove();
    overlay.onclick = (e) => {
        if (e.target === overlay) overlay.remove();
    };

    // Animación de entrada
    setTimeout(() => overlay.classList.add('show'), 10);
}