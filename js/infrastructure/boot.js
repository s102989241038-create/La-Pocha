/* BOOT.JS
   Critical startup logic extracted from index.html to improve maintainability.
   Handles theme preloading, scroll optimization, and app enabling.
*/

/**
 * Preloads the user's theme preference to avoid flash of unstyled content (FOUC).
 * executed immediately.
 */
(function preloadTheme() {
    try {
        const userPref = localStorage.getItem('user_theme_pref');
        // Logic to determine saved theme matching existing index.html logic
        const savedTheme = (userPref === 'casino' || userPref === 'dark') ? 'dark' : (userPref === 'light' ? 'light' : 'light');
        const savedAtmosphere = userPref || 'casino';
        const html = document.documentElement;

        // Apply to html immediately
        html.setAttribute('data-theme', savedTheme);
        if (savedTheme === 'dark') {
            html.classList.add('dark');
            html.classList.remove('light');
        } else {
            html.classList.add('light');
            html.classList.remove('dark');
        }

        // Wait for body to be available to apply atmosphere
        const observer = new MutationObserver((mutations, obs) => {
            const body = document.body;
            if (body) {
                // Remove default classes
                body.classList.remove('light', 'dark', 'casino');

                if (savedTheme === 'dark') {
                    body.classList.add('dark');
                    if (savedAtmosphere && savedAtmosphere !== 'dark') {
                        body.dataset.atmosphere = savedAtmosphere;
                        body.classList.add(savedAtmosphere);
                    }
                } else {
                    body.classList.add('light');
                    body.dataset.theme = 'light';
                }
                obs.disconnect();
            }
        });
        observer.observe(html, { childList: true, subtree: true });
    } catch (e) {
        console.warn('Error in theme preload:', e);
    }
})();

/**
 * Scroll Optimization
 * Disables expensive effects during scrolling for performance.
 */
(function optimizeScroll() {
    // Disable transitions during initial load
    document.documentElement.classList.add('no-transitions');

    let scrollTimeout;
    let isScrolling = false;

    // Passive scroll listener
    window.addEventListener('scroll', function () {
        if (!isScrolling) {
            isScrolling = true;
            document.documentElement.classList.add('is-scrolling');
        }

        clearTimeout(scrollTimeout);

        scrollTimeout = setTimeout(function () {
            isScrolling = false;
            document.documentElement.classList.remove('is-scrolling');
        }, 150);
    }, { passive: true });
})();

/**
 * Enables app transitions once ready.
 */
function enableApp() {
    requestAnimationFrame(function () {
        document.documentElement.classList.remove('no-transitions');
    });
}

if (document.readyState === 'complete') {
    enableApp();
} else {
    window.addEventListener('load', enableApp);
}
