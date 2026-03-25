'use strict';

const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const UserModel = require('../models/user.model');
const DeviceModel = require('../models/device.model');
const LogModel = require('../models/log.model');
const { signAccessToken, signRefreshToken, verifyToken, decodeToken, getTokenTTL } = require('../utils/jwt');
const { redis, keys } = require('../config/redis');
const logger = require('../utils/logger');
const { pool } = require('../config/db');

const SESSION_TTL = 7 * 24 * 60 * 60; // 7 days
const REFRESH_TTL = 7 * 24 * 3600;    // 7 days

const fs = require('fs');
const util = require('util');
const exec = util.promisify(require('child_process').exec);

function getMacFromRequest(req) {
    const explicit = req.headers['x-client-mac'] || req.body?.macAddress;
    if (explicit) return explicit.toUpperCase();

    const ip = getClientIp(req);
    try {
        const arpTable = fs.readFileSync('/proc/net/arp', 'utf8');
        for (const line of arpTable.split('\n')) {
            const parts = line.split(/\s+/);
            // parts[0] is IP, parts[3] is HW address
            if (parts[0] === ip && parts[3] && parts[3] !== '00:00:00:00:00:00') {
                return parts[3].toUpperCase();
            }
        }
    } catch (err) {
        // Fallback below
    }
    return 'FF:FF:FF:FF:FF:FF';
}

function getClientIp(req) {
    let ip;
    if (req.headers['x-forwarded-for']) {
        ip = req.headers['x-forwarded-for'].split(',')[0].trim();
    } else {
        ip = req.ip || req.connection?.remoteAddress || '127.0.0.1';
    }
    // Strip IPv6-mapped IPv4 prefix (::ffff:10.42.0.x → 10.42.0.x)
    if (ip && ip.startsWith('::ffff:')) {
        ip = ip.substring(7);
    }
    return ip;
}

// ─────────────────────────────────────────────────
// POST /api/auth/register
// ─────────────────────────────────────────────────
async function register(req, res, next) {
    try {
        const { name, email, password, role = 'student', studentId, department } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ success: false, message: 'name, email, and password are required' });
        }
        if (!['student', 'faculty'].includes(role)) {
            return res.status(400).json({ success: false, message: 'role must be student or faculty' });
        }

        const existing = await UserModel.findByEmail(email);
        if (existing) {
            return res.status(409).json({ success: false, message: 'Email already registered' });
        }

        const passwordHash = await bcrypt.hash(password, 12);
        const maxDevices = role === 'student'
            ? parseInt(process.env.STUDENT_MAX_DEVICES || '1', 10)
            : parseInt(process.env.FACULTY_MAX_DEVICES || '5', 10);

        const userId = await UserModel.create({
            name, email, passwordHash, role,
            studentId: studentId || null,
            department: department || null,
            maxDevices,
        });

        await LogModel.create({
            userId,
            action: 'REGISTER',
            ipAddress: getClientIp(req),
        });

        return res.status(201).json({ success: true, message: 'Registration successful. Please log in.' });
    } catch (err) {
        next(err);
    }
}

// ─────────────────────────────────────────────────
// POST /api/auth/login
// ─────────────────────────────────────────────────
async function login(req, res, next) {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'email and password are required' });
        }

        const user = await UserModel.findByEmail(email);
        if (!user || !user.is_active) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        const passwordMatch = await bcrypt.compare(password, user.password_hash);
        if (!passwordMatch) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        const mac = getMacFromRequest(req);
        const clientIp = getClientIp(req);

        // ── Enforce 1-to-1 MAC binding globally ─────────────
        let device = await DeviceModel.findByMac(mac);
        if (device && device.user_id !== user.id) {
            return res.status(403).json({ success: false, message: 'This device is permanently bound to another account. You cannot login here.' });
        }

        // ── Student: Strict Single Device Binding ──────────────
        if (user.role === 'student') {
            const existingDevices = await DeviceModel.findByUser(user.id);
            if (existingDevices.length > 0 && existingDevices[0].mac_address !== mac) {
                return res.status(403).json({ success: false, message: 'Your account is permanently tied to your primary device. You cannot login from this new device.' });
            }
        }

        // ── Faculty: check device limit ───────────────────
        if (user.role === 'faculty') {
            const deviceCount = await DeviceModel.countByUser(user.id);
            if (deviceCount >= user.max_devices) {
                const devices = await DeviceModel.findByUser(user.id);
                const deviceMacs = devices.map(d => d.mac_address);
                if (!deviceMacs.includes(mac)) {
                    return res.status(403).json({
                        success: false,
                        message: `Device limit reached (${user.max_devices}). Remove a device to continue.`,
                    });
                }
            }
        }

        // ── Register / update device ───────────────────────
        if (!device) {
            const deviceId = await DeviceModel.create({
                userId: user.id,
                macAddress: mac,
                deviceName: req.body.deviceName || null,
                ipAddress: clientIp,
            });
            device = await DeviceModel.findById(deviceId);
        } else {
            await DeviceModel.updateLastSeen(device.id, clientIp);
        }

        // ── Firewalld / IPSet Grant Internet (Non-blocking) ────────────
        // Sanitize IP: ipset only accepts pure IPv4, not ::ffff: prefixed
        const safeIp = clientIp.replace(/^::ffff:/, '');
        logger.info(`[FIREWALL] Login from IP: ${safeIp} (raw: ${clientIp}) | X-Forwarded-For: ${req.headers['x-forwarded-for']}`);
        exec(`sudo ipset add auth_users ${safeIp} 2>&1`).then((out) => {
            logger.info(`[FIREWALL] ✅ Granted internet to ${safeIp} — ipset: ${out.stdout || 'ok'}`);
        }).catch(e => {
            logger.warn(`[FIREWALL] ❌ ipset grant FAILED for ${safeIp}: ${e.message}`);
        });

        // ── Issue tokens ───────────────────────────────────
        const jti = uuidv4();
        const tokenPayload = { id: user.id, email: user.email, role: user.role, mac, jti };
        const accessToken = signAccessToken(tokenPayload);
        const refreshToken = signRefreshToken({ id: user.id, jti: uuidv4() });

        // ── Store session in Redis ─────────────────────────
        const sessionKey = keys.session(user.id, mac);
        const sessionVal = JSON.stringify({ userId: user.id, mac, jti, role: user.role, deviceId: device.id });
        await redis.setex(sessionKey, SESSION_TTL, sessionVal);

        // ── Log ───────────────────────────────────────────
        await LogModel.create({
            userId: user.id,
            deviceId: device.id,
            action: 'LOGIN',
            ipAddress: clientIp,
            macAddress: mac,
        });

        return res.json({
            success: true,
            message: 'Login successful',
            data: {
                accessToken,
                refreshToken,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    studentId: user.student_id,
                    department: user.department,
                    maxDevices: user.max_devices,
                },
            },
        });
    } catch (err) {
        next(err);
    }
}

