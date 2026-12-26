const express = require('express');
const router = express.Router();
const memoryStore = require('../config/memoryStore');
const Report = require('../models/Report');
const { isConnected } = require('../config/db');

const VALID_REPORT_TYPES = ['Daily', 'Weekly', 'Monthly', 'Machine Health', 'Maintenance', 'Failure Diagnostics'];
const VALID_FORMATS = ['PDF', 'CSV', 'JSON', 'EXCEL'];

function mapMachineSnapshot(m) {
  const lr = m.lastReading || {};
  return {
    id: m.machineId,
    name: m.name,
    type: m.type,
    department: m.department,
    healthScore: m.healthScore,
    status: m.status,
    prediction: m.prediction,
    rulHours: m.rulHours,
    temp: lr.temperature ?? null,
    humidity: lr.humidity ?? null,
    rpm: lr.rpm ?? 0,
    vibRms: lr.vibrationRms ?? lr.vibration_rms ?? null
  };
}

// @route   POST /api/reports/generate
// @desc    Generate a report snapshot and persist to MongoDB
router.post('/generate', async (req, res) => {
  try {
    const rawType = req.body?.type || 'Daily';
    const rawFormat = String(req.body?.format || 'PDF').toUpperCase();
    const rawMachineId = req.body?.machineId || 'ALL';

    const type = VALID_REPORT_TYPES.includes(rawType) ? rawType : 'Daily';
    const format = VALID_FORMATS.includes(rawFormat) ? rawFormat : 'PDF';
    const machineId = rawMachineId === 'ALL' ? 'ALL' : String(rawMachineId).trim().toUpperCase();

    const scopedMachines = machineId === 'ALL'
      ? memoryStore.machines
      : memoryStore.machines.filter(m => m.machineId === machineId);

    if (machineId !== 'ALL' && scopedMachines.length === 0) {
      return res.status(404).json({ success: false, message: `Machine '${machineId}' not found for report` });
    }

    const scopedAlerts = machineId === 'ALL'
      ? memoryStore.alerts
      : memoryStore.alerts.filter(a => a.machineId === machineId);

    const scopedLogs = machineId === 'ALL'
      ? memoryStore.maintenanceLogs
      : memoryStore.maintenanceLogs.filter(w => w.machineId === machineId);

    const totalMachines = scopedMachines.length;
    const avgHealthScore = totalMachines > 0
      ? Math.round(scopedMachines.reduce((acc, m) => acc + (m.healthScore || 0), 0) / totalMachines)
      : 0;

    const criticalIncidents = scopedAlerts.filter(a => a.severity === 'Critical' || a.severity === 'Emergency').length;
    const completedTasks = scopedLogs.filter(w => w.status === 'Completed').length;
    const totalCost = scopedLogs.reduce((acc, w) => acc + (Number(w.cost) || 0), 0);

    const reportId = `RPT-${Date.now().toString().slice(-6)}`;

    const reportData = {
      id: reportId,
      reportId,
      type,
      downloadFormat: format,
      generatedAt: new Date().toISOString(),
      generatedBy: (req.user && req.user.name) || 'Plant Administrator',
      machineId,
      summary: {
        totalMachines,
        averageHealthScore: avgHealthScore,
        criticalIncidents,
        completedTasks,
        totalMaintenanceCost: Number(totalCost)
      },
      machines: scopedMachines.map(mapMachineSnapshot),
      recentAlerts: scopedAlerts.slice(0, 10),
      recentWorkOrders: scopedLogs.slice(0, 10)
    };

    if (isConnected()) {
      await Report.create({
        reportId,
        type,
        generatedBy: reportData.generatedBy,
        machineId,
        summary: reportData.summary,
        downloadFormat: format,
        dataSnapshot: reportData
      });
    }

    memoryStore.reports.unshift(reportData);

    res.status(201).json({
      success: true,
      message: 'Report generated successfully',
      report: reportData
    });
  } catch (error) {
    console.error('[REPORTS] Failed to generate/persist report:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/reports/history
// @desc    Get list of generated reports
router.get('/history', async (req, res) => {
  try {
    if (isConnected()) {
      const dbReports = await Report.find({}).sort({ createdAt: -1 }).limit(100).lean();
      memoryStore.reports = dbReports.map((r) => (
        r.dataSnapshot && typeof r.dataSnapshot === 'object' && r.dataSnapshot.reportId
          ? { ...r.dataSnapshot, downloadFormat: r.downloadFormat || r.dataSnapshot.downloadFormat || 'PDF' }
          : { ...r, id: r.reportId || String(r._id) }
      ));
    }
    res.json({
      success: true,
      count: memoryStore.reports.length,
      reports: memoryStore.reports
    });
  } catch (error) {
    console.error('[REPORTS] Failed to load report history:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/reports/:id
// @desc    Get a single report snapshot
router.get('/:id', async (req, res) => {
  try {
    let report = memoryStore.reports.find(r => r.reportId === req.params.id || r.id === req.params.id);
    if (!report && isConnected()) {
      const dbReport = await Report.findOne({ reportId: req.params.id }).lean();
      if (dbReport) {
        report = dbReport.dataSnapshot || { ...dbReport, id: dbReport.reportId };
      }
    }
    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }
    res.json({ success: true, report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   DELETE /api/reports/:id
// @desc    Delete a report snapshot
router.delete('/:id', async (req, res) => {
  try {
    const id = req.params.id;
    memoryStore.reports = memoryStore.reports.filter(r => r.reportId !== id && r.id !== id);
    if (isConnected()) {
      await Report.deleteOne({ reportId: id });
    }
    res.json({ success: true, message: 'Report deleted successfully' });
  } catch (error) {
    console.error('[REPORTS] Failed to delete report:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
