const express = require('express');
const router = express.Router();
const memoryStore = require('../config/memoryStore');
const SensorReading = require('../models/SensorReading');
const Machine = require('../models/Machine');
const { isConnected } = require('../config/db');
const { runAiDiagnostics } = require('../services/aiDiagnostics');
const { evaluateSensorAlerts } = require('../services/alertEngine');

const isFiniteNumber = (val) => typeof val === 'number' && Number.isFinite(val);
const isFiniteOrNull = (val) => val === null || isFiniteNumber(val);

function validateIngestPayload(body) {
  if (!body || typeof body !== 'object') {
    return { valid: false, message: 'Request body must be a JSON object' };
  }

  const rawMachineId = body.machine_id;
  if (typeof rawMachineId !== 'string' || !rawMachineId.trim()) {
    return { valid: false, message: 'machine_id is required in telemetry packet' };
  }

  const {
    temperature,
    humidity,
    rpm,
    vibration_x,
    vibration_y,
    vibration_z,
    vibration_rms,
    hall_value,
    magnet_detected,
    timestamp
  } = body;

  if (!isFiniteNumber(rpm) || rpm < 0) {
    return { valid: false, message: 'rpm must be a valid non-negative number' };
  }

  if (
    !isFiniteOrNull(temperature) ||
    !isFiniteOrNull(humidity) ||
    !isFiniteOrNull(vibration_x) ||
    !isFiniteOrNull(vibration_y) ||
    !isFiniteOrNull(vibration_z)
  ) {
    return { valid: false, message: 'Sensor values (temperature, humidity, vibration_x/y/z) must be finite numbers or null' };
  }

  if (vibration_rms !== undefined && !isFiniteOrNull(vibration_rms)) {
    return { valid: false, message: 'vibration_rms must be a finite number or null' };
  }

  if (hall_value !== undefined && !isFiniteOrNull(hall_value)) {
    return { valid: false, message: 'hall_value must be a finite number or null' };
  }

  if (magnet_detected !== undefined && typeof magnet_detected !== 'boolean') {
    return { valid: false, message: 'magnet_detected must be a boolean' };
  }

  if (typeof timestamp !== 'string' || !timestamp.trim() || Number.isNaN(Date.parse(timestamp))) {
    return { valid: false, message: 'timestamp must be a valid ISO-8601 date string' };
  }

  return { valid: true };
}

