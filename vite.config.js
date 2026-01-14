import { defineConfig } from 'vite';
import { resolve } from 'path';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
    plugins: [
        VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['favicon.svg', 'robots.txt', 'assets/*.png', 'assets/*.svg'],
            manifest: {
                name: "La Pocha - Ultimate Edition",
                short_name: "La Pocha",
                description: "El clásico juego de cartas español, ahora digitalizado. Juega con amigos y lleva la cuenta de puntuaciones automáticamente.",
                start_url: "/index.html",
                scope: "/",
                display: "standalone",
                orientation: "portrait",
                theme_color: "#1a1a2e",
                background_color: "#1a1a2e",
                lang: "es",
                categories: ["games", "entertainment"],
                icons: [
                    {
                        "src": "assets/icon-192.png",
                        "sizes": "192x192",
                        "type": "image/png",
                        "purpose": "any maskable"
                    },
                    {
                        "src": "assets/icon-512.png",
                        "sizes": "512x512",
                        "type": "image/png",
                        "purpose": "any maskable"
                    }
                ],
                shortcuts: [
                    {
                        "name": "Nueva Partida",
                        "short_name": "Nueva",
                        "description": "Iniciar una nueva partida",
                        "url": "/index.html#new-game",
                        "icons": [{ "src": "assets/icon-192.png", "sizes": "192x192" }]
                    }
                ]
            },
            workbox: {
                globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
                runtimeCaching: [
                    {
                        urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
                        handler: 'CacheFirst',
                        options: {
                            cacheName: 'google-fonts-cache',
                            expiration: {
                                maxEntries: 10,
                                maxAgeSeconds: 60 * 60 * 24 * 365 // <== 365 days
                            },
                            cacheableResponse: {
                                statuses: [0, 200]
                            }
                        }
                    },
                    {
                        urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
                        handler: 'CacheFirst',
                        options: {
                            cacheName: 'gstatic-fonts-cache',
                            expiration: {
                                maxEntries: 10,
                                maxAgeSeconds: 60 * 60 * 24 * 365 // <== 365 days
                            },
                            cacheableResponse: {
                                statuses: [0, 200]
                            }
                        }
                    }
                ]
            }
        })
    ],
    // Root directory where index.html is located (default is process.cwd())
    root: './',

    // Base public path when served in development or production
    base: './',

    // Directory to modify build output
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        target: 'esnext' // Support modern JS features
    },

    // Developer server options
    server: {
        port: 3000,
        open: true
    },

    resolve: {
        alias: {
            // Optional: Add aliases if needed in the future
            // '@': resolve(__dirname, './js') 
        }
    }
});
