const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const memoryStore = require('../config/memoryStore');
const MaintenanceLog = require('../models/MaintenanceLog');
const { isConnected } = require('../config/db');
const { requireRole } = require('../middleware/rbac');

// @route   GET /api/maintenance
// @desc    Get all maintenance work orders & history
router.get('/', (req, res) => {
  try {
    const { status, priority, machineId } = req.query;
    let logs = [...memoryStore.maintenanceLogs];

    if (status && status !== 'ALL') {
      logs = logs.filter(l => l.status.toLowerCase() === status.toLowerCase());
    }
    if (priority && priority !== 'ALL') {
      logs = logs.filter(l => l.priority.toLowerCase() === priority.toLowerCase());
    }
    if (machineId && machineId !== 'ALL') {
      logs = logs.filter(l => l.machineId === machineId);
    }

    res.json({
      success: true,
      count: logs.length,
      workOrders: logs
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/maintenance
// @desc    Create new maintenance work order
router.post('/', requireRole(['Owner', 'Administrator', 'Maintenance Manager', 'Technician']), async (req, res) => {
  try {
    const { machineId, title, description, priority, assignedTo, dueDate, cost, images } = req.body;

    if (!machineId || !title || !assignedTo) {
      return res.status(400).json({ success: false, message: 'Machine ID, Title and Assigned Technician are required' });
    }

    const ticketId = `WO-${Math.floor(1000 + Math.random() * 9000)}`;

    const newWorkOrder = {
      id: `WO_${Date.now()}`,
      ticketId,
      machineId,
      title,
      description: description || '',
      priority: priority || 'Medium',
      assignedTo,
      dueDate: dueDate || new Date(Date.now() + 86400000 * 3).toISOString(),
      status: 'Pending',
      cost: parseFloat(cost || 0),
      images: images || [],
      serviceReport: '',
      createdAt: new Date().toISOString()
    };

    if (isConnected()) {
      const created = await MaintenanceLog.create(newWorkOrder);
      newWorkOrder._id = created._id;
    }

    memoryStore.maintenanceLogs.unshift(newWorkOrder);

    res.status(201).json({
      success: true,
      message: 'Maintenance task created successfully',
      workOrder: newWorkOrder
    });
  } catch (error) {
    console.error('[MAINTENANCE] Failed to create work order:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/maintenance/:id
// @desc    Update status, cost, technician, or service report
router.put('/:id', requireRole(['Owner', 'Administrator', 'Maintenance Manager', 'Technician']), async (req, res) => {
  try {
    const log = memoryStore.maintenanceLogs.find(
      l => l.id === req.params.id || l.ticketId === req.params.id || String(l._id) === req.params.id
    );
    if (!log) {
      return res.status(404).json({ success: false, message: 'Maintenance record not found' });
    }

    const allowedFields = ['title', 'description', 'priority', 'assignedTo', 'dueDate', 'status', 'cost', 'images', 'serviceReport'];
    const updates = {};
    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    Object.assign(log, updates);

    if (updates.status === 'Completed' && !log.resolvedAt) {
      log.resolvedAt = new Date().toISOString();
      updates.resolvedAt = log.resolvedAt;
    }

    if (isConnected()) {
      const query = mongoose.isValidObjectId(req.params.id)
        ? { $or: [{ ticketId: log.ticketId }, { _id: req.params.id }] }
        : { ticketId: log.ticketId };
      await MaintenanceLog.findOneAndUpdate(query, { $set: updates }, { returnDocument: 'after' });
    }

    res.json({
      success: true,
      message: 'Maintenance record updated successfully',
      workOrder: log
    });
  } catch (error) {
    console.error('[MAINTENANCE] Failed to update work order:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
