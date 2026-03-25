'use strict';

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');

const logger = require('./src/utils/logger');
const { testDBConnection } = require('./src/config/db');
const { testRedisConnection } = require('./src/config/redis');
const errorHandler = require('./src/middleware/errorHandler');

// Routes
const authRoutes = require('./src/routes/auth.routes');
const profileRoutes = require('./src/routes/profile.routes');
const deviceRoutes = require('./src/routes/device.routes');
const adminRoutes = require('./src/routes/admin.routes');

// ────────────────────────────────────────────────
const app = express();
const PORT = process.env.PORT || 5000;

// Trust proxies (like Vite's dev server) to get true client IP
app.set('trust proxy', true);

// ── Security headers
app.use(helmet());

// ── CORS
app.use(cors({
  origin: [
    process.env.CORS_ORIGIN || 'http://localhost:5173',
    'http://10.42.0.1:5173',
    'http://10.42.0.1',
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ── HTTP request logging
app.use(morgan('combined', {
  stream: { write: (msg) => logger.http(msg.trim()) },
}));

// ── Body parsers
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ── No-cache: prevent browsers/phones caching auth responses
// This ensures stale login state is never served from browser cache
app.use((req, res, next) => {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
    'Surrogate-Control': 'no-store',
  });
  next();
});

// ── OS Connectivity Check Endpoints ─────────────────────────────
// Without these, phones permanently show "No Internet" even after login.
// Each OS probes a specific URL; we return what it expects so it marks
// the network as "connected" immediately after the user authenticates.

// Android / Chrome (expects HTTP 204 No Content)
app.get('/generate_204', (_req, res) => res.status(204).end());
app.get('/hotspot-detect.html', (_req, res) => {
  res.set('Content-Type', 'text/html');
  res.send('<HTML><HEAD><TITLE>Success</TITLE></HEAD><BODY>Success</BODY></HTML>');
});

// Apple iOS / macOS (expects 200 with "Success" body)
app.get('/hotspotdetect.html', (_req, res) => {
  res.set('Content-Type', 'text/html');
  res.send('<HTML><HEAD><TITLE>Success</TITLE></HEAD><BODY>Success</BODY></HTML>');
});
app.get('/library/test/success.html', (_req, res) => {
  res.set('Content-Type', 'text/html');
  res.send('<HTML><HEAD><TITLE>Success</TITLE></HEAD><BODY>Success</BODY></HTML>');
});
app.get('/success.txt', (_req, res) => res.send('success'));

// Windows / Microsoft (expects "Microsoft Connect Test" body)
app.get('/connecttest.txt', (_req, res) => res.send('Microsoft Connect Test'));
app.get('/ncsi.txt', (_req, res) => res.send('Microsoft NCSI'));

// Firefox
app.get('/canonical.html', (_req, res) => {
  res.set('Content-Type', 'text/html');
  res.send('<meta http-equiv="refresh" content="0;url=http://10.42.0.1/"/>');
});

// ── Health check
app.get('/health', (_req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

// ── API routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/admin', adminRoutes);

// ── 404
app.use((_req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

// ── Global error handler
app.use(errorHandler);

// ────────────────────────────────────────────────
const { connectKafka } = require('./src/config/kafka');
const { startDnsTracker } = require('./src/services/dnsTracker.service');

async function bootstrap() {
  try {
    await testDBConnection();
    await testRedisConnection();
    await connectKafka();

    // Start background background DNS log parser
    startDnsTracker();

    app.listen(PORT, () => {
      logger.info(`🚀 Server running on http://localhost:${PORT} [${process.env.NODE_ENV}]`);
    });
  } catch (err) {
    logger.error('Failed to start server', { error: err.message });
    process.exit(1);
  }
}

bootstrap();

module.exports = app;
