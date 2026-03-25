'use strict';

const { pool } = require('../config/db');

const UserModel = {
    async findByEmail(email) {
        const [rows] = await pool.query(
            'SELECT * FROM users WHERE email = ? LIMIT 1',
            [email],
        );
        return rows[0] || null;
    },

    async findById(id) {
        const [rows] = await pool.query(
            'SELECT id, name, email, role, student_id, department, max_devices, is_active, created_at, updated_at FROM users WHERE id = ? LIMIT 1',
            [id],
        );
        return rows[0] || null;
    },

    async create({ name, email, passwordHash, role, studentId, department, maxDevices }) {
        const [result] = await pool.query(
            `INSERT INTO users (name, email, password_hash, role, student_id, department, max_devices)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [name, email, passwordHash, role, studentId || null, department || null, maxDevices],
        );
        return result.insertId;
    },

    async update(id, { name, department, studentId }) {
        const [result] = await pool.query(
            `UPDATE users SET name = ?, department = ?, student_id = ? WHERE id = ?`,
            [name, department || null, studentId || null, id],
        );
        return result.affectedRows;
    },

    async updatePassword(id, passwordHash) {
        const [result] = await pool.query(
            'UPDATE users SET password_hash = ? WHERE id = ?',
            [passwordHash, id],
        );
        return result.affectedRows;
    },

    async setActive(id, isActive) {
        const [result] = await pool.query(
            'UPDATE users SET is_active = ? WHERE id = ?',
            [isActive ? 1 : 0, id],
        );
        return result.affectedRows;
    },

    async list({ page = 1, limit = 20, role } = {}) {
        const offset = (page - 1) * limit;
        let query = 'SELECT id, name, email, role, student_id, department, max_devices, is_active, created_at FROM users';
        const params = [];
        if (role) { query += ' WHERE role = ?'; params.push(role); }
        query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
        params.push(limit, offset);
        const [rows] = await pool.query(query, params);
        return rows;
    },

    async count(role) {
        const params = [];
        let q = 'SELECT COUNT(*) AS total FROM users';
        if (role) { q += ' WHERE role = ?'; params.push(role); }
        const [[{ total }]] = await pool.query(q, params);
        return total;
    },
};

module.exports = UserModel;
