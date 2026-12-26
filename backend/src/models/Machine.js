const mongoose = require('mongoose');

const machineSchema = new mongoose.Schema({
  machineId: { type: String, required: true, unique: true, uppercase: true, trim: true },
  name: { type: String, required: true },
  manufacturer: { type: String, default: '' },
  model: { type: String, default: '' },
  type: { 
    type: String, 
    enum: [
      'CNC Lathe',
      'Milling Center',
      'Hydraulic Press',
      'Centrifugal Pump',
      'Air Compressor',
      'Industrial Motor',
      'Custom Equipment',
      'Belt Disc Sander',
      'Radial Drilling Machine',
      'Lathe Machine',
      'Vertical Milling Machine',
      'Other'
    ],
    default: 'CNC Lathe'
  },
  department: { type: String, required: true },
  location: { type: String, required: true },
  installationDate: { type: Date, default: Date.now },
  maintenanceSchedule: { type: String, default: 'Monthly' },
  sensorDeviceId: { type: String, default: '' },
  image: { type: String, default: '' },
  status: { 
    type: String, 
    enum: ['Operational', 'Warning', 'Critical', 'Maintenance', 'Offline'],
    default: 'Operational'
  },
  healthScore: { type: Number, default: 95, min: 0, max: 100 },
  rulHours: { type: Number, default: 720 },
  prediction: { type: String, default: 'Normal Operation' },
  failureProbability: { type: Number, default: 5.0 },
  lastReading: {
    temperature: { type: Number, default: null },
    humidity: { type: Number, default: null },
    rpm: { type: Number, default: 0 },
    vibration_x: { type: Number, default: null },
    vibration_y: { type: Number, default: null },
    vibration_z: { type: Number, default: null },
    vibrationRms: { type: Number, default: null },
    hall_value: { type: Number, default: null },
    magnet_detected: { type: Boolean, default: false },
    timestamp: { type: Date, default: null }
  },
  specs: {
    maxRpm: { type: Number, default: 3000 },
    normalTempMin: { type: Number, default: 20 },
    normalTempMax: { type: Number, default: 60 },
    maxVibrationRms: { type: Number, default: 2.8 }
  }
}, {
  timestamps: true
});

module.exports = mongoose.models.Machine || mongoose.model('Machine', machineSchema);
