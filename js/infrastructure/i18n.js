/* I18N.JS - Sistema de Internacionalización */

import { settings, saveSettings } from '../state/game-state.js';
import { $, $$ } from '../utils.js';

export let currentLanguage = 'es';

export const translations = {
    es: {
        app_title: "La Pocha - Edición Definitiva",
        app_subtitle: "El clásico juego de cartas ahora digitalizado. ¡Disfruta con amigos!",

        // Menú Principal
        new_game_title: "Nueva Partida",
        new_game_desc: "Elige modo y empieza a jugar.",
        registry_title: "Registro",
        registry_desc: "Consulta el historial y las estadísticas.",

        // Modos de Juego
        normal_game_title: "Partida Normal",
        normal_game_desc: "Juega subiendo o bajando cartas.",
        rapid_game_title: "Pocha Rápida",
        rapid_game_desc: "Partidas rápidas, siempre al máximo de cartas.",
        rapid_normal_title: "Rápida Normal",
        rapid_normal_desc: "Apuestas clásicas, siempre a tope.",
        rapid_auction_title: "Rápida Subasta",
        rapid_auction_desc: "Gana la subasta para elegir el palo.",
        rapid_game: "Pocha Rápida",

        // Modo IA
        ai_mode_title: "Modo IA",
        ai_mode_desc: "Juega contra la inteligencia artificial.",
        ai_mode_submenu_desc: "Elige el tipo de partida contra la IA",
        ai_normal_title: "Normal vs IA",
        ai_normal_desc: "Partida clásica contra bots inteligentes.",
        ai_rapid_title: "Rápida vs IA",
        ai_rapid_desc: "Partida rápida contra bots inteligentes.",

        // Historial y Stats
        game_history: "Historial de Partidas",
        history_desc: "Revisa tus partidas guardadas.",
        global_stats: "Estadísticas Globales",
        global_stats_title: "Estadísticas Globales",
        stats_desc: "Comprueba quién domina el ranking.",

        // General UI
        back_aria: "Volver",
        mode: "Modo:",
        mode_up: "Subida (1-máx)",
        mode_down: "Bajada (máx-1)",
        players: "Jugadores:",
        add_player: "➕ Añadir jugador",
        deck: "Baraja:",
        edit_deck: "Editar Baraja",
        edit_deck_aria: "Editar baraja personalizada",
        remove_card_aria: "Restar una carta",
        add_card_aria: "Sumar una carta",
        save_deck_aria: "Guardar baraja",
        start_game: "Empezar partida",
        undo_aria: "Deshacer última acción",
        back_to_menu_aria: "Volver al menú principal",
        pause_timer_aria: "Pausar o reanudar temporizador",
        score_evolution: "Evolución de Puntos",
        show_last: "Mostrar últimas:",
        rounds_option: "{{count}} rondas",
        all_rounds_option: "Todas",
        golds_x2: "Oros ×2",
        continue: "Continuar",
        confirm: "Confirmar",
        cancel: "Cancelar",
        understood: "Entendido",

        // Textos de Juego
        bids: "apuestas",
        cards: "cartas",
        tricks: "bazas",
        bid_short: "Ap",
        made_short: "Baz",
        points_short: "Pts",
        total_short: "Tot",
        round_details: "Ronda {{round}} · {{cards}} cartas · Repartió: {{dealer}}",
        suit_title: "Palo: {{suit}}",
        winner_single: "{{winnerName}} gana con {{score}} puntos",
        winner_tie: "Empate: {{winnerNames}} con {{score}} puntos",

        // Validaciones y Errores
        deck_info_min_players: "Se necesitan al menos 2 jugadores",
        deck_info_max_cards: "Máx cartas/jugador: {{maxCards}}",
        deck_info_no_compatible: "No hay barajas compatibles.",
        player_placeholder: "Jugador {{count}}",
        validation_error: "⚠️ Error de validación",
        validation_error_desc: "La suma de bazas ({{totalMade}}) no coincide con las cartas repartidas ({{cards}}).",
        bid_sum_cant_be_cards: "La suma de apuestas no puede ser igual al número de cartas",
        min_2_players: "Mínimo 2 jugadores con nombre",
        cant_bid_x: "¡No puedes pedir este número!",
        confirm_undo_first_round: "Estás en la primera ronda. ¿Quieres volver a la configuración?",

        // Final Results & Stats
        final_results: "Resultados Finales",
        position: "Pos.",
        player: "Jugador",
        points: "Puntos",
        rematch: "Nueva partida",
        main_menu: "Menú",
        generate_ai_summary: "✨ Generar Resumen IA",
        import_game: "📥 Importar Partida",
        gemini_summary_title: "✨ Resumen IA",
        analyzing_game: "Analizando la partida...",
        player_profiles_title: "Perfiles de Jugador",
        full_round_history: "Historial Completo",

        // Ajustes
        settings: "Ajustes",
        appearance: "🎨 Apariencia",
        dark_mode: "Modo Oscuro",
        color_theme: "Tema de Color",
        large_text: "Texto Grande",
        animations: "Animaciones",
        vibration: "Vibración",
        screen_keep_alive: "💡 Pantalla siempre activa", // NUEVO
        game_scoring: "⚙️ Puntuación",
        points_hit: "Puntos por acierto:",
        points_trick_hit: "Puntos por baza (acierto):",
        points_trick_miss: "Puntos por baza (fallo):",
        restore_defaults: "Restaurar por defecto",
        app_flow: "⚙️ Flujo",
        autosave: "Autoguardado",
        history_limit: "Límite Historial",
        no_limit: "Sin límite",
        show_timer: "Cronómetro",
        show_advanced_stats: "Stats Avanzadas",
        general: "🌐 General",
        language: "Idioma",
        restore_default_settings: "Restaurar Todo",
        atmosphere: "Ambiente",

        // Modales y Alertas
        all_players_hit_title: "Todos han acertado",
        all_players_hit_desc: "Al menos un jugador debe fallar para continuar.",
        what_to_do: "¿Qué deseas hacer?",
        continue_down_prompt: "Has llegado al pico ({{cards}} cartas). ¿Continuar bajando?",
        continue_rapid_prompt: "¿Jugar otra ronda rápida completa?",
        continue_game_action: "Continuar",
        end_game_action: "Finalizar",
        exit_game_title: "¿Salir?",
        exit_game_desc: "¿Seguro que quieres salir? Se guardará el progreso.",
        exit_game_yes: "Salir",
        exit_game_no: "Quedarme",
        change_deck_title: "Cambiar Baraja",
        change_deck_warning: "¡Atención! Cambiar la baraja afectará al máximo de cartas de las rondas futuras.",
        change_deck_error_divisible: "Debe ser divisible por el nº de jugadores.",
        change_deck_error_range: "Debe ser entre {{min}} y {{max}}.",

        // Historial Items
        finished: "(Finalizada)",
        in_progress: "(En curso)",
        continue_game: "Continuar",
        delete: "Borrar",
        no_saved_games: "No hay partidas guardadas.",

        // Estados vacíos con mensajes humanos
        empty_history_title: "Aún no has jugado ninguna partida",
        empty_history_message: "Empieza una partida ahora para ver tu historial aquí.",
        empty_history_action: "Nueva partida",

        empty_stats_title: "Aún no hay estadísticas",
        empty_stats_message: "Juega algunas partidas para ver tus estadísticas y compararte con otros jugadores.",
        empty_stats_action: "Nueva partida",

        empty_achievements_title: "Aún no has desbloqueado logros",
        empty_achievements_message: "Juega partidas y completa objetivos para desbloquear logros y recompensas.",
        empty_achievements_action: "Ver logros",

        empty_profile_title: "Aún no tienes datos",
        empty_profile_message: "Juega tu primera partida para ver tus estadísticas y progreso aquí.",
        empty_profile_action: "Nueva partida",

        empty_rounds_title: "Aún no hay rondas",
        empty_rounds_message: "Completa la primera ronda para ver el historial aquí.",
        empty_rounds_action: "Continuar",

        confirm_delete_history: "¿Borrar esta partida?",
        confirm_restore_settings: "¿Restaurar ajustes de fábrica?",
        confirm_delete_global_stats: "¿Borrar TODAS las estadísticas?",
        game_from_date: "Partida del {{date}}",

        // Estadísticas
        record_score: "Récord Histórico",
        rank: "#",
        victories: "Victorias",
        games: "Partidas",
        total_points: "Ptos Totales",
        max_points_short: "Máx Pto",
        no_stats_yet: "Aún no hay datos.",
        delete_all_stats: "Borrar Todo",

        // Perfiles (Logic)
        precise_player: "Francotirador",
        precise_player_desc: "Acierta casi siempre. Un peligro.",
        kamikaze_player: "Kamikaze",
        kamikaze_player_desc: "Va a por todas o se estrella.",
        conservative_player: "Conservador",
        conservative_player_desc: "Juega sobre seguro. Amarrategui.",
        balanced_player: "Equilibrado",
        balanced_player_desc: "Sabe cuándo arriesgar.",
        dealer_luck_title: "Flor en el Culo",
        dealer_luck_desc: "Gana mucho más cuando reparte.",

        // Otros
        start: "Inicio",
        edit: "Editar",
        plateau: "Meseta",
        yes_simple: "Sí",
        no_simple: "No",
        total_duration: "Duración:",
        hit_percentage: "% Aciertos",
        avg_points_round: "Pts/Ronda",
        max_streak: "Racha Máx",
        best_round: "Mejor Ronda",
        lead_rounds: "Líder",
        game_stats_title: "Estadísticas Partida"
    },
    en: {
        app_title: "La Pocha - Ultimate Edition",
        new_game_title: "New Game",
        new_game_desc: "Choose mode and start playing.",
        registry_title: "Registry",
        registry_desc: "Check history and stats.",
        screen_keep_alive: "💡 Always On Display",
        // Fallback a español para keys no traducidas
    }
};

