'use strict';
const { spawn } = require('child_process');
const { pool } = require('../config/db');
const AnalyticsModel = require('../models/analytics.model');
const logger = require('../utils/logger');

const ipToUserCache = new Map(); // IP -> { userId, timestamp }
const CACHE_TTL = 1000 * 60 * 15; // 15 mins

async function getUserIdForIp(ip) {
    const cached = ipToUserCache.get(ip);
    if (cached && (Date.now() - cached.timestamp < CACHE_TTL)) {
        return cached.userId;
    }

    // Query DB
    const [rows] = await pool.query('SELECT user_id FROM devices WHERE ip_address = ? AND is_active = 1 LIMIT 1', [ip]);
    if (rows.length > 0) {
        const userId = rows[0].user_id;
        ipToUserCache.set(ip, { userId, timestamp: Date.now() });
        return userId;
    }
    return null;
}

function startDnsTracker() {
    logger.info('[DNS Tracker] Starting dnsmasq log tail...');

    // Ignore boring domains and portal domains
    const IGNORE_DOMAINS = [
        'in-addr.arpa', 'campuswifi.local', 'captive.apple.com',
        'connectivitycheck.gstatic.com', 'localhost', '10.42.0.1'
    ];

    // Read from system journal since NetworkManager runs dnsmasq in a restricted sandbox
    // Requires the user running node to have permission to read journal (or run with sudo)
    const tail = spawn('sudo', ['journalctl', '-u', 'NetworkManager', '-f']);

    tail.stdout.on('data', async (data) => {
        const lines = data.toString().split('\n');
        for (const line of lines) {
            if (line.includes('query[A]') || line.includes('query[AAAA]')) {
                const match = line.match(/query\[A[A]*\] ([^\s]+) from ([^\s]+)/);
                if (match) {
                    const domain = match[1];
                    const ip = match[2];

                    if (IGNORE_DOMAINS.some(d => domain.includes(d))) continue;

                    try {
                        const userId = await getUserIdForIp(ip);
                        if (userId) {
                            await AnalyticsModel.logDomain(userId, domain);
                        }
                    } catch (e) {
                        logger.error(`[DNS Tracker] DB Error: ${e.message}`);
                    }
                }
            }
        }
    });

    tail.stderr.on('data', (data) => {
        logger.error(`[DNS Tracker] Tail error: ${data.toString()}`);
    });

    tail.on('close', (code) => {
        logger.error(`[DNS Tracker] Tail process exited with code ${code}. Restarting in 5s...`);
        setTimeout(startDnsTracker, 5000);
    });
}

module.exports = { startDnsTracker };
