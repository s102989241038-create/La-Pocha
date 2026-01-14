/* CHANGELOG.JS
   Gestión del changelog y novedades de versión
*/

export const CHANGELOG = [
    {
        version: '6.1 Ultimate',
        date: '2025',
        highlights: [
            {
                icon: '🧭',
                title: 'Navegación Mejorada',
                description: 'Breadcrumbs contextuales y navegación simplificada. Ya no te perderás en las pantallas.'
            },
            {
                icon: '✅',
                title: 'Confirmaciones Inteligentes',
                description: 'Los mensajes ahora se adaptan al contexto. "¿Seguro que quieres salir? Vas ganando..."'
            },
            {
                icon: '🎯',
                title: 'Menú Orientado a Acciones',
                description: 'El menú principal ahora se enfoca en acciones: Jugar, Historial, Reglas, Estadísticas.'
            }
        ]
    },
    {
        version: '6.0',
        date: '2025',
        highlights: [
            {
                icon: '🏆',
                title: 'Sistema de Logros Renovado',
                description: 'Logros con narrativa, progreso visible, logros ocultos y recompensas visuales (marcos, badges, títulos).'
            },
            {
                icon: '🎉',
                title: 'Momentos Épicos',
                description: 'Celebra los momentos importantes: cambios de líder, remontadas, récords personales con efectos especiales.'
            },
            {
                icon: '📰',
                title: 'Crónica de la Partida',
                description: 'Resumen editorial que convierte datos en historia: "Jugador más regular", "Mayor remontada", etc.'
            },
            {
                icon: '👤',
                title: 'Perfil Reposicionado',
                description: 'El perfil ahora está en su lugar natural (arriba a la derecha) y muestra progreso y logros destacados.'
            }
        ]
    },
    {
        version: '5.5',
        date: '2025',
        highlights: [
            {
                icon: '🎨',
                title: 'Nuevas Atmósferas',
                description: 'Cyberpunk Neon, Casino Royale y Taberna Clásica para personalizar tu experiencia.'
            },
            {
                icon: '⚡',
                title: 'Modo Rápida Subasta',
                description: 'Nuevo modo donde los jugadores pujan por elegir el palo que pinta.'
            },
            {
                icon: '📊',
                title: 'El Oráculo',
                description: 'Predicciones basadas en tendencias del juego para ayudarte en tus apuestas.'
            }
        ]
    }
];

/**
 * Renderiza el contenido del changelog
 */
export function renderChangelog() {
    const container = document.getElementById('changelog-content');
    if (!container) return;

    container.innerHTML = CHANGELOG.map(version => `
        <div class="changelog-version glass-panel">
            <div class="changelog-header">
                <h3>${version.version}</h3>
                <span class="changelog-date">${version.date}</span>
            </div>
            <div class="changelog-highlights">
                ${version.highlights.map(item => `
                    <div class="changelog-item">
                        <div class="changelog-icon">${item.icon}</div>
                        <div class="changelog-content">
                            <h4>${item.title}</h4>
                            <p>${item.description}</p>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');
}

