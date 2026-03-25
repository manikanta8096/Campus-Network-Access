'use strict';

const router = require('express').Router();
const { listDevices, registerDevice, removeDevice } = require('../controllers/device.controller');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);

router.get('/', listDevices);
router.post('/', registerDevice);
router.delete('/:id', removeDevice);

module.exports = router;
