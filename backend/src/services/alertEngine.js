/**
 * MAINTHUB Alert Engine
 * Evaluates real-time sensor streams and generates automated alerts
 */

const Alert = require('../models/Alert');
const memoryStore = require('../config/memoryStore');
const { isConnected } = require('../config/db');

async function evaluateSensorAlerts(reading, machine, io) {
  const alertsToTrigger = [];
  const tempWarn = parseFloat(process.env.TEMP_WARNING_THRESHOLD || 60);
  const tempCrit = parseFloat(process.env.TEMP_CRITICAL_THRESHOLD || 75);
  const vibWarn = parseFloat(process.env.ISO_VIB_WARNING_MAX || 4.5);
  const vibCrit = parseFloat(process.env.ISO_VIB_CRITICAL_MAX || 7.1);

  const hasRms = typeof reading.vibration_rms === 'number' && Number.isFinite(reading.vibration_rms);
  const vibRms = hasRms
    ? reading.vibration_rms
    : Math.sqrt(
        Math.pow(reading.vibration_x || 0, 2) +
        Math.pow(reading.vibration_y || 0, 2) +
        Math.pow(reading.vibration_z || 0, 2)
      );

  // 1. High Temperature Alert
  if (typeof reading.temperature === 'number' && Number.isFinite(reading.temperature)) {
    if (reading.temperature >= tempCrit) {
      alertsToTrigger.push({
        machineId: reading.machine_id,
        type: 'TEMPERATURE_HIGH',
        severity: 'Critical',
        message: `Critical temperature surge: ${reading.temperature}°C (Limit: ${tempCrit}°C)`,
        value: reading.temperature,
        threshold: tempCrit
      });
    } else if (reading.temperature >= tempWarn) {
      alertsToTrigger.push({
        machineId: reading.machine_id,
        type: 'TEMPERATURE_HIGH',
        severity: 'Warning',
        message: `Elevated operating temperature: ${reading.temperature}°C (Warning: ${tempWarn}°C)`,
        value: reading.temperature,
        threshold: tempWarn
      });
    }
  }

  // 2. High Vibration Alert
  if (vibRms >= vibCrit) {
    alertsToTrigger.push({
      machineId: reading.machine_id,
      type: 'VIBRATION_EXCEEDED',
      severity: 'Emergency',
      message: `Extreme vibration RMS: ${vibRms.toFixed(2)} mm/s (ISO Zone D Catastrophic Risk)`,
      value: parseFloat(vibRms.toFixed(2)),
      threshold: vibCrit
    });
  } else if (vibRms >= vibWarn) {
    alertsToTrigger.push({
      machineId: reading.machine_id,
      type: 'VIBRATION_EXCEEDED',
      severity: 'Warning',
      message: `Vibration velocity elevated: ${vibRms.toFixed(2)} mm/s (ISO Zone C Unsatisfactory)`,
      value: parseFloat(vibRms.toFixed(2)),
      threshold: vibWarn
    });
  }

  // 3. RPM Sudden Drop Alert
  const targetRpm = (machine && machine.specs && machine.specs.maxRpm) || 1500;
  if (reading.rpm > 0 && reading.rpm < targetRpm * 0.65) {
    alertsToTrigger.push({
      machineId: reading.machine_id,
      type: 'RPM_DROP',
      severity: 'Warning',
      message: `RPM dropped by >35% to ${reading.rpm} RPM (Rated: ${targetRpm} RPM)`,
      value: reading.rpm,
      threshold: Math.round(targetRpm * 0.65)
    });
  }

  // Save alerts and emit real-time notifications
  for (const alertData of alertsToTrigger) {
    // Avoid spamming duplicate unresolved alerts within 5 minutes
    const existing = memoryStore.alerts.find(
      a => a.machineId === alertData.machineId && 
           a.type === alertData.type && 
           !a.resolved &&
           (Date.now() - new Date(a.createdAt).getTime()) < 300000
    );

    if (!existing) {
      const newAlert = {
        id: `ALT_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        ...alertData,
        acknowledged: false,
        resolved: false,
        createdAt: new Date().toISOString()
      };

      if (isConnected()) {
        try {
          const created = await Alert.create(alertData);
          newAlert._id = created._id;
          newAlert.id = String(created._id);
          newAlert.createdAt = created.createdAt ? created.createdAt.toISOString() : newAlert.createdAt;
        } catch (e) {
          console.error('[ALERT ENGINE] Failed to persist alert to MongoDB:', e.message);
        }
      }

      memoryStore.alerts.unshift(newAlert);

      // Real-time broadcast via WebSocket
      if (io) {
        io.emit('alert:new', newAlert);
      }
    }
  }
}

module.exports = { evaluateSensorAlerts };
