
// ai-resources.js - Recursos gráficos para el modo IA

export const suitImages = {
    'oros': `data:image/svg+xml;base64,${btoa('<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><circle cx="50" cy="50" r="40" fill="#FFD700" stroke="#B8860B" stroke-width="5"/></svg>')}`,
    'copas': `data:image/svg+xml;base64,${btoa('<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M 20 10 H 80 Q 95 10 95 25 V 45 C 95 65 75 70 50 95 C 25 70 5 65 5 45 V 25 Q 5 10 20 10 Z" fill="#E53935" stroke="#B71C1C" stroke-width="4"/><path d="M 30 90 H 70 Q 50 100 30 90 Z" fill="#E53935" stroke="#B71C1C" stroke-width="4"/></svg>')}`,
    'espadas': `data:image/svg+xml;base64,${btoa('<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" stroke="#333" fill="#333" stroke-width="3" stroke-linecap="round"><path d="M50 95V5"/><path d="M30 25L70 25"/><path d="M40 90L60 90"/></svg>')}`,
    'bastos': `data:image/svg+xml;base64,${btoa('<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect x="42" y="5" width="16" height="90" rx="8" fill="#8D6E63" stroke="#5D4037" stroke-width="3"/><circle cx="50" cy="25" r="8" fill="#8D6E63" stroke="#5D4037" stroke-width="3"/><circle cx="50" cy="75" r="8" fill="#8D6E63" stroke="#5D4037" stroke-width="3"/></svg>')}`
};

export function getCardHTML(card) {
    const suit = card.suit.toLowerCase();
    const suitKey = suit;

    // Normalizar valores para visualización
    const value = card.value.toString();
    let displayValue = value;
    if (value === '1') displayValue = 'A';
    if (value === '10') displayValue = 'S';
    if (value === '11') displayValue = 'C';
    if (value === '12') displayValue = 'R';

    const isFigure = ['S', 'C', 'R'].includes(displayValue);

    const imgSource = suitImages[suitKey];
    if (!imgSource) {
        console.error('Suit not found:', suitKey);
        return `<div class="card-error">${displayValue} ${suitKey}</div>`;
    }

    const suitImageHTML = `<img src="${imgSource}" class="card-suit-img" alt="${suit}" />`;
    const cornerSuitHTML = `<img src="${imgSource}" class="corner-suit-img" alt="${suit}" />`;

    const mainContent = isFigure
        ? suitImageHTML
        : `<div class="card-value">${displayValue}</div>${suitImageHTML}`;

    return `
        <div class="card-top-left">
            <span class="value">${displayValue}</span>
            ${cornerSuitHTML}
        </div>
        <div class="card-content">
            ${mainContent}
        </div>
        <div class="card-bottom-right">
            <span class="value">${displayValue}</span>
            ${cornerSuitHTML}
        </div>
    `;
}
