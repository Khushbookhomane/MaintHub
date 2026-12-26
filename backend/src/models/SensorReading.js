const mongoose = require('mongoose');

const sensorReadingSchema = new mongoose.Schema({
  machine_id: { type: String, required: true, index: true },
  device_id: { type: String, default: '' },
  temperature: { type: Number, default: null },
  humidity: { type: Number, default: null },
  rpm: { type: Number, required: true },
  vibration_x: { type: Number, default: null },
  vibration_y: { type: Number, default: null },
  vibration_z: { type: Number, default: null },
  vibration_rms: { type: Number, default: null },
  hall_value: { type: Number, default: null },
  magnet_detected: { type: Boolean, default: false },
  health_score: { type: Number, default: 100 },
  prediction: { type: String, default: 'Normal Operation' },
  status: {
    type: String,
    enum: ['Operational', 'Warning', 'Critical', 'Maintenance', 'Offline'],
    default: 'Operational'
  },
  timestamp: { type: Date, default: Date.now, index: true }
}, {
  timestamps: true
});

// Only compute fallback RMS if caller did not explicitly provide vibration_rms (preserve 0)
sensorReadingSchema.pre('save', function() {
  if (this.vibration_rms === undefined || this.vibration_rms === null) {
    if (
      typeof this.vibration_x === 'number' &&
      typeof this.vibration_y === 'number' &&
      typeof this.vibration_z === 'number'
    ) {
      this.vibration_rms = Math.sqrt(
        Math.pow(this.vibration_x, 2) +
        Math.pow(this.vibration_y, 2) +
        Math.pow(this.vibration_z, 2)
      );
    }
  }
});

module.exports = mongoose.models.SensorReading || mongoose.model('SensorReading', sensorReadingSchema);
