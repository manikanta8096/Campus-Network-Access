'use strict';

const { pool } = require('../config/db');

const LogModel = {
    async create({ userId, deviceId, action, ipAddress, macAddress, details }) {
        const [result] = await pool.query(
            `INSERT INTO logs (user_id, device_id, action, ip_address, mac_address, details)
       VALUES (?, ?, ?, ?, ?, ?)`,
            [
                userId || null,
                deviceId || null,
                action,
                ipAddress || null,
                macAddress || null,
                details ? JSON.stringify(details) : null,
            ],
        );
        return result.insertId;
    },

    async findByUser(userId, { page = 1, limit = 50 } = {}) {
        const offset = (page - 1) * limit;
        const [rows] = await pool.query(
            `SELECT l.*, d.device_name FROM logs l
       LEFT JOIN devices d ON l.device_id = d.id
       WHERE l.user_id = ?
       ORDER BY l.created_at DESC
       LIMIT ? OFFSET ?`,
            [userId, limit, offset],
        );
        return rows;
    },

    async findAll({ page = 1, limit = 50, action } = {}) {
        const offset = (page - 1) * limit;
        const params = [];
        let q = `SELECT l.*, u.name AS user_name, u.email, d.device_name
             FROM logs l
             LEFT JOIN users   u ON l.user_id   = u.id
             LEFT JOIN devices d ON l.device_id = d.id`;
        if (action) { q += ' WHERE l.action = ?'; params.push(action); }
        q += ' ORDER BY l.created_at DESC LIMIT ? OFFSET ?';
        params.push(limit, offset);
        const [rows] = await pool.query(q, params);
        return rows;
    },
};

module.exports = LogModel;