// @route   POST /api/sensors/ingest
// @desc    Receive incoming BLE JSON packet, validate, run AI diagnostics, persist, and broadcast
router.post('/ingest', async (req, res) => {
  try {
    const validation = validateIngestPayload(req.body);
    if (!validation.valid) {
      return res.status(400).json({ success: false, message: validation.message });
    }

    const machine_id = req.body.machine_id.trim().toUpperCase();
    const {
      device_id,
      temperature,
      humidity,
      rpm,
      vibration_x,
      vibration_y,
      vibration_z,
      vibration_rms,
      hall_value,
      magnet_detected,
      timestamp
    } = req.body;

    // Verify Machine ID exists in memoryStore or MongoDB
    let machine = memoryStore.machines.find(m => m.machineId === machine_id);
    if (!machine && isConnected()) {
      const dbMachine = await Machine.findOne({ machineId: machine_id }).lean();
      if (dbMachine) {
        machine = dbMachine;
        memoryStore.machines.push(machine);
      }
    }

    if (!machine) {
      return res.status(404).json({
        success: false,
        message: `Machine '${machine_id}' not found. Register the machine before ingesting telemetry.`
      });
    }

    const targetRpm = (machine.specs && machine.specs.maxRpm) || 1500;
    const isoTimestamp = new Date(timestamp).toISOString();

    // Run AI Diagnostics on validated real telemetry
    const aiResult = runAiDiagnostics({
      temperature,
      humidity,
      rpm: Math.round(rpm),
      vibration_x,
      vibration_y,
      vibration_z,
      vibration_rms,
      targetRpm
    });

    const reading = {
      id: `reading_${machine_id}_${Date.now()}`,
      machine_id,
      device_id: typeof device_id === 'string' ? device_id.trim() : '',
      temperature,
      humidity,
      rpm: Math.round(rpm),
      vibration_x,
      vibration_y,
      vibration_z,
      vibration_rms: aiResult.breakdown.vibration.rms,
      hall_value: hall_value !== undefined ? hall_value : null,
      magnet_detected: Boolean(magnet_detected),
      health_score: aiResult.healthScore,
      prediction: aiResult.predictionType,
      status: aiResult.status,
      timestamp: isoTimestamp
    };

    // Persist to MongoDB when connected (do not swallow database errors)
    let persistedToMongo = false;
    if (isConnected()) {
      try {
        await SensorReading.create(reading);
        await Machine.findOneAndUpdate(
          { machineId: machine_id },
          {
            healthScore: aiResult.healthScore,
            status: aiResult.status,
            rulHours: aiResult.rulHours,
            prediction: aiResult.predictionType,
            failureProbability: aiResult.failureProbability,
            lastReading: {
              temperature: reading.temperature,
              humidity: reading.humidity,
              rpm: reading.rpm,
              vibration_x: reading.vibration_x,
              vibration_y: reading.vibration_y,
              vibration_z: reading.vibration_z,
              vibrationRms: reading.vibration_rms,
              hall_value: reading.hall_value,
              magnet_detected: reading.magnet_detected,
              timestamp: reading.timestamp
            }
          }
        );
        persistedToMongo = true;
      } catch (dbErr) {
        console.error(`[SENSOR INGEST] MongoDB persistence failed for ${machine_id}:`, dbErr);
        return res.status(500).json({
          success: false,
          message: 'Failed to persist sensor reading to MongoDB',
          error: dbErr.message
        });
      }
    } else {
      console.warn(`[SENSOR INGEST] MongoDB not connected; reading for ${machine_id} stored in memoryStore only.`);
    }

    // Store in memory buffer (keep last 1000 readings)
    memoryStore.sensorReadings.unshift(reading);
    if (memoryStore.sensorReadings.length > 1000) {
      memoryStore.sensorReadings.pop();
    }

    // Update machine state in memoryStore and mark recent hardware activity
    machine.lastHardwareIngestAt = Date.now();
    machine.healthScore = aiResult.healthScore;
    machine.status = aiResult.status;
    machine.rulHours = aiResult.rulHours;
    machine.prediction = aiResult.predictionType;
    machine.failureProbability = aiResult.failureProbability;
    machine.lastReading = {
      temperature: reading.temperature,
      humidity: reading.humidity,
      rpm: reading.rpm,
      vibration_x: reading.vibration_x,
      vibration_y: reading.vibration_y,
      vibration_z: reading.vibration_z,
      vibrationRms: reading.vibration_rms,
      hall_value: reading.hall_value,
      magnet_detected: reading.magnet_detected,
      timestamp: reading.timestamp
    };

    // Evaluate alerts
    const io = req.app.get('io');
    await evaluateSensorAlerts(reading, machine, io);

    // Emit live WebSocket telemetry to dashboard & machine subscribers
    if (io) {
      io.emit('telemetry:stream', { machineId: machine_id, reading, aiResult });
      io.to(`machine_${machine_id}`).emit(`sensor:${machine_id}`, { reading, aiResult });
      io.emit('telemetry:broadcast', { machine_id, reading, aiResult });
    }

    res.status(201).json({
      success: true,
      message: 'Telemetry ingested and processed successfully',
      persistedToMongo,
      reading,
      aiResult
    });
  } catch (error) {
    console.error('[SENSOR INGEST] Unexpected error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/sensors/:machineId/latest
// @desc    Get latest sensor telemetry for machine
router.get('/:machineId/latest', (req, res) => {
  const machineId = req.params.machineId.toUpperCase();
  const reading = memoryStore.sensorReadings.find(r => r.machine_id === machineId);
  const machine = memoryStore.machines.find(m => m.machineId === machineId);

  if (!reading && !machine) {
    return res.status(404).json({ success: false, message: 'No telemetry found for machine' });
  }

  res.json({
    success: true,
    reading: reading || machine.lastReading,
    machine
  });
});

// @route   GET /api/sensors/:machineId/history
// @desc    Get historical readings for live graphs (Temperature, RPM, Vibration X/Y/Z, Health Trend)
router.get('/:machineId/history', (req, res) => {
  const machineId = req.params.machineId.toUpperCase();
  const limit = parseInt(req.query.limit || 30, 10);

  const readings = memoryStore.sensorReadings
    .filter(r => r.machine_id === machineId)
    .slice(0, limit)
    .reverse();

  res.json({
    success: true,
    count: readings.length,
    readings
  });
});

module.exports = router;
