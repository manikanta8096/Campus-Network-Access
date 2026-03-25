'use strict';

const Redis = require('ioredis');
const logger = require('../utils/logger');

const redis = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
    lazyConnect: true,
    retryStrategy: (times) => {
        const delay = Math.min(times * 100, 3000);
        return delay;
    },
});

redis.on('error', (err) => logger.error('Redis error', { error: err.message }));
redis.on('connect', () => logger.info('✅ Redis connected'));

async function testRedisConnection() {
    await redis.connect();
    await redis.ping();
    logger.info('✅ Redis ping successful');
}

// ── Key builders
const keys = {
    session: (userId, mac) => `session:${userId}:${mac.replace(/:/g, '')}`,
    blacklist: (jti) => `blacklist:${jti}`,
    device: (mac) => `device:${mac.replace(/:/g, '')}`,
    rateLimit: (ip) => `ratelimit:${ip}`,
    userSessions: (userId) => `sessions:${userId}`,
};

module.exports = { redis, testRedisConnection, keys };
