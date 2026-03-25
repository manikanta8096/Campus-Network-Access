'use strict';

const UserModel = require('../models/user.model');
const DeviceModel = require('../models/device.model');
const LogModel = require('../models/log.model');
const { redis, keys } = require('../config/redis');
const { pool } = require('../config/db');
const bcrypt = require('bcryptjs');

// GET /api/admin/users
async function listUsers(req, res, next) {
    try {
        const page = parseInt(req.query.page || '1', 10);
        const limit = parseInt(req.query.limit || '20', 10);
        const { role } = req.query;
        const users = await UserModel.list({ page, limit, role });
        const total = await UserModel.count(role);
        return res.json({ success: true, data: users, meta: { page, limit, total } });
    } catch (err) { next(err); }
}

// PATCH /api/admin/users/:id/status
async function updateUserStatus(req, res, next) {
    try {
        const userId = parseInt(req.params.id, 10);
        const { isActive } = req.body;
        if (typeof isActive !== 'boolean') {
            return res.status(400).json({ success: false, message: 'isActive (boolean) is required' });
        }
        await UserModel.setActive(userId, isActive);
        if (!isActive) {
            // Remove all Redis sessions for this user's devices
            const devices = await DeviceModel.findByUser(userId);
            for (const d of devices) {
                await redis.del(keys.session(userId, d.mac_address));
            }
        }
        return res.json({ success: true, message: `User ${isActive ? 'activated' : 'deactivated'}` });
    } catch (err) { next(err); }
}

// GET /api/admin/logs
async function listLogs(req, res, next) {
    try {
        const page = parseInt(req.query.page || '1', 10);
        const limit = parseInt(req.query.limit || '50', 10);
        const { action } = req.query;
        const logs = await LogModel.findAll({ page, limit, action });
        return res.json({ success: true, data: logs });
    } catch (err) { next(err); }
}

// GET /api/admin/devices  (all devices across users)
async function listAllDevices(req, res, next) {
    try {
        const { pool } = require('../config/db');
        const [rows] = await pool.query(
            `SELECT d.*, u.name AS user_name, u.email, u.role
       FROM devices d
       JOIN users u ON d.user_id = u.id
       ORDER BY d.registered_at DESC
       LIMIT 200`,
        );
        return res.json({ success: true, data: rows });
    } catch (err) { next(err); }
}

// DELETE /api/admin/sessions/:userId  — force-invalidate all sessions
async function invalidateUserSessions(req, res, next) {
    try {
        const userId = parseInt(req.params.userId, 10);
        const devices = await DeviceModel.findByUser(userId);
        for (const d of devices) {
            await redis.del(keys.session(userId, d.mac_address));
        }
        await LogModel.create({
            userId: req.user.id,
            action: 'ADMIN_SESSION_INVALIDATED',
            details: { targetUserId: userId },
        });
        return res.json({ success: true, message: 'All sessions invalidated for user' });
    } catch (err) { next(err); }
}

// ──────────────────────────────────────────────────
// Password Reset Admin Endpoints
// ──────────────────────────────────────────────────

// GET /api/admin/reset-requests
async function getResetRequests(req, res, next) {
    try {
        const [rows] = await pool.query(
            `SELECT p.id, p.user_id, p.status, p.created_at, u.name, u.email, u.student_id 
             FROM password_reset_requests p 
             JOIN users u ON p.user_id = u.id 
             WHERE p.status = 'pending' 
             ORDER BY p.created_at ASC`
        );
        return res.json({ success: true, data: rows });
    } catch (err) { next(err); }
}

// POST /api/admin/reset-requests/:id/approve
async function approveResetRequest(req, res, next) {
    try {
        const requestId = parseInt(req.params.id, 10);

        // Find request
        const [requests] = await pool.query('SELECT * FROM password_reset_requests WHERE id = ? AND status = "pending"', [requestId]);
        if (requests.length === 0) return res.status(404).json({ success: false, message: 'Request not found or already processed' });
        const request = requests[0];

        // Hash default password
        const newPasswordHash = await bcrypt.hash('Reset@1234', 12);

        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();
            // Update the user password
            await connection.query('UPDATE users SET password_hash = ? WHERE id = ?', [newPasswordHash, request.user_id]);
            // Mark request approved
            await connection.query('UPDATE password_reset_requests SET status = "approved" WHERE id = ?', [requestId]);

            // Invalidate existing sessions in Redis
            const [devices] = await connection.query('SELECT mac_address FROM devices WHERE user_id = ?', [request.user_id]);
            for (const d of devices) {
                await redis.del(keys.session(request.user_id, d.mac_address));
            }

            await connection.commit();
            return res.json({ success: true, message: 'Password reset to Reset@1234 and active sessions revoked.' });
        } catch (txnErr) {
            await connection.rollback();
            throw txnErr;
        } finally {
            connection.release();
        }
    } catch (err) { next(err); }
}

// POST /api/admin/reset-requests/:id/reject
async function rejectResetRequest(req, res, next) {
    try {
        const requestId = parseInt(req.params.id, 10);
        await pool.query('UPDATE password_reset_requests SET status = "rejected" WHERE id = ? AND status = "pending"', [requestId]);
        return res.json({ success: true, message: 'Request rejected' });
    } catch (err) { next(err); }
}

module.exports = {
    listUsers, updateUserStatus, listLogs, listAllDevices, invalidateUserSessions,
    getResetRequests, approveResetRequest, rejectResetRequest
};
