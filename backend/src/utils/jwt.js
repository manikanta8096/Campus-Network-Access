'use strict';

const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'dev_access_secret';
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret';
const ACCESS_EXPIRY = process.env.JWT_ACCESS_EXPIRY || '8h';
const REFRESH_EXPIRY = process.env.JWT_REFRESH_EXPIRY || '7d';

/**
 * Sign an access token carrying user identity.
 * @param {object} payload  { id, email, role, mac }
 */
function signAccessToken(payload) {
    const jti = uuidv4();
    return jwt.sign({ ...payload, jti }, ACCESS_SECRET, {
        expiresIn: ACCESS_EXPIRY,
        issuer: 'campus-wifi',
        audience: 'campus-wifi-client',
    });
}

/**
 * Sign a refresh token.
 * @param {object} payload  { id }
 */
function signRefreshToken(payload) {
    const jti = uuidv4();
    return jwt.sign({ ...payload, jti }, REFRESH_SECRET, {
        expiresIn: REFRESH_EXPIRY,
        issuer: 'campus-wifi',
        audience: 'campus-wifi-client',
    });
}

/**
 * Verify a token (access by default).
 * @param {string} token
 * @param {'access'|'refresh'} type
 */
function verifyToken(token, type = 'access') {
    const secret = type === 'refresh' ? REFRESH_SECRET : ACCESS_SECRET;
    return jwt.verify(token, secret, {
        issuer: 'campus-wifi',
        audience: 'campus-wifi-client',
    });
}

/**
 * Decode without verification (to extract jti for blacklisting on expired tokens).
 */
function decodeToken(token) {
    return jwt.decode(token);
}

/**
 * Parse remaining TTL in seconds from a JWT payload.
 */
function getTokenTTL(decoded) {
    const now = Math.floor(Date.now() / 1000);
    return Math.max(decoded.exp - now, 0);
}

module.exports = { signAccessToken, signRefreshToken, verifyToken, decodeToken, getTokenTTL };
