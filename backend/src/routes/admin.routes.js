'use strict';

const router = require('express').Router();
const {
    listUsers, updateUserStatus, listLogs, listAllDevices, invalidateUserSessions,
    getResetRequests, approveResetRequest, rejectResetRequest
} = require('../controllers/admin.controller');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const analyticsRoutes = require('./analytics.routes');

router.use(authenticate, requireRole('admin', 'faculty'));

router.get('/users', requireRole('admin'), listUsers);
router.patch('/users/:id/status', requireRole('admin'), updateUserStatus);
router.get('/logs', listLogs);
router.get('/devices', listAllDevices);
router.delete('/sessions/:userId', requireRole('admin'), invalidateUserSessions);

router.get('/reset-requests', requireRole('admin'), getResetRequests);
router.post('/reset-requests/:id/approve', requireRole('admin'), approveResetRequest);
router.post('/reset-requests/:id/reject', requireRole('admin'), rejectResetRequest);

// Mount analytics dashboard routes
router.use('/analytics', analyticsRoutes);

module.exports = router;
