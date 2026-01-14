/* COMPONENTS/BUTTON.JS
   Pure button component - no game knowledge.
   Accepts props only, returns DOM element.
*/

/**
 * Create a styled button
 * @param {Object} props
 * @param {string} props.text - Button text
 * @param {string} props.variant - 'primary' | 'secondary' | 'danger' | 'ghost'
 * @param {string} props.size - 'small' | 'medium' | 'large'
 * @param {string} props.icon - Optional emoji/icon
 * @param {boolean} props.disabled - Disabled state
 * @param {Function} props.onClick - Click handler
 * @param {string} props.className - Additional CSS classes
 * @returns {HTMLButtonElement}
 */
export function Button({
    text = '',
    variant = 'primary',
    size = 'medium',
    icon = '',
    disabled = false,
    onClick = null,
    className = ''
}) {
    const button = document.createElement('button');
    button.className = `btn btn--${variant} btn--${size} ${className}`.trim();
    button.disabled = disabled;

    button.innerHTML = `
        ${icon ? `<span class="btn-icon">${icon}</span>` : ''}
        ${text ? `<span class="btn-text">${text}</span>` : ''}
    `.trim();

    if (onClick && !disabled) {
        button.addEventListener('click', onClick);
    }

    return button;
}

/**
 * Create an icon-only button
 */
export function IconButton({ icon, onClick, ariaLabel = '', className = '' }) {
    const button = document.createElement('button');
    button.className = `btn-icon-only ${className}`.trim();
    button.setAttribute('aria-label', ariaLabel);
    button.innerHTML = icon;

    if (onClick) {
        button.addEventListener('click', onClick);
    }

    return button;
}
