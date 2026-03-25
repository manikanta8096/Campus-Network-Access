import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Captive portal redirect middleware — forces non-local hosts to portal
const captivePortalPlugin = () => ({
    name: 'captive-portal-redirect',
    configureServer(server) {
        server.middlewares.use((req, res, next) => {
            const host = req.headers.host || '';
            const isCaptiveCheck =
                req.url.includes('generate_204') ||
                req.url.includes('captive') ||
                req.url.includes('success.txt') ||
                req.url.includes('hotspot-detect');

            if (!host.includes('10.42.0.1') && !host.includes('localhost') && !host.includes('127.0.0.1')) {
                res.writeHead(302, { Location: 'http://10.42.0.1/' });
                res.end();
                return;
            }
            if (isCaptiveCheck) {
                res.writeHead(302, { Location: 'http://10.42.0.1/' });
                res.end();
                return;
            }
            // Add no-cache to every response served by Vite
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
            res.setHeader('Pragma', 'no-cache');
            next();
        });
    }
});

export default defineConfig({
    plugins: [
        react(),
        captivePortalPlugin(),
        // NOTE: PWA/Service Worker intentionally disabled.
        // Service workers aggressively cache JS on phones, causing stale
        // login sessions to persist even after logout.
    ],
    server: {
        host: true,       // Listen on 0.0.0.0 so phones can reach the portal
        port: 5173,
        proxy: {
            '/api': {
                target: 'http://localhost:5000',
                changeOrigin: true,
                xfwd: true,   // Forward real client IP to Express
            },
        },
    },
});
