const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  reportId: { type: String, required: true, unique: true },
  type: { 
    type: String, 
    enum: ['Daily', 'Weekly', 'Monthly', 'Machine Health', 'Maintenance', 'Failure Diagnostics'],
    required: true 
  },
  dateRange: {
    start: { type: Date, default: Date.now },
    end: { type: Date, default: Date.now }
  },
  generatedBy: { type: String, default: 'System Admin' },
  machineId: { type: String, default: 'ALL' },
  summary: {
    totalMachines: Number,
    averageHealthScore: Number,
    criticalIncidents: Number,
    totalMaintenanceCost: Number,
    completedTasks: Number
  },
  downloadFormat: { type: String, enum: ['PDF', 'CSV', 'JSON', 'EXCEL'], default: 'PDF' },
  dataSnapshot: { type: Object, default: {} }
}, {
  timestamps: true
});

module.exports = mongoose.models.Report || mongoose.model('Report', reportSchema);
