'use strict';

/**
 * Role-Based Access Control middleware.
 * Usage: router.get('/admin', authenticate, requireRole('admin'), handler)
 *
 * @param {...string} roles - Allowed roles
 */
function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Not authenticated' });
        }
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: `Access denied. Required role(s): ${roles.join(', ')}`,
            });
        }
        next();
    };
}

module.exports = { requireRole };
