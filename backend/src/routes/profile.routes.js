'use strict';

const router = require('express').Router();
const { getProfile, updateProfile, changePassword, getMyLogs } = require('../controllers/profile.controller');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/', getProfile);
router.put('/', updateProfile);
router.put('/password', changePassword);
router.get('/logs', getMyLogs);

module.exports = router;
