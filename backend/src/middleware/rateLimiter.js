'use strict';

const { redis } = require('../config/redis');
const logger = require('../utils/logger');

const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10);
const MAX_REQ = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10);
const AUTH_MAX = parseInt(process.env.AUTH_RATE_LIMIT_MAX || '10', 10);

/**
 * Redis-backed sliding-window rate limiter.
 * @param {number} max  Max requests per window
 * @param {number} windowMs
 */
function rateLimiter(max = MAX_REQ, windowMs = WINDOW_MS) {
    return async (req, res, next) => {
        try {
            const ip = req.ip || req.connection.remoteAddress || 'unknown';
            const key = `ratelimit:${ip}:${req.path}`;

            const current = await redis.incr(key);
            if (current === 1) {
                await redis.pexpire(key, windowMs);
            }

            res.setHeader('X-RateLimit-Limit', max);
            res.setHeader('X-RateLimit-Remaining', Math.max(max - current, 0));

            if (current > max) {
                const ttl = await redis.pttl(key);
                res.setHeader('Retry-After', Math.ceil(ttl / 1000));
                return res.status(429).json({
                    success: false,
                    message: 'Too many requests. Please try again later.',
                });
            }
            next();
        } catch (err) {
            // Fail open on Redis errors — don't block the request
            logger.warn('Rate limiter Redis error, failing open', { error: err.message });
            next();
        }
    };
}

const globalLimiter = rateLimiter(MAX_REQ, WINDOW_MS);
const authLimiter = rateLimiter(AUTH_MAX, WINDOW_MS);

module.exports = { rateLimiter, globalLimiter, authLimiter };
