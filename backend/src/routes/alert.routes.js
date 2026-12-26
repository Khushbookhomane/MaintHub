const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const memoryStore = require('../config/memoryStore');
const Alert = require('../models/Alert');
const { isConnected } = require('../config/db');
const { requireRole } = require('../middleware/rbac');

async function persistAlertUpdate(alert, paramId, fields) {
  if (!isConnected()) return;
  if (mongoose.isValidObjectId(paramId)) {
    const updated = await Alert.findByIdAndUpdate(paramId, { $set: fields }, { returnDocument: 'after' });
    if (updated) return;
  }
  await Alert.findOneAndUpdate(
    { machineId: alert.machineId, type: alert.type, message: alert.message },
    { $set: fields },
    { sort: { createdAt: -1 }, returnDocument: 'after' }
  );
}

// @route   GET /api/alerts
// @desc    Get alerts with severity and resolution filters
router.get('/', (req, res) => {
  try {
    const { severity, resolved, machineId } = req.query;
    let alerts = [...memoryStore.alerts];

    if (severity && severity !== 'ALL') {
      alerts = alerts.filter(a => a.severity.toLowerCase() === severity.toLowerCase());
    }
    if (resolved !== undefined) {
      const isResolved = resolved === 'true';
      alerts = alerts.filter(a => a.resolved === isResolved);
    }
    if (machineId && machineId !== 'ALL') {
      alerts = alerts.filter(a => a.machineId === machineId);
    }

    res.json({
      success: true,
      count: alerts.length,
      alerts
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/alerts/:id/acknowledge
// @desc    Acknowledge an alert
router.put('/:id/acknowledge', requireRole(['Owner', 'Administrator', 'Maintenance Manager', 'Technician']), async (req, res) => {
  try {
    let alert = memoryStore.alerts.find(a => a.id === req.params.id || String(a._id) === req.params.id);
    if (!alert && isConnected() && mongoose.isValidObjectId(req.params.id)) {
      const dbAlert = await Alert.findById(req.params.id).lean();
      if (dbAlert) {
        alert = { ...dbAlert, id: String(dbAlert._id) };
        memoryStore.alerts.unshift(alert);
      }
    }
    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    alert.acknowledged = true;
    alert.acknowledgedBy = (req.user && req.user.name) || 'Logged User';
    alert.acknowledgedAt = new Date().toISOString();

    await persistAlertUpdate(alert, req.params.id, {
      acknowledged: true,
      acknowledgedBy: alert.acknowledgedBy,
      acknowledgedAt: alert.acknowledgedAt
    });

    res.json({ success: true, message: 'Alert acknowledged', alert });
  } catch (error) {
    console.error('[ALERTS] Failed to acknowledge alert:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/alerts/:id/resolve
// @desc    Resolve an alert
router.put('/:id/resolve', requireRole(['Owner', 'Administrator', 'Maintenance Manager', 'Technician']), async (req, res) => {
  try {
    let alert = memoryStore.alerts.find(a => a.id === req.params.id || String(a._id) === req.params.id);
    if (!alert && isConnected() && mongoose.isValidObjectId(req.params.id)) {
      const dbAlert = await Alert.findById(req.params.id).lean();
      if (dbAlert) {
        alert = { ...dbAlert, id: String(dbAlert._id) };
        memoryStore.alerts.unshift(alert);
      }
    }
    if (!alert) {
      return res.status(404).json({ success: false, message: 'Alert not found' });
    }

    alert.resolved = true;
    alert.resolvedAt = new Date().toISOString();

    await persistAlertUpdate(alert, req.params.id, {
      resolved: true,
      resolvedAt: alert.resolvedAt
    });

    res.json({ success: true, message: 'Alert marked as resolved', alert });
  } catch (error) {
    console.error('[ALERTS] Failed to resolve alert:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
