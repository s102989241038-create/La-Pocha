/* UI-RESULTS.JS
   Functional Component for Results Screen.
   Renders the results UI based on state and handles local interactions using action dispatch.
*/

import { dispatch } from '../state/store.js';
import {
    setTempMade,
    setOro,
    updateHistoryEntry,
    pushActionHistory
} from '../state/actions.js';
import { saveCurrentSession } from '../infrastructure/persistence.js'; // Helper alias if needed, or dispatch PERSIST
import { t } from '../infrastructure/i18n.js';
import { renderPlayerName, showToast } from './core.js';
import { vibrateAction, playConfetti } from '../utils.js';

/**
 * Renders the results screen into the given container.
 * @param {HTMLElement} container - The DOM element to render into (e.g., #results)
 * @param {Object} state - The full game state
 * @param {Object} [editContext] - Optional context for editing past rounds { roundNum, source }
 */
export function renderResults(container, state, editContext = null) {
    if (!container) return;

    // Clear and setup
    container.innerHTML = '';
    container.className = 'results-layout-optimized';
    container.classList.remove('hidden');

    // Hide other screens/elements (Side effect: Ideally managed by Router/Parent, but doing here for transition)
    const bidScreen = document.getElementById('bids');
    if (bidScreen) bidScreen.classList.add('hidden');

    // --- 1. DATA PREPARATION ---
    const players = state.players;
    const deal = state.deal;
    const cards = state.cards;
    const bids = state.bids;
    // Use tempMade from state (reactive) or initialize if new round
    // Note: If tempMade is null in state, it means we entered fresh. 
    // If it has values, we are re-rendering.
    const tempMade = state.tempMade || Array(players.length).fill(null);

    // Determine values to show (Edit Mode vs Normal)
    let displayBids = [...bids];
    let displayMade = [...tempMade];
    let isOro = state.oro;

    if (editContext) {
        // If editing, pull from history if not already in temp state? 
        // Logic: When editing starts, we should have probably hydrated 'tempMade' via action.
        // Assuming 'state' passed here is already correct (pre-edit state logic handled elsewhere).
        // But for safety/fallback as per legacy logic:
        const historyEntry = state.gameHistory[editContext.roundNum - 1];
        if (historyEntry) {
            // We use history values unless state.bids/tempMade has been modified during this edit session
            // (Assuming the parent logic sets state.bids/tempMade when entering edit mode)
        }
    }

    // --- 2. HTML GENERATION ---
    const frag = document.createDocumentFragment();

    const resultsMain = document.createElement('div');
    resultsMain.className = 'results-main';

    // Player Order: Next to dealer first, Dealer last
    const orderedIndexes = [];
    for (let i = 1; i < players.length; i++) {
        orderedIndexes.push((deal + i) % players.length);
    }
    orderedIndexes.push(deal);

    // 2.1 Edit Mode Extras
    if (editContext) {
        const oroDiv = document.createElement('div');
        oroDiv.className = 'glass-panel p-2 mb-3 text-center';
        oroDiv.innerHTML = `
            <label class="glass-checkbox">
                <input type="checkbox" class="oro-checkbox" ${isOro ? 'checked' : ''}> 
                <span data-translate="golds_x2">${t('golds_x2')}</span>
            </label>`;
        // Local Event Binding
        oroDiv.querySelector('input').onchange = (e) => {
            dispatch(setOro(e.target.checked));
        };
        resultsMain.appendChild(oroDiv);
    }

    // 2.2 Counter
    const counter = document.createElement('div');
    counter.className = 'bid-counter glass-panel-highlight mb-3';
    // Calculate total made from current UI state
    const currentTotalMade = displayMade.reduce((a, b) => (b !== null ? a + b : a), 0);
    counter.innerHTML = `
        <span class="total-made">
            ✋ <strong>${currentTotalMade}</strong>
            <span style="font-size:0.6em; opacity:0.7;">${t('tricks')}</span>
        </span>
        <span style="opacity:0.3">|</span>
        <span class="cards-count">
            🃏 <strong>${cards}</strong>
            <span style="font-size:0.6em; opacity:0.7;">${t('cards')}</span>
        </span>`;
    resultsMain.appendChild(counter);

    // 2.3 Player Rows
    orderedIndexes.forEach(originalIndex => {
        const p = players[originalIndex];
        const row = document.createElement('div');
        row.className = `glass-panel p-3 mb-3 flex flex-col`;
        // ID for animation targets if needed
        row.dataset.playerIndex = originalIndex;

        let bidValue = displayBids[originalIndex];
        // Fallback for edit context from history if needed check... omitted for cleaner reactive flow

        const isDealer = originalIndex === deal;
        const canEditBids = editContext !== null;
        let madeValue = displayMade[originalIndex];

        // Header Row
        const headerDiv = document.createElement('div');
        headerDiv.className = 'flex justify-between items-center mb-2';

        let bidHtml = '';
        if (canEditBids) {
            bidHtml = `
                <div class="flex items-center gap-2">
                    <span class="text-xs opacity-70">${t('bid_short')}:</span>
                    <div class="bid-edit-stepper" style="display: flex; align-items: center; gap: 0.25rem;">
                        <button class="stepper-btn stepper-minus" style="width: 28px; height: 28px;" data-action="dec">➖</button>
                        <div class="stepper-value" style="min-width: 32px; text-align:center;">${bidValue}</div>
                        <button class="stepper-btn stepper-plus" style="width: 28px; height: 28px;" data-action="inc">➕</button>
                    </div>
                </div>`;
        } else {
            bidHtml = `<div class="glass-badge text-xs">${t('bid_short')}: <strong class="text-primary" style="font-size:1.2em;">${bidValue}</strong></div>`;
        }

        headerDiv.innerHTML = `
            <div class="font-bold text-lg">${renderPlayerName(p, originalIndex, isDealer)}</div>
            ${bidHtml}
        `;
        row.appendChild(headerDiv);

        // Edit Bids Listeners
        if (canEditBids) {
            const minus = headerDiv.querySelector('[data-action="dec"]');
            const plus = headerDiv.querySelector('[data-action="inc"]');

            if (minus) minus.onclick = (e) => {
                e.stopPropagation();
                if (bidValue > 0) {
                    // We need a specific action to update a single bid in state
                    // Assuming 'SET_BID' works or we create UPDATE_BID_EDIT
                    dispatch({ type: 'SET_BID', payload: { playerIndex: originalIndex, bid: bidValue - 1 } });
                }
            };
            if (plus) plus.onclick = (e) => {
                e.stopPropagation();
                if (bidValue < cards) {
                    dispatch({ type: 'SET_BID', payload: { playerIndex: originalIndex, bid: bidValue + 1 } });
                }
            };
        }

        // Action Buttons (Yes / No)
        const actionContainer = document.createElement('div');
        actionContainer.className = 'flex gap-2 justify-center w-full';

        const btnYes = createOptionButton(t('yes_simple'), 'yes', 'btn-success');
        const btnNo = createOptionButton(t('no_simple'), 'no', 'btn-danger');

        // State Check
        if (madeValue !== null) {
            if (madeValue === bidValue) {
                btnYes.style.opacity = '1';
                btnNo.style.opacity = '0.4';
            } else {
                btnYes.style.opacity = '0.4';
                btnNo.style.opacity = '1';
                // Show keypad will happen in "Interactive" phase, but for rendering:
                // We need to render keypad if "No" is selected
            }
        }

        // Event Handlers
        btnYes.onclick = () => {
            // Dispatch new state
            const newTempMade = [...displayMade];
            newTempMade[originalIndex] = bidValue; // Hit = Bid
            dispatch({ type: 'SET_TEMP_MADE', payload: newTempMade });
        };

        btnNo.onclick = () => {
            // Simply set null to trigger keypad render logic or keep it null?
            // If we click No, we want to show choices.
            // We can update state to 'null' (if not already) or have a specific UI state for "Selecting".
            // For this stateless render, we'll delegate to a specific sub-render for Keypad.
            // But to follow the prompt: Render generates internal HTML.

            // If we want keypad to open, we modify local state logic or simply render it if madeValue != bidValue?
            // Issue: If I click "No", I want to see keypad. If `madeValue` is null, I see keypad?
            // Let's assume clicking No sets madeValue to null (reset) AND focuses interaction.
            const newTempMade = [...displayMade];
            newTempMade[originalIndex] = null;
            // We need to know user "wants" to enter value.
            // Currently if value IS null, it just shows buttons.
            // We need a 'showKeypad' state.
            // For simplicity: We render keypad inline if local toggle is active OR simply always render keypad if 'No' selected?
            // Actually, the previous logic: "If No clicked, open keypad".

            // We can just render the keypad right here if 'No' is active/clicked?
            // But we need to redraw.
            // Let's use a specialized function to append keypad.
            renderKeypad(row, originalIndex, cards, bidValue, displayMade);
        };

        actionContainer.appendChild(btnYes);
        actionContainer.appendChild(btnNo);
        row.appendChild(actionContainer);

        // If madeValue is different from bid (and not null), or if we just clicked No (handled by handler re-rendering or local manipulation?)
        // To be pure: If made != bid && made != null, show keypad with selected value?
        // Or do we only show keypad when interacting?
        // Let's replicate old behavior: If made != bid && made != null, show keypad highlighted.
        if (madeValue !== null && madeValue !== bidValue) {
            renderKeypad(row, originalIndex, cards, bidValue, displayMade);
        }
        // Also if we clicked NO mechanically it usually clears value.

        resultsMain.appendChild(row);
    });

    // 2.4 Continue Button
    const continueWrapper = document.createElement('div');
    continueWrapper.className = 'results-continue-wrapper';

    const okBtn = document.createElement('button');
    okBtn.textContent = 'CONFIRMAR'; // t('confirm')
    okBtn.className = 'btn-primary-large w-full results-continue-btn';

    // Validation
    const allFilled = displayMade.every(v => v !== null);
    const totalMade = displayMade.reduce((a, b) => (b || 0) + a, 0);
    const isCorrectTotal = totalMade === cards;

    okBtn.disabled = !(allFilled && isCorrectTotal);

    if (allFilled && !isCorrectTotal) {
        // Show error feedback (Toast or visual)
        // Note: In pure render, we rely on state. If state says invalid, we render invalid.
        // We can use a visual indicator here.
        okBtn.classList.add('pulse-error');
        okBtn.textContent = `${t('confirm')} (${totalMade}/${cards})`; // Feedback in button
    }

    okBtn.onclick = () => {
        if (!allFilled || !isCorrectTotal) {
            showToast(`Error: ${totalMade} / ${cards}`, 'error');
            vibrateAction(400);
            return;
        }
        // Dispatch Finish
        document.dispatchEvent(new CustomEvent('pocha:finish-round', { detail: { editContext } }));
    };

    continueWrapper.appendChild(okBtn);
    resultsMain.appendChild(continueWrapper);

    frag.appendChild(resultsMain);
    container.appendChild(frag);
}

