'use strict';
const { pool } = require('../config/db');

const AnalyticsModel = {
    async logDomain(userId, domain) {
        const [result] = await pool.query(
            'INSERT INTO analytics_logs (user_id, domain) VALUES (?, ?)',
            [userId, domain]
        );
        return result.insertId;
    },

    async getOverview() {
        const [[queries]] = await pool.query('SELECT COUNT(*) as total FROM analytics_logs WHERE created_at >= CURDATE()');
        const [[users]] = await pool.query('SELECT COUNT(DISTINCT user_id) as active_users FROM analytics_logs WHERE created_at >= CURDATE()');
        const [domains] = await pool.query('SELECT domain, COUNT(*) as hits FROM analytics_logs WHERE created_at >= CURDATE() GROUP BY domain ORDER BY hits DESC LIMIT 5');

        return {
            totalQueries: queries.total,
            activeUsers: users.active_users,
            topDomains: domains
        };
    },

    async getActivityOutline() {
        // Group by hour for today
        const [rows] = await pool.query(`
            SELECT HOUR(created_at) as hour, COUNT(*) as queries 
            FROM analytics_logs 
            WHERE created_at >= CURDATE() 
            GROUP BY HOUR(created_at) 
            ORDER BY hour ASC
        `);
        return rows;
    },

    async getTopUsers() {
        const [rows] = await pool.query(`
            SELECT u.id, u.name, u.email, COUNT(a.id) as total_queries 
            FROM analytics_logs a
            JOIN users u ON a.user_id = u.id
            GROUP BY u.id
            ORDER BY total_queries DESC
            LIMIT 10
        `);
        return rows;
    }
};

module.exports = AnalyticsModel;