// ─────────────────────────────────────────────────
// POST /api/auth/logout
// ─────────────────────────────────────────────────
async function logout(req, res, next) {
    try {
        const { id, mac, jti } = req.user;

        const prevSessionKey = keys.session(id, mac);
        const prevSessionRaw = await redis.get(prevSessionKey);
        if (prevSessionRaw) {
            const prevSession = JSON.parse(prevSessionRaw);
            const pipeline = redis.pipeline();
            if (prevSession.jti) {
                pipeline.setex(keys.blacklist(prevSession.jti), SESSION_TTL, '1');
            }
            pipeline.del(prevSessionKey);
            await pipeline.exec();
        } // ── Firewalld / IPSet Revoke Internet (Non-blocking) ────────────
        const clientIp = getClientIp(req);
        const safeIp = clientIp.replace(/^::ffff:/, '');
        exec(`sudo ipset del auth_users ${safeIp} 2>&1`).then(() => {
            logger.info(`[FIREWALL] ✅ Revoked internet access for ${safeIp}`);
        }).catch(() => { /* already removed or not present — harmless */ });

        await LogModel.create({
            userId: id,
            action: 'LOGOUT',
            ipAddress: getClientIp(req),
            macAddress: mac,
        });

        return res.json({ success: true, message: 'Logged out successfully' });
    } catch (err) {
        next(err);
    }
}

// ─────────────────────────────────────────────────
// POST /api/auth/refresh
// ─────────────────────────────────────────────────
async function refresh(req, res, next) {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) {
            return res.status(400).json({ success: false, message: 'refreshToken required' });
        }

        let decoded;
        try {
            decoded = verifyToken(refreshToken, 'refresh');
        } catch {
            return res.status(401).json({ success: false, message: 'Invalid or expired refresh token' });
        }

        const user = await UserModel.findById(decoded.id);
        if (!user || !user.is_active) {
            return res.status(401).json({ success: false, message: 'User not found or inactive' });
        }

        const mac = getMacFromRequest(req);
        const jti = uuidv4();
        const tokenPayload = { id: user.id, email: user.email, role: user.role, mac, jti };
        const newAccessToken = signAccessToken(tokenPayload);

        // Refresh session TTL
        const sessionKey = keys.session(user.id, mac);
        const sessionVal = JSON.stringify({ userId: user.id, mac, jti, role: user.role });
        await redis.setex(sessionKey, SESSION_TTL, sessionVal);

        return res.json({ success: true, data: { accessToken: newAccessToken } });
    } catch (err) {
        next(err);
    }
}

// ─────────────────────────────────────────────────
// POST /api/auth/forgot-password
// ─────────────────────────────────────────────────
async function forgotPassword(req, res, next) {
    try {
        const { email, studentId } = req.body;
        if (!email || !studentId) {
            return res.status(400).json({ success: false, message: 'Email and Roll Number are required' });
        }

        const user = await UserModel.findByEmail(email.trim());
        if (!user || !user.student_id || user.student_id.trim().toLowerCase() !== studentId.trim().toLowerCase()) {
            return res.status(404).json({ success: false, message: 'No matching user found with those details' });
        }

        // Check if a pending request already exists
        const [existing] = await pool.query(
            'SELECT id FROM password_reset_requests WHERE user_id = ? AND status = "pending"',
            [user.id]
        );

        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: 'A reset request is already pending for this account. Please ask the Admin.' });
        }

        await pool.query(
            'INSERT INTO password_reset_requests (user_id, status) VALUES (?, "pending")',
            [user.id]
        );

        return res.json({ success: true, message: 'Password reset request submitted successfully to the Admin.' });
    } catch (err) {
        next(err);
    }
}

// ─────────────────────────────────────────────────
// GET /api/auth/me
// ─────────────────────────────────────────────────
async function getMe(req, res, next) {
    try {
        const user = await UserModel.findById(req.user.id);
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        return res.json({ success: true, data: user });
    } catch (err) {
        next(err);
    }
}

module.exports = { register, login, logout, refresh, getMe, forgotPassword };