/**
 * Obtiene una traducción.
 * @param {string} key - Clave de la traducción.
 * @param {Object} replacements - Variables a reemplazar {{key}}.
 * @returns {string} Texto traducido.
 */
export function t(key, replacements = {}) {
    // 1. Intentar idioma actual
    let text = translations[currentLanguage] && translations[currentLanguage][key];

    // 2. Fallback a español si no existe en idioma actual
    if (!text && translations.es && translations.es[key]) {
        text = translations.es[key];
    }

    // 3. Fallback a la clave si no existe en ninguno
    if (!text) text = `[${key}]`;

    for (const placeholder in replacements) {
        text = text.replace(`{{${placeholder}}}`, replacements[placeholder]);
    }
    return text;
}

/**
 * Aplica traducciones a todo el DOM basándose en atributos data-translate.
 */
export function applyTranslations() {
    $$('[data-translate]').forEach(el => {
        const key = el.dataset.translate;
        let replacements = {};

        // Casos especiales dinámicos
        if (key === 'rounds_option') {
            replacements = { count: el.value };
        }

        const text = t(key, replacements);

        if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
            if (el.type === 'button' || el.type === 'submit') {
                el.value = text;
            } else {
                el.placeholder = text;
            }
        } else {
            // Preservar iconos si existen en el HTML y no están en la traducción
            // Esto es útil si tenemos <span>Icon</span> Texto
            if (el.children.length === 0) {
                el.innerHTML = text;
            } else {
                // Si tiene hijos, asumimos que el texto es un nodo de texto directo o usamos lógica específica
                // Para simplificar y no romper estructuras complejas, reemplazamos solo si está vacío o es texto simple
                // En este caso, la mayoría de elementos data-translate son simples.
                el.textContent = text;
            }
        }
    });

    $$('[data-translate-aria]').forEach(el => {
        el.setAttribute('aria-label', t(el.dataset.translateAria));
    });

    document.title = t('app_title');
}

/**
 * Cambia el idioma actual y guarda la preferencia.
 * @param {string} lang - Código de idioma ('es', 'en', 'it').
 */
export function setLanguage(lang) {
    if (!translations[lang] && lang !== 'es') {
        console.warn(`Language "${lang}" not found. Falling back to 'es'.`);
        lang = 'es';
    }
    currentLanguage = lang;
    settings.language = lang;
    saveSettings();
    document.documentElement.lang = lang;

    const langSelect = $('#language-select');
    if (langSelect) langSelect.value = lang;

    applyTranslations();

    // Notificar cambio para que otros componentes se actualicen (gráficos, etc)
    document.dispatchEvent(new CustomEvent('pocha:language-changed', { detail: { language: lang } }));
}