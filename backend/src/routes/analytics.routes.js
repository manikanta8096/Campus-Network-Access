'use strict';
const router = require('express').Router();
const analyticsController = require('../controllers/analytics.controller');

router.get('/overview', analyticsController.getOverview);
router.get('/activity', analyticsController.getActivity);
router.get('/users', analyticsController.getTopUsers);

module.exports = router;
