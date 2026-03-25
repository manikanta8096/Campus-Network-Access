'use strict';

const bcrypt = require('bcryptjs');
const UserModel = require('../models/user.model');
const LogModel = require('../models/log.model');

// GET /api/profile
async function getProfile(req, res, next) {
    try {
        const user = await UserModel.findById(req.user.id);
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        return res.json({ success: true, data: user });
    } catch (err) { next(err); }
}

// PUT /api/profile
async function updateProfile(req, res, next) {
    try {
        const { name, department, studentId } = req.body;
        if (!name) return res.status(400).json({ success: false, message: 'name is required' });
        await UserModel.update(req.user.id, { name, department, studentId });
        const updated = await UserModel.findById(req.user.id);
        return res.json({ success: true, message: 'Profile updated', data: updated });
    } catch (err) { next(err); }
}

// PUT /api/profile/password
async function changePassword(req, res, next) {
    try {
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword) {
            return res.status(400).json({ success: false, message: 'currentPassword and newPassword required' });
        }

        const fullUser = await (async () => {
            const [rows] = await require('../config/db').pool.query(
                'SELECT * FROM users WHERE id = ? LIMIT 1', [req.user.id],
            );
            return rows[0];
        })();

        const match = await bcrypt.compare(currentPassword, fullUser.password_hash);
        if (!match) return res.status(400).json({ success: false, message: 'Current password is incorrect' });

        const newHash = await bcrypt.hash(newPassword, 12);
        await UserModel.updatePassword(req.user.id, newHash);

        await LogModel.create({
            userId: req.user.id,
            action: 'PASSWORD_CHANGED',
            ipAddress: req.ip,
        });

        return res.json({ success: true, message: 'Password changed successfully' });
    } catch (err) { next(err); }
}

// GET /api/profile/logs
async function getMyLogs(req, res, next) {
    try {
        const page = parseInt(req.query.page || '1', 10);
        const limit = parseInt(req.query.limit || '20', 10);
        const logs = await LogModel.findByUser(req.user.id, { page, limit });
        return res.json({ success: true, data: logs });
    } catch (err) { next(err); }
}

module.exports = { getProfile, updateProfile, changePassword, getMyLogs };
