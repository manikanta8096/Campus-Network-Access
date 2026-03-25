'use strict';

const DeviceModel = require('../models/device.model');
const UserModel = require('../models/user.model');
const LogModel = require('../models/log.model');
const { redis, keys } = require('../config/redis');

function getClientIp(req) {
    return req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket?.remoteAddress || req.ip;
}

// GET /api/devices
async function listDevices(req, res, next) {
    try {
        const devices = await DeviceModel.findByUser(req.user.id);
        return res.json({ success: true, data: devices });
    } catch (err) { next(err); }
}

// POST /api/devices
async function registerDevice(req, res, next) {
    try {
        const { macAddress, deviceName } = req.body;
        if (!macAddress) {
            return res.status(400).json({ success: false, message: 'macAddress is required' });
        }

        const user = await UserModel.findById(req.user.id);
        const deviceCount = await DeviceModel.countByUser(req.user.id);

        if (deviceCount >= user.max_devices) {
            return res.status(403).json({
                success: false,
                message: `Device limit (${user.max_devices}) reached. Remove a device first.`,
            });
        }

        const existing = await DeviceModel.findByMac(macAddress);
        if (existing) {
            return res.status(409).json({ success: false, message: 'This MAC address is already registered' });
        }

        const deviceId = await DeviceModel.create({
            userId: req.user.id,
            macAddress: macAddress.toUpperCase(),
            deviceName: deviceName || null,
            ipAddress: getClientIp(req),
        });

        // Cache in Redis
        await redis.setex(keys.device(macAddress), 3600, String(req.user.id));

        await LogModel.create({
            userId: req.user.id,
            deviceId,
            action: 'DEVICE_ADDED',
            ipAddress: getClientIp(req),
            macAddress: macAddress.toUpperCase(),
            details: { device_name: deviceName },
        });

        const device = await DeviceModel.findById(deviceId);
        return res.status(201).json({ success: true, message: 'Device registered', data: device });
    } catch (err) { next(err); }
}

// DELETE /api/devices/:id
async function removeDevice(req, res, next) {
    try {
        const deviceId = parseInt(req.params.id, 10);
        const device = await DeviceModel.findById(deviceId);

        if (!device) {
            return res.status(404).json({ success: false, message: 'Device not found' });
        }
        if (device.user_id !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ success: false, message: 'Cannot remove another user\'s device' });
        }

        // Invalidate Redis session for this device MAC
        const sessionKey = keys.session(device.user_id, device.mac_address);
        await redis.del(sessionKey);
        await redis.del(keys.device(device.mac_address));

        await LogModel.create({
            userId: req.user.id,
            deviceId,
            action: 'DEVICE_REMOVED',
            ipAddress: getClientIp(req),
            macAddress: device.mac_address,
        });

        await DeviceModel.remove(deviceId);

        return res.json({ success: true, message: 'Device removed and session invalidated' });
    } catch (err) { next(err); }
}

module.exports = { listDevices, registerDevice, removeDevice };
