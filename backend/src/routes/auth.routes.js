'use strict';

const router = require('express').Router();
const { register, login, logout, refresh, getMe, forgotPassword } = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

// Public
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/refresh', authLimiter, refresh);
router.post('/forgot-password', authLimiter, forgotPassword);

// Protected
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getMe);

module.exports = router;
