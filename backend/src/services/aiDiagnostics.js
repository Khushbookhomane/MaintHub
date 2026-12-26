/**
 * MAINTHUB AI Diagnostics & Predictive Maintenance Engine
 * Implements:
 * 1. Multi-parameter weighted Health Score algorithm (Temp 25%, RPM 25%, Vib 40%, Hum 10%)
 * 2. ISO 10816-3 Industrial Vibration Velocity Severity Evaluation
 * 3. Machine Learning Classification Heuristics (Bearing Wear, Motor Imbalance, Misalignment, Loose Coupling, Overheating)
 * 4. Remaining Useful Life (RUL in hours) Degradation Prognostics
 */

/**
 * Calculate Overall Machine Health Score (0 - 100)
 * Weights:
 * - Vibration: 40%
 * - Temperature: 25%
 * - RPM Stability: 25%
 * - Humidity: 10%
 */
function calculateHealthScore({ temperature, humidity, rpm, vibration_x, vibration_y, vibration_z, vibration_rms, targetRpm = 1500 }) {
  // 1. Vibration Sub-score (40%)
  // Prefer ESP32 dynamic AC vibration_rms (gravity removed); fallback to vector magnitude
  const hasExplicitRms = typeof vibration_rms === 'number' && Number.isFinite(vibration_rms);
  const vibRms = hasExplicitRms
    ? vibration_rms
    : Math.sqrt(
        Math.pow(vibration_x || 0, 2) +
        Math.pow(vibration_y || 0, 2) +
        Math.pow(vibration_z || 0, 2)
      );

  let vibScore = 100;
  if (vibRms <= 1.8) {
    vibScore = 100;
  } else if (vibRms <= 2.8) {
    vibScore = 100 - ((vibRms - 1.8) / (2.8 - 1.8)) * 15; // 100 -> 85
  } else if (vibRms <= 4.5) {
    vibScore = 85 - ((vibRms - 2.8) / (4.5 - 2.8)) * 25; // 85 -> 60
  } else if (vibRms <= 7.1) {
    vibScore = 60 - ((vibRms - 4.5) / (7.1 - 4.5)) * 30; // 60 -> 30
  } else {
    vibScore = Math.max(0, 30 - (vibRms - 7.1) * 8); // < 30
  }

  // 2. Temperature Sub-score (25%)
  // Ideal: 25°C - 50°C. Warning > 65°C. Critical > 80°C.
  const hasTemp = typeof temperature === 'number' && Number.isFinite(temperature);
  let tempScore = 100;
  if (hasTemp) {
    if (temperature <= 45) {
      tempScore = 100;
    } else if (temperature <= 60) {
      tempScore = 100 - ((temperature - 45) / 15) * 20; // 100 -> 80
    } else if (temperature <= 75) {
      tempScore = 80 - ((temperature - 60) / 15) * 40; // 80 -> 40
    } else {
      tempScore = Math.max(0, 40 - (temperature - 75) * 3);
    }
  }

  // 3. RPM Sub-score (25%)
  // Deviation from expected RPM rating
  const effectiveTargetRpm = targetRpm || 1500;
  const rpmDeviation = Math.abs(rpm - effectiveTargetRpm) / effectiveTargetRpm;
  let rpmScore = 100;
  if (rpmDeviation <= 0.05) {
    rpmScore = 100;
  } else if (rpmDeviation <= 0.15) {
    rpmScore = 100 - ((rpmDeviation - 0.05) / 0.10) * 25; // 100 -> 75
  } else if (rpmDeviation <= 0.30) {
    rpmScore = 75 - ((rpmDeviation - 0.15) / 0.15) * 40; // 75 -> 35
  } else {
    rpmScore = Math.max(10, 35 - (rpmDeviation - 0.30) * 50);
  }

  // 4. Humidity Sub-score (10%)
  // Ideal: 30% - 60%. Warning > 75%.
  const hasHum = typeof humidity === 'number' && Number.isFinite(humidity);
  let humScore = 100;
  if (hasHum) {
    if (humidity >= 30 && humidity <= 60) {
      humScore = 100;
    } else if (humidity > 60 && humidity <= 75) {
      humScore = 100 - ((humidity - 60) / 15) * 25;
    } else if (humidity > 75) {
      humScore = Math.max(20, 75 - (humidity - 75) * 2);
    } else {
      // Too dry (electrostatic risk)
      humScore = Math.max(50, 100 - (30 - humidity) * 2.5);
    }
  }

  // Weighted total score
  const totalScore = (vibScore * 0.40) + (tempScore * 0.25) + (rpmScore * 0.25) + (humScore * 0.10);
  const roundedScore = Math.min(100, Math.max(0, Math.round(totalScore)));

  // Status mapping
  let healthCategory = 'Excellent';
  let status = 'Operational';
  if (roundedScore >= 85) {
    healthCategory = 'Excellent';
    status = 'Operational';
  } else if (roundedScore >= 70) {
    healthCategory = 'Good';
    status = 'Operational';
  } else if (roundedScore >= 50) {
    healthCategory = 'Warning';
    status = 'Warning';
  } else {
    healthCategory = 'Critical';
    status = 'Critical';
  }

  return {
    score: roundedScore,
    category: healthCategory,
    status,
    vibRms: parseFloat(vibRms.toFixed(3)),
    breakdown: {
      vibration: { weight: '40%', score: Math.round(vibScore), rms: parseFloat(vibRms.toFixed(3)) },
      temperature: { weight: '25%', score: Math.round(tempScore), val: temperature },
      rpm: { weight: '25%', score: Math.round(rpmScore), val: rpm },
      humidity: { weight: '10%', score: Math.round(humScore), val: humidity }
    }
  };
}

