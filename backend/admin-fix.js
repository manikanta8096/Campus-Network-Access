const bcrypt = require('bcryptjs');
const { pool } = require('./src/config/db');

async function fix() {
    try {
        const hash = await bcrypt.hash('Test@1234', 12);
        await pool.query('UPDATE users SET password_hash = ? WHERE role = ?', [hash, 'admin']);
        console.log('Fixed admin hash');
    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}
fix();
