/* TABLE-POSITIONING.JS
   Lógica centralizada para posicionamiento de jugadores en la mesa
   Soporta modo redondo y cuadrado con distribución perfecta matemática
*/

/**
 * Calcula posiciones exactas usando trigonometría pura.
 * @param {number} playerCount - Número de jugadores
 * @param {string} tableShape - 'round' o 'square'
 * @param {number} width - Ancho del contenedor en píxeles
 * @param {number} height - Alto del contenedor en píxeles (opcional, usa width si no se proporciona)
 * @returns {Array} Array de objetos con {x, y, style, textRotation}
 */
export function calculatePlayerPositions(playerCount, tableShape = 'round', width = 360, height = null) {
    const positions = [];

    // Si no se proporciona height, usar width (contenedor cuadrado)
    const containerHeight = height || width;

    if (tableShape === 'round') {
        // ═══════════════════════════════════════════════════════════════
        // MESA REDONDA: Distribución circular con trigonometría pura
        // ═══════════════════════════════════════════════════════════════

        // Radio dinámico: 45% del lado más pequeño - POSICIONA EN LOS BORDES
        const radius = Math.min(width, containerHeight) * 0.45;

        // 1. Ángulo base: Empezamos en -90 grados (las 12 en punto)
        const startAngle = -Math.PI / 2;

        // 2. Paso angular: Círculo completo dividido por jugadores
        const angleStep = (2 * Math.PI) / playerCount;

        const centerX = width / 2;
        const centerY = containerHeight / 2;

        for (let i = 0; i < playerCount; i++) {
            // Ángulo actual para el jugador i
            const angle = startAngle + (i * angleStep);

            // 3. Trigonometría (X = R * cos, Y = R * sin)
            // Calculamos el desplazamiento desde el centro
            const offsetX = Math.round(radius * Math.cos(angle));
            const offsetY = Math.round(radius * Math.sin(angle));

            // Convertir a coordenadas absolutas (top-left system)
            const x = centerX + offsetX;
            const y = centerY + offsetY;

            // Calcular rotación del texto para mantenerlo legible
            // Convertir ángulo a grados para la lógica de rotación
            const angleDeg = (angle * 180 / Math.PI) + 90; // +90 para normalizar
            const normalizedAngle = ((angleDeg % 360) + 360) % 360;

            let textRotation = 0;
            // Si el jugador está en la mitad inferior del círculo, rotar el texto 180°
            if (normalizedAngle > 90 && normalizedAngle < 270) {
                textRotation = 180;
            }

            positions.push({
                // Coordenadas absolutas
                x: x,
                y: y,
                // Estilo legacy para compatibilidad si alguien usa el string, 
                // pero recomendamos usar x/y directamente
                style: `left: ${x}px; top: ${y}px; transform: translate(-50%, -50%);`,
                textRotation: textRotation
            });
        }

        console.log(`[Table Positioning] Round: ${playerCount} players, radius=${radius}px, container=${width}x${containerHeight}`);

    } else if (tableShape === 'square') {
        // ═══════════════════════════════════════════════════════════════
        // MESA CUADRADA: Distribución simétrica en los 4 lados
        // ═══════════════════════════════════════════════════════════════

        const containerCenter = width / 2;

        // Calcular tamaño de la mesa cuadrada dentro del contenedor
        let estimatedTableSize;
        if (width >= 500) {
            estimatedTableSize = 280; // Mesa grande (en juego)
        } else {
            estimatedTableSize = 220; // Mesa pequeña (en setup/organizar)
        }

        const tableHalfSize = estimatedTableSize / 2;

        // Margen desde el borde de la mesa (espacio para el avatar)
        const marginFromTable = 46; // Avatar radius (26px) + espacio (20px)

        // Posiciones de los bordes donde se colocarán los avatares
        const topY = containerCenter - tableHalfSize - marginFromTable;
        const bottomY = containerCenter + tableHalfSize + marginFromTable;
        const leftX = containerCenter - tableHalfSize - marginFromTable;
        const rightX = containerCenter + tableHalfSize + marginFromTable;

        // CASO ESPECIAL: 4 jugadores (distribución simétrica perfecta)
        if (playerCount === 4) {
            // Jugador 0: BOTTOM CENTER (abajo)
            positions.push({
                x: containerCenter,
                y: bottomY,
                style: `left: ${containerCenter}px; top: ${bottomY}px; transform: translate(-50%, -50%);`,
                textRotation: 0
            });

            // Jugador 1: LEFT CENTER (izquierda)
            positions.push({
                x: leftX,
                y: containerCenter,
                style: `left: ${leftX}px; top: ${containerCenter}px; transform: translate(-50%, -50%);`,
                textRotation: 0
            });

            // Jugador 2: TOP CENTER (arriba)
            positions.push({
                x: containerCenter,
                y: topY,
                style: `left: ${containerCenter}px; top: ${topY}px; transform: translate(-50%, -50%);`,
                textRotation: 0
            });

            // Jugador 3: RIGHT CENTER (derecha)
            positions.push({
                x: rightX,
                y: containerCenter,
                style: `left: ${rightX}px; top: ${containerCenter}px; transform: translate(-50%, -50%);`,
                textRotation: 0
            });

            console.log(`[Table Positioning] Square (4 players): Symmetric distribution`);

        } else {
            // CASO GENERAL: Distribución genérica para cualquier número de jugadores
            const playersPerSide = Math.floor(playerCount / 4);
            const remainder = playerCount % 4;

            let playerIndex = 0;

            // Orden de lados: BOTTOM (0), LEFT (1), TOP (2), RIGHT (3)
            for (let side = 0; side < 4; side++) {
                const playersOnThisSide = playersPerSide + (side < remainder ? 1 : 0);

                for (let pos = 0; pos < playersOnThisSide; pos++) {
                    let x, y;

                    if (side === 0) {
                        // BOTTOM
                        if (playersOnThisSide === 1) {
                            x = containerCenter;
                        } else {
                            const spacing = estimatedTableSize / (playersOnThisSide + 1);
                            x = (containerCenter - tableHalfSize) + spacing * (pos + 1);
                        }
                        y = bottomY;

                    } else if (side === 1) {
                        // LEFT
                        x = leftX;
                        if (playersOnThisSide === 1) {
                            y = containerCenter;
                        } else {
                            const spacing = estimatedTableSize / (playersOnThisSide + 1);
                            y = (containerCenter + tableHalfSize) - spacing * (pos + 1);
                        }

                    } else if (side === 2) {
                        // TOP
                        if (playersOnThisSide === 1) {
                            x = containerCenter;
                        } else {
                            const spacing = estimatedTableSize / (playersOnThisSide + 1);
                            x = (containerCenter + tableHalfSize) - spacing * (pos + 1);
                        }
                        y = topY;

                    } else {
                        // RIGHT
                        x = rightX;
                        if (playersOnThisSide === 1) {
                            y = containerCenter;
                        } else {
                            const spacing = estimatedTableSize / (playersOnThisSide + 1);
                            y = (containerCenter - tableHalfSize) + spacing * (pos + 1);
                        }
                    }

                    positions.push({
                        x: x,
                        y: y,
                        style: `left: ${x}px; top: ${y}px; transform: translate(-50%, -50%);`,
                        textRotation: 0
                    });

                    playerIndex++;
                }
            }

            console.log(`[Table Positioning] Square (${playerCount} players): Generic distribution`);
        }
    }

    return positions;
}