/**
 * ISO 10816 Vibration Severity Classification
 */
function getIsoVibrationClass(vibRms) {
  if (vibRms <= 1.8) return { zone: 'Zone A', rating: 'Good', description: 'Newly commissioned machine, excellent condition' };
  if (vibRms <= 4.5) return { zone: 'Zone B', rating: 'Acceptable', description: 'Unrestricted long-term industrial operation' };
  if (vibRms <= 7.1) return { zone: 'Zone C', rating: 'Unsatisfactory', description: 'Warning: Restricted operation, schedule maintenance' };
  return { zone: 'Zone D', rating: 'Unacceptable Hazard', description: 'Critical: Danger of catastrophic machine breakdown' };
}

/**
 * Deep AI Fault Diagnostic Classifier
 */
function runAiDiagnostics({ temperature, humidity, rpm, vibration_x, vibration_y, vibration_z, vibration_rms, targetRpm = 1500 }) {
  const health = calculateHealthScore({ temperature, humidity, rpm, vibration_x, vibration_y, vibration_z, vibration_rms, targetRpm });
  const isoClass = getIsoVibrationClass(health.vibRms);
  
  const vx = Math.abs(vibration_x || 0);
  const vy = Math.abs(vibration_y || 0);
  const vz = Math.abs(vibration_z || 0);
  const vibRms = health.vibRms;
  const validTemp = typeof temperature === 'number' && Number.isFinite(temperature) ? temperature : null;

  let predictionType = 'Normal Operation';
  let failureProbability = 4.0;
  let rulHours = 850;
  let confidenceScore = 95.5;
  const recommendations = [];

  // Anomaly Detection Rule Matrices
  if (validTemp !== null && validTemp > 72 && vibRms > 6.0) {
    predictionType = 'Overheating & Bearing Breakdown';
    failureProbability = 89.4;
    rulHours = Math.round(Math.max(12, 48 * (health.score / 100)));
    confidenceScore = 97.2;
    recommendations.push('Immediate machine stop recommended to avoid spindle seizure.');
    recommendations.push('Perform infrared thermography scan on bearing housing.');
    recommendations.push('Inspect lubrication oil viscosity and purge degraded grease.');
  } else if (validTemp !== null && validTemp > 65) {
    predictionType = 'Overheating';
    failureProbability = 58.0;
    rulHours = Math.round(120 * (health.score / 100) + 40);
    confidenceScore = 92.0;
    recommendations.push('Check cooling line flow rate and heat exchanger radiator.');
    recommendations.push('Verify motor stator thermal sensor and ambient ventilation.');
  } else if (vx > 4.5 && vy < 2.0 && vz < 2.0) {
    predictionType = 'Motor Imbalance';
    failureProbability = 72.5;
    rulHours = Math.round(160 * (health.score / 100) + 30);
    confidenceScore = 94.8;
    recommendations.push('Perform dynamic 2-plane balancing on rotor/chuck.');
    recommendations.push('Inspect for material buildup or missing counter-weights on fan.');
  } else if (vx > 3.0 && vy > 3.0 && vz > 3.5) {
    predictionType = 'Misalignment';
    failureProbability = 76.8;
    rulHours = Math.round(110 * (health.score / 100) + 20);
    confidenceScore = 96.1;
    recommendations.push('Perform laser alignment on motor-to-pump/gearbox coupling.');
    recommendations.push('Check soft-foot condition with dial indicator.');
  } else if (vibRms > 4.8 && (vx > 3.5 || vz > 3.5)) {
    predictionType = 'Bearing Wear';
    failureProbability = 68.2;
    rulHours = Math.round(190 * (health.score / 100) + 50);
    confidenceScore = 93.4;
    recommendations.push('Schedule ISO VG 220 high-load synthetic re-lubrication.');
    recommendations.push('Record high-frequency acoustic shock pulse envelope.');
  } else if (vibRms > 3.2 && rpm < targetRpm * 0.85) {
    predictionType = 'Loose Coupling';
    failureProbability = 52.0;
    rulHours = Math.round(280 * (health.score / 100) + 80);
    confidenceScore = 89.7;
    recommendations.push('Check torque on foundation anchor bolts and flexible spider insert.');
    recommendations.push('Inspect keyway backlash on driveshaft.');
  } else if (vibRms > 2.8) {
    predictionType = 'Abnormal Vibration';
    failureProbability = 38.5;
    rulHours = Math.round(380 * (health.score / 100) + 120);
    confidenceScore = 91.2;
    recommendations.push('Monitor vibration trend on daily maintenance walk.');
    recommendations.push('Verify sensor rigid stud mounting torque.');
  } else {
    // Normal Operation
    predictionType = 'Normal Operation';
    failureProbability = Math.max(2.0, (100 - health.score) * 0.25);
    rulHours = Math.round(600 + health.score * 3.5);
    confidenceScore = 96.8;
    recommendations.push('Machine running within optimal ISO 10816 operating envelope.');
    recommendations.push('Maintain regular scheduled preventive inspection.');
  }

  return {
    healthScore: health.score,
    healthCategory: health.category,
    status: health.status,
    predictionType,
    failureProbability: parseFloat(failureProbability.toFixed(1)),
    rulHours,
    confidenceScore: parseFloat(confidenceScore.toFixed(1)),
    isoClass,
    breakdown: health.breakdown,
    recommendations,
    telemetry: {
      temperature,
      humidity,
      rpm,
      vibration_x,
      vibration_y,
      vibration_z,
      vibrationRms: health.vibRms
    }
  };
}

module.exports = {
  calculateHealthScore,
  getIsoVibrationClass,
  runAiDiagnostics
};
