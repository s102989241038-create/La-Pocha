/* ORGANIZE-TABLE-MODAL.JS
   Gestiona el modal de organización de mesa:
   - Vista previa de posiciones (redonda/cuadrada)
   - Lista ordenable con drag & drop
   - Guardar nuevo orden de jugadores
*/

import { calculatePlayerPositions } from './table-positioning.js';
import { showToast } from './core.js';

// Estado interno del modal
let currentPlayers = [];
let currentTableShape = 'round';
let draggedElement = null;
let draggedIndex = -1;

/**
 * Función principal exportada - Pobla el modal con jugadores
 * @param {Array<string>} players - Array de nombres de jugadores
 */
export function populateModal(players) {
    if (!players || players.length < 2) {
        showToast('Se necesitan al menos 2 jugadores', 'warning');
        return;
    }

    currentPlayers = [...players];
    currentTableShape = 'round'; // Reset a redonda por defecto

    renderPlayersList(currentPlayers);
    updateTablePreview(currentPlayers, currentTableShape);
    setupEventListeners();
}

/**
 * Renderiza la lista de jugadores ordenable
 */
function renderPlayersList(players) {
    const container = document.getElementById('organize-players-list');
    if (!container) return;

    container.innerHTML = players.map((name, index) => `
        <div class="reorder-player-item" draggable="true" data-index="${index}">
            <span class="drag-handle">⋮⋮</span>
            <span class="player-number">${index + 1}</span>
            <span class="player-name">${name}</span>
        </div>
    `).join('');

    setupDragAndDrop();
}

/**
 * Actualiza la vista previa de la mesa con los jugadores posicionados
 */
function updateTablePreview(players, shape) {
    const container = document.getElementById('organize-round-table-players');
    const table = document.getElementById('organize-round-table');
    if (!container || !table) return;

    container.innerHTML = '';

    // Cambiar forma visual de la mesa
    if (shape === 'square') {
        table.classList.add('square-table');
    } else {
        table.classList.remove('square-table');
    }

    // MODAL: Mesa pequeña (180px) + contenedor grande (450px) = avatares en BORDE EXTERIOR
    const positions = calculatePlayerPositions(players.length, shape, 450, 450);

    players.forEach((name, index) => {
        const avatar = createPlayerAvatar(name, index, positions[index]);
        container.appendChild(avatar);
    });
}

/**
 * Crea un elemento avatar de jugador
 */
function createPlayerAvatar(name, index, position) {
    const avatar = document.createElement('div');
    avatar.className = 'player-avatar';
    avatar.style.cssText = position.style;

    // Icono del avatar
    const icon = document.createElement('div');
    icon.className = 'avatar-icon';
    icon.textContent = name.charAt(0).toUpperCase();

    // Nombre del jugador
    const nameLabel = document.createElement('div');
    nameLabel.className = 'avatar-name';
    nameLabel.textContent = name;

    avatar.appendChild(icon);
    avatar.appendChild(nameLabel);

    return avatar;
}

/**
 * Configura los event listeners del modal
 */
function setupEventListeners() {
    // Botones de forma de mesa
    const roundBtn = document.getElementById('table-shape-round');
    const squareBtn = document.getElementById('table-shape-square');

    // Asegurar que REDONDA esté activa por defecto
    if (roundBtn) {
        roundBtn.classList.add('active');
        roundBtn.onclick = () => {
            currentTableShape = 'round';
            roundBtn.classList.add('active');
            squareBtn?.classList.remove('active');
            updateTablePreview(currentPlayers, currentTableShape);
        };
    }

    if (squareBtn) {
        squareBtn.classList.remove('active'); // Quitar si estaba
        squareBtn.onclick = () => {
            currentTableShape = 'square';
            squareBtn.classList.add('active');
            roundBtn?.classList.remove('active');
            updateTablePreview(currentPlayers, currentTableShape);
        };
    }

    // Botones de acción
    const confirmBtn = document.getElementById('confirm-organize');
    const cancelBtn = document.getElementById('cancel-organize');

    if (confirmBtn) {
        confirmBtn.onclick = () => {
            savePlayerOrder();
            closeModal();
            showToast('Orden de jugadores guardado', 'success');
        };
    }

    if (cancelBtn) {
        cancelBtn.onclick = () => {
            closeModal();
        };
    }
}

/**
 * Configura drag & drop para reordenar jugadores
 */
function setupDragAndDrop() {
    const items = document.querySelectorAll('.reorder-player-item');

    items.forEach(item => {
        item.addEventListener('dragstart', handleDragStart);
        item.addEventListener('dragover', handleDragOver);
        item.addEventListener('drop', handleDrop);
        item.addEventListener('dragend', handleDragEnd);
        item.addEventListener('dragenter', handleDragEnter);
        item.addEventListener('dragleave', handleDragLeave);
    });
}

/**
 * Handler: Inicio del drag
 */
function handleDragStart(e) {
    draggedElement = e.target;
    draggedIndex = parseInt(e.target.dataset.index);
    e.target.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
}

/**
 * Handler: Drag sobre otro elemento
 */
function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    return false;
}

/**
 * Handler: Entrar en zona de drop
 */
function handleDragEnter(e) {
    if (e.target.classList.contains('reorder-player-item')) {
        e.target.classList.add('drag-over');
    }
}

/**
 * Handler: Salir de zona de drop
 */
function handleDragLeave(e) {
    if (e.target.classList.contains('reorder-player-item')) {
        e.target.classList.remove('drag-over');
    }
}

/**
 * Handler: Drop del elemento
 */
function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();

    const targetElement = e.target.closest('.reorder-player-item');
    if (!targetElement || !draggedElement) return;

    const targetIndex = parseInt(targetElement.dataset.index);

    if (draggedIndex !== targetIndex) {
        // Reordenar array
        const movedPlayer = currentPlayers[draggedIndex];
        currentPlayers.splice(draggedIndex, 1);
        currentPlayers.splice(targetIndex, 0, movedPlayer);

        // Re-renderizar
        renderPlayersList(currentPlayers);
        updateTablePreview(currentPlayers, currentTableShape);
    }

    return false;
}

/**
 * Handler: Fin del drag
 */
function handleDragEnd(e) {
    e.target.classList.remove('dragging');

    // Limpiar todas las clases drag-over
    document.querySelectorAll('.reorder-player-item').forEach(item => {
        item.classList.remove('drag-over');
    });

    draggedElement = null;
    draggedIndex = -1;
}

/**
 * Guarda el nuevo orden de jugadores
 */
function savePlayerOrder() {
    // Guardar en localStorage
    localStorage.setItem('pochaPlayerOrder', JSON.stringify(currentPlayers));

    // Actualizar los inputs en la pantalla de setup
    const inputs = document.querySelectorAll('.player-name');
    currentPlayers.forEach((name, i) => {
        if (inputs[i]) {
            inputs[i].value = name;
        }
    });

    console.log('Orden guardado:', currentPlayers);
}

/**
 * Cierra el modal
 */
function closeModal() {
    const modal = document.getElementById('organize-table-modal');
    if (modal) {
        modal.classList.add('hidden');
    }
}