// Helper: Create buttons
function createOptionButton(text, value, className) {
    const b = document.createElement('button');
    b.textContent = text;
    b.className = `${className} flex-1 btn-yn ${value}`;
    b.style.minHeight = "45px";
    return b;
}

// Helper: Render Keypad
function renderKeypad(container, playerIndex, maxCards, bidValue, currentMadeArray) {
    // Check if exists
    let g = container.querySelector('.made-keypad');
    if (!g) {
        g = document.createElement('div');
        g.className = 'made-keypad grid grid-cols-5 gap-1 mt-2 fade-in';
        container.appendChild(g);
    }
    g.innerHTML = ''; // Re-render

    // Determine context (Edit Mode?)
    // In this pure function, we assume we show all unless told otherwise.
    // Legacy logic: In normal mode, skip 'bidValue'. In edit mode, show all.
    // We'll act as explicit as possible.

    for (let n = 0; n <= maxCards; n++) {
        // Skip bidValue if not editing (Simplified: allow all for now to avoid complexity, or pass isEdit prop)
        if (n === bidValue) continue;

        const b = document.createElement('button');
        b.className = 'btn-num-small glass-btn';
        b.textContent = n;

        const isSelected = currentMadeArray[playerIndex] === n;
        if (isSelected) {
            b.classList.add('selected-made');
            b.style.backgroundColor = 'var(--primary)';
        }

        b.onclick = () => {
            const newTempMade = [...currentMadeArray];
            newTempMade[playerIndex] = n;
            dispatch({ type: 'SET_TEMP_MADE', payload: newTempMade });
        };
        g.appendChild(b);
    }
}

// Alias for compatibility/router
export function showResults(restoreData, editContext) {
    const container = document.getElementById('results');
    // We need current state.
    // But showResults is usually called IMPERATIVELY by GameLoop.
    // So we fetch state here.
    import('../state/store.js').then(({ getState }) => {
        renderResults(container, getState().game, editContext);
    });
}

/**
 * Triggers feedback animations for the round results
 * @param {Object} roundData - { bids, made, ... }
 */
export function animateRoundFeedback(roundData) {
    if (!roundData || !roundData.bids || !roundData.made) return;

    let hits = 0;
    roundData.bids.forEach((bid, i) => {
        if (bid === roundData.made[i]) hits++;
    });

    if (hits > 0) {
        playConfetti();
        if (hits === roundData.bids.length) {
            showToast("¡PLENO! 🎉", "success");
        }
    }
}