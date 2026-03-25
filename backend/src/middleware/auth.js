'use strict';

const { verifyToken, decodeToken, getTokenTTL } = require('../utils/jwt');
const { redis, keys } = require('../config/redis');
const logger = require('../utils/logger');

/**
 * Authenticate requests via Bearer JWT.
 * 1. Extract token from Authorization header.
 * 2. Verify signature & expiry.
 * 3. Check token is not on Redis blacklist.
 * 4. Check active session still exists in Redis.
 * 5. Attach decoded payload to req.user.
 */
async function authenticate(req, res, next) {
    try {
        const authHeader = req.headers.authorization || '';
        if (!authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ success: false, message: 'Authentication required' });
        }

        const token = authHeader.split(' ')[1];
        let decoded;
        try {
            decoded = verifyToken(token, 'access');
        } catch (err) {
            return res.status(401).json({ success: false, message: 'Invalid or expired token' });
        }

        // Check blacklist
        const blacklisted = await redis.get(keys.blacklist(decoded.jti));
        if (blacklisted) {
            return res.status(401).json({ success: false, message: 'Token has been revoked' });
        }

        // Check Redis session (session:userId:macAddress)
        const mac = decoded.mac || 'unknown';
        const sessionKey = keys.session(decoded.id, mac);
        const sessionData = await redis.get(sessionKey);
        if (!sessionData) {
            return res.status(401).json({ success: false, message: 'Session expired or invalidated' });
        }

        req.user = decoded;
        req.token = token;
        next();
    } catch (err) {
        logger.error('Auth middleware error', { error: err.message });
        next(err);
    }
}

module.exports = { authenticate };
