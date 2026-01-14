/* COMPONENTS/PLAYER-AVATAR.JS
   Pure player avatar component - no game knowledge.
   Displays player initial, name, and optional badges.
   Refactored to use create/update pattern for efficient DOM updates.
*/

export const PlayerAvatar = {
    /**
     * Create a player avatar DOM element
     * @param {Object} props
     * @param {number} props.index - Player index
     * @param {string} props.name - Player name
     * @param {string} props.color - Avatar background color
     * @param {boolean} props.isDealer - Show dealer badge
     * @param {number} props.index - Player index (optional for static)
     * @param {string} props.name - Player name
     * @param {string} props.color - Avatar background color
     * @param {boolean} props.isDealer - Show dealer badge
     * @param {boolean} props.isBot - Show bot badge
     * @param {string|number|null} props.bid - Current bid value
     * @param {Object} props.position - {x, y, transform} (optional)
     * @param {function} props.onClick - Click handler (optional)
     * @param {string} props.size - 'small' | 'medium' | 'large' (optional)
     * @param {boolean} props.isActive - Highlight as active (optional)
     * @param {string} props.className - Extra classes (optional)
     * @returns {HTMLDivElement}
     */
    create({ index, name, color, isDealer, isBot, bid, position, onClick, size = 'medium', isActive = false, className = '' }) {
        const container = document.createElement('div');
        // Base class: game-table-avatar for table, or generic if needed. 
        // We include player-avatar for compatibility with other styles if needed.
        // We'll prioritize game-table-avatar as the base.
        container.className = `game-table-avatar player-avatar player-avatar--${size} ${isActive ? 'player-avatar--active' : ''} ${className}`.trim();

        if (index !== undefined) container.dataset.index = index;

        // --- 1. Position ---
        this._applyPosition(container, position);

        // --- 2. Event Listener ---
        if (onClick) {
            container.onclick = () => onClick(index);
            container.style.cursor = 'pointer';
        }

        // --- 3. Internal Structure ---
        // 3.1 Wrapper
        const wrapper = document.createElement('div');
        wrapper.className = 'table-avatar-wrapper';

        // Circle
        const circle = document.createElement('div');
        circle.className = 'table-avatar-circle';
        circle.textContent = name.charAt(0).toUpperCase();
        circle.style.background = color;
        circle.style.boxShadow = `0 0 15px ${color}80`;

        // Dealer Badge
        const dealerBadge = document.createElement('div');
        dealerBadge.className = 'table-dealer-badge';
        dealerBadge.textContent = '🃏';
        dealerBadge.style.display = isDealer ? 'flex' : 'none';

        // Bot Badge
        const botBadge = document.createElement('div');
        botBadge.className = 'table-bot-badge';
        botBadge.textContent = '🤖';
        botBadge.style.display = isBot ? 'flex' : 'none';

        // Bid Display
        const bidDisplay = document.createElement('div');
        bidDisplay.className = 'table-avatar-bid';
        if (index !== undefined) bidDisplay.id = `table-bid-${index}`;

        const bidVal = bid !== null && bid !== undefined ? bid : '?';
        bidDisplay.textContent = bidVal;
        if (bid === null || bid === undefined) bidDisplay.classList.add('empty');

        wrapper.appendChild(circle);
        wrapper.appendChild(dealerBadge);
        wrapper.appendChild(botBadge);
        wrapper.appendChild(bidDisplay);

        // 3.2 Name Container
        const nameContainer = document.createElement('div');
        nameContainer.className = 'table-avatar-name';

        // Inline Badges
        const dealerInline = document.createElement('span');
        dealerInline.className = 'dealer-indicator-inline';
        dealerInline.textContent = '🃏\u00A0';
        dealerInline.style.display = isDealer ? 'inline' : 'none';

        const botInline = document.createElement('span');
        botInline.className = 'bot-indicator-inline';
        botInline.textContent = '🤖\u00A0';
        botInline.style.display = isBot ? 'inline' : 'none';

        const nameText = document.createElement('span');
        nameText.className = 'avatar-name-text';
        nameText.textContent = name;

        nameContainer.appendChild(dealerInline);
        nameContainer.appendChild(botInline);
        nameContainer.appendChild(nameText);

        container.appendChild(wrapper);
        container.appendChild(nameContainer);

        return container;
    },

    /**
     * Update an existing player avatar DOM element
     * Only touches the DOM if values have changed
     * @param {HTMLElement} element - The avatar DOM element
     * @param {Object} props - New props
     * @param {string} props.name - Player name
     * @param {string} props.color - Avatar background color
     * @param {boolean} props.isDealer - Show dealer badge
     * @param {boolean} props.isBot - Show bot badge
     * @param {string|number|null} props.bid - Current bid value
     * @param {Object} props.position - {x, y, transform} (optional)
     * @param {string} props.size - 'small' | 'medium' | 'large' (optional)
     * @param {boolean} props.isActive - Highlight as active (optional)
     * @param {string} props.className - Extra classes (optional)
     */
    update(element, { name, color, isDealer, isBot, bid, position, size = 'medium', isActive = false, className = '' }) {
        if (!element) return;

        // 0. Update Classes
        const newClass = `game-table-avatar player-avatar player-avatar--${size} ${isActive ? 'player-avatar--active' : ''} ${className}`.trim();
        if (element.className !== newClass) element.className = newClass;

        // 1. Update Position
        this._applyPosition(element, position);

        // 2. Update Style/Color
        const circle = element.querySelector('.table-avatar-circle');
        if (circle) {
            const initial = name.charAt(0).toUpperCase();
            if (circle.textContent !== initial) circle.textContent = initial;

            if (circle.dataset.lastColor !== color) {
                circle.style.background = color;
                circle.style.boxShadow = `0 0 15px ${color}80`;
                circle.dataset.lastColor = color;
            }
        }

        // 3. Update Badges (Dealer)
        const dealerBadge = element.querySelector('.table-dealer-badge');
        if (dealerBadge) dealerBadge.style.display = isDealer ? 'flex' : 'none';

        const dealerInline = element.querySelector('.dealer-indicator-inline');
        if (dealerInline) dealerInline.style.display = isDealer ? 'inline' : 'none';

        // 4. Update Badges (Bot)
        const botBadge = element.querySelector('.table-bot-badge');
        if (botBadge) botBadge.style.display = isBot ? 'flex' : 'none';

        const botInline = element.querySelector('.bot-indicator-inline');
        if (botInline) botInline.style.display = isBot ? 'inline' : 'none';

        // 5. Update Bid
        const bidDisplay = element.querySelector('.table-avatar-bid');
        if (bidDisplay) {
            const displayValue = bid !== null && bid !== undefined ? bid : '?';
            const isNull = bid === null || bid === undefined;

            if (bidDisplay.textContent != displayValue) {
                bidDisplay.textContent = displayValue;
            }

            if (isNull && !bidDisplay.classList.contains('empty')) {
                bidDisplay.classList.add('empty');
            } else if (!isNull && bidDisplay.classList.contains('empty')) {
                bidDisplay.classList.remove('empty');
            }
        }

        // 6. Update Name
        const nameText = element.querySelector('.avatar-name-text');
        if (nameText && nameText.textContent !== name) {
            nameText.textContent = name;
        }
    },

    _applyPosition(element, position) {
        if (!position) return;

        // Use precision to avoid sub-pixel jitter if needed, or simple check
        // Assuming direct assignment for now as these change on resize/config only usually
        if (element.style.left !== `${position.x}px`) element.style.left = `${position.x}px`;
        if (element.style.top !== `${position.y}px`) element.style.top = `${position.y}px`;
        if (element.style.transform !== (position.transform || 'translate(-50%, -50%)')) {
            element.style.transform = position.transform || 'translate(-50%, -50%)';
        }
    }
};

/**
 * Legacy Chip Component (kept as is for now or refactor later)
 */
export function PlayerChip({ name, color, score = null }) {
    const chip = document.createElement('span');
    chip.className = 'player-chip';
    chip.style.setProperty('--player-color', color);

    chip.innerHTML = `
        <span class="chip-avatar">${name.charAt(0).toUpperCase()}</span>
        <span class="chip-name">${escapeHtml(name)}</span>
        ${score !== null ? `<span class="chip-score">${score}</span>` : ''}
    `;

    return chip;
}

// Helper to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
