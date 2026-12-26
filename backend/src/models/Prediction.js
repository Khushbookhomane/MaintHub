const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({
  machineId: { type: String, required: true, index: true },
  predictionType: { 
    type: String, 
    enum: [
      'Normal Operation', 
      'Bearing Wear', 
      'Motor Imbalance', 
      'Loose Coupling', 
      'Misalignment', 
      'Overheating', 
      'Overheating & Bearing Breakdown',
      'Abnormal Vibration'
    ], 
    default: 'Normal Operation' 
  },
  healthScore: { type: Number, min: 0, max: 100 },
  source: { type: String, enum: ['diagnostics', 'simulation', 'telemetry'], default: 'diagnostics' },
  failureProbability: { type: Number, required: true, min: 0, max: 100 },
  rulHours: { type: Number, required: true }, // Remaining Useful Life in Hours
  confidenceScore: { type: Number, required: true, min: 0, max: 100 },
  isoVibrationClass: { type: String, enum: ['Zone A - Good', 'Zone B - Acceptable', 'Zone C - Unsatisfactory', 'Zone D - Unacceptable Hazard'], default: 'Zone A - Good' },
  recommendations: [{ type: String }],
  features: {
    temperature: Number,
    humidity: Number,
    rpm: Number,
    vibrationRms: Number,
    vibrationX: Number,
    vibrationY: Number,
    vibrationZ: Number
  },
  timestamp: { type: Date, default: Date.now }
}, {
  timestamps: true
});

module.exports = mongoose.models.Prediction || mongoose.model('Prediction', predictionSchema);
