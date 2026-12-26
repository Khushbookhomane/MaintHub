const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  machineId: { type: String, required: true, index: true },
  type: { 
    type: String, 
    enum: [
      'TEMPERATURE_HIGH', 
      'RPM_DROP', 
      'VIBRATION_EXCEEDED', 
      'BLUETOOTH_DISCONNECTED', 
      'SENSOR_INACTIVE', 
      'MACHINE_IDLE_UNEXPECTED',
      'BEARING_DEFECT',
      'THERMAL_OVERHEATING'
    ],
    required: true 
  },
  severity: { 
    type: String, 
    enum: ['Info', 'Warning', 'Critical', 'Emergency'], 
    default: 'Warning' 
  },
  message: { type: String, required: true },
  value: { type: Number },
  threshold: { type: Number },
  acknowledged: { type: Boolean, default: false },
  acknowledgedBy: { type: String, default: '' },
  acknowledgedAt: { type: Date },
  resolved: { type: Boolean, default: false },
  resolvedAt: { type: Date },
  workOrderId: { type: String, default: '' }
}, {
  timestamps: true
});

module.exports = mongoose.models.Alert || mongoose.model('Alert', alertSchema);
