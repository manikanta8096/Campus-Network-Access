'use strict';

const mysql = require('mysql2/promise');
const logger = require('../utils/logger');

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: '123456789',
    database: process.env.DB_NAME || 'campus_wifi',
    waitForConnections: true,
    connectionLimit: 50, // Scaled for peak burst traffic
    queueLimit: 0,
    timezone: '+00:00',
    charset: 'utf8mb4',
});

async function testDBConnection() {
    const conn = await pool.getConnection();
    logger.info('✅ MySQL connected successfully');
    conn.release();
}

module.exports = { pool, testDBConnection };
