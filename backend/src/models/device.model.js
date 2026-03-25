'use strict';

const { pool } = require('../config/db');

const DeviceModel = {
    async findByMac(mac) {
        const [rows] = await pool.query(
            'SELECT * FROM devices WHERE mac_address = ? LIMIT 1',
            [mac],
        );
        return rows[0] || null;
    },

    async findByUser(userId) {
        const [rows] = await pool.query(
            'SELECT * FROM devices WHERE user_id = ? ORDER BY registered_at DESC',
            [userId],
        );
        return rows;
    },

    async findById(id) {
        const [rows] = await pool.query(
            'SELECT * FROM devices WHERE id = ? LIMIT 1',
            [id],
        );
        return rows[0] || null;
    },

    async countByUser(userId) {
        const [[{ total }]] = await pool.query(
            'SELECT COUNT(*) AS total FROM devices WHERE user_id = ? AND is_active = 1',
            [userId],
        );
        return total;
    },

    async create({ userId, macAddress, deviceName, ipAddress }) {
        const [result] = await pool.query(
            `INSERT INTO devices (user_id, mac_address, device_name, ip_address)
       VALUES (?, ?, ?, ?)`,
            [userId, macAddress, deviceName || null, ipAddress || null],
        );
        return result.insertId;
    },

    async updateLastSeen(id, ipAddress) {
        await pool.query(
            'UPDATE devices SET last_seen = NOW(), ip_address = ? WHERE id = ?',
            [ipAddress, id],
        );
    },

    async deactivateByUser(userId) {
        await pool.query(
            'UPDATE devices SET is_active = 0 WHERE user_id = ?',
            [userId],
        );
    },

    async deactivate(id) {
        await pool.query(
            'UPDATE devices SET is_active = 0 WHERE id = ?',
            [id],
        );
    },

    async remove(id) {
        const [result] = await pool.query(
            'DELETE FROM devices WHERE id = ?',
            [id],
        );
        return result.affectedRows;
    },
};

module.exports = DeviceModel;
