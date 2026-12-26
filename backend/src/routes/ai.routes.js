const express = require('express');
const router = express.Router();
const memoryStore = require('../config/memoryStore');
const Prediction = require('../models/Prediction');
const { isConnected } = require('../config/db');
const { runAiDiagnostics } = require('../services/aiDiagnostics');

async function persistPrediction({ machineId, aiResult, params, source }) {
  const isoClassText = `${aiResult.isoClass.zone} - ${aiResult.isoClass.rating}`;
  const payload = {
    machineId: (machineId && String(machineId).trim().toUpperCase()) || 'UNASSIGNED',
    predictionType: aiResult.predictionType,
    healthScore: aiResult.healthScore,
    failureProbability: aiResult.failureProbability,
    rulHours: aiResult.rulHours,
    confidenceScore: aiResult.confidenceScore,
    isoVibrationClass: isoClassText,
    recommendations: aiResult.recommendations || [],
    features: {
      temperature: params.temperature,
      humidity: params.humidity,
      rpm: params.rpm,
      vibrationRms: aiResult.breakdown && aiResult.breakdown.vibration ? aiResult.breakdown.vibration.rms : undefined,
      vibrationX: params.vibration_x,
      vibrationY: params.vibration_y,
      vibrationZ: params.vibration_z
    },
    source: source || 'diagnostics',
    timestamp: new Date()
  };

  memoryStore.predictions.unshift({ ...payload, timestamp: payload.timestamp.toISOString() });
  if (memoryStore.predictions.length > 500) {
    memoryStore.predictions.pop();
  }

  if (isConnected()) {
    const created = await Prediction.create(payload);
    return String(created._id);
  }
  return null;
}

// @route   POST /api/ai/diagnostics
// @desc    Run AI Predictive analysis on provided sensor snapshot or machine ID
router.post('/diagnostics', async (req, res) => {
  try {
    const { machineId, temperature, humidity, rpm, vibration_x, vibration_y, vibration_z, targetRpm } = req.body;

    let params = { temperature, humidity, rpm, vibration_x, vibration_y, vibration_z, targetRpm };

    if (machineId && (!temperature || !rpm || !vibration_x)) {
      const machine = memoryStore.machines.find(m => m.machineId === machineId);
      if (machine && machine.lastReading) {
        params = {
          temperature: machine.lastReading.temperature,
          humidity: machine.lastReading.humidity,
          rpm: machine.lastReading.rpm,
          vibration_x: machine.lastReading.vibration_x,
          vibration_y: machine.lastReading.vibration_y,
          vibration_z: machine.lastReading.vibration_z,
          targetRpm: (machine.specs && machine.specs.maxRpm) || 1500
        };
      }
    }

    const diagnostics = runAiDiagnostics(params);
    const predictionId = await persistPrediction({
      machineId,
      aiResult: diagnostics,
      params,
      source: 'diagnostics'
    });

    res.json({
      success: true,
      predictionId,
      diagnostics
    });
  } catch (error) {
    console.error('[AI DIAGNOSTICS] Failed:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/ai/what-if-simulate
// @desc    Interactive What-If Fault Simulation test bench
router.post('/what-if-simulate', async (req, res) => {
  try {
    const { faultType, severity = 1.0, machineId = 'SIMULATOR' } = req.body; // normal, bearing_wear, motor_imbalance, misalignment, overheating, loose_coupling

    let testTelemetry = {
      temperature: 34.0,
      humidity: 45.0,
      rpm: 1500,
      vibration_x: 0.12,
      vibration_y: 0.04,
      vibration_z: 0.08,
      targetRpm: 1500
    };

    switch (faultType) {
      case 'bearing_wear':
        testTelemetry.vibration_x = parseFloat((2.5 * severity).toFixed(2));
        testTelemetry.vibration_z = parseFloat((3.8 * severity).toFixed(2));
        testTelemetry.temperature = parseFloat((42.0 + 15 * severity).toFixed(1));
        break;
      case 'motor_imbalance':
        testTelemetry.vibration_x = parseFloat((5.5 * severity).toFixed(2));
        testTelemetry.vibration_y = 0.8;
        testTelemetry.vibration_z = 0.9;
        testTelemetry.rpm = Math.round(1500 - 80 * severity);
        break;
      case 'misalignment':
        testTelemetry.vibration_x = parseFloat((3.8 * severity).toFixed(2));
        testTelemetry.vibration_y = parseFloat((4.1 * severity).toFixed(2));
        testTelemetry.vibration_z = parseFloat((4.5 * severity).toFixed(2));
        testTelemetry.temperature = parseFloat((48.0 + 18 * severity).toFixed(1));
        break;
      case 'overheating':
        testTelemetry.temperature = parseFloat((65.0 + 20 * severity).toFixed(1));
        testTelemetry.humidity = 35.0;
        testTelemetry.vibration_x = 1.8;
        testTelemetry.vibration_y = 1.2;
        testTelemetry.vibration_z = 1.6;
        break;
      case 'loose_coupling':
        testTelemetry.vibration_x = parseFloat((3.4 * severity).toFixed(2));
        testTelemetry.vibration_y = parseFloat((2.8 * severity).toFixed(2));
        testTelemetry.vibration_z = parseFloat((3.1 * severity).toFixed(2));
        testTelemetry.rpm = Math.round(1500 * (1 - 0.25 * severity));
        break;
      default:
        // Normal
        break;
    }

    const aiResult = runAiDiagnostics(testTelemetry);
    const predictionId = await persistPrediction({
      machineId,
      aiResult,
      params: testTelemetry,
      source: 'simulation'
    });

    res.json({
      success: true,
      predictionId,
      simulatedTelemetry: testTelemetry,
      aiResult
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
