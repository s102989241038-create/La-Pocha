/* COMPONENTS/TOAST.JS
   Pure toast notification component.
   Returns DOM element, caller handles display timing.
*/

/**
 * Create a toast notification element
 * @param {Object} props
 * @param {string} props.message - Toast message
 * @param {string} props.type - 'info' | 'success' | 'warning' | 'error'
 * @param {string} props.icon - Optional custom icon
 * @param {boolean} props.dismissible - Show close button
 * @param {Function} props.onDismiss - Called when dismissed
 * @returns {HTMLDivElement}
 */
export function Toast({
    message = '',
    type = 'info',
    icon = null,
    dismissible = true,
    onDismiss = null
}) {
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.setAttribute('role', 'alert');

    const defaultIcons = {
        info: 'ℹ️',
        success: '✓',
        warning: '⚠️',
        error: '✕'
    };

    const displayIcon = icon || defaultIcons[type] || '';

    toast.innerHTML = `
        ${displayIcon ? `<span class="toast-icon">${displayIcon}</span>` : ''}
        <span class="toast-message">${message}</span>
        ${dismissible ? '<button class="toast-close" aria-label="Cerrar">×</button>' : ''}
    `;

    if (dismissible) {
        const closeBtn = toast.querySelector('.toast-close');
        closeBtn.addEventListener('click', () => {
            toast.classList.add('toast--hiding');
            setTimeout(() => {
                toast.remove();
                if (onDismiss) onDismiss();
            }, 300);
        });
    }

    return toast;
}

/**
 * Create and show a toast with auto-dismiss
 * @param {Object} props - Same as Toast props
 * @param {number} duration - Auto-dismiss after ms (0 = no auto-dismiss)
 * @returns {HTMLDivElement}
 */
export function showToastComponent(props, duration = 3000) {
    const toast = Toast(props);

    // Add to DOM
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    container.appendChild(toast);

    // Trigger animation
    requestAnimationFrame(() => {
        toast.classList.add('toast--visible');
    });

    // Auto-dismiss
    if (duration > 0) {
        setTimeout(() => {
            toast.classList.remove('toast--visible');
            toast.classList.add('toast--hiding');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }

    return toast;
}
