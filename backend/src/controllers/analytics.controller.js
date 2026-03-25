'use strict';
const AnalyticsModel = require('../models/analytics.model');

async function getOverview(req, res, next) {
    try {
        const data = await AnalyticsModel.getOverview();
        res.json({ success: true, data });
    } catch (err) {
        next(err);
    }
}

async function getActivity(req, res, next) {
    try {
        const data = await AnalyticsModel.getActivityOutline();
        res.json({ success: true, data });
    } catch (err) {
        next(err);
    }
}

async function getTopUsers(req, res, next) {
    try {
        const data = await AnalyticsModel.getTopUsers();
        res.json({ success: true, data });
    } catch (err) {
        next(err);
    }
}

module.exports = { getOverview, getActivity, getTopUsers };
