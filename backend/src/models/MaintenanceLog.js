const mongoose = require('mongoose');

const maintenanceLogSchema = new mongoose.Schema({
  ticketId: { type: String, required: true, unique: true },
  machineId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  priority: { 
    type: String, 
    enum: ['Routine', 'Medium', 'High', 'Emergency'], 
    default: 'Medium' 
  },
  assignedTo: { type: String, required: true },
  dueDate: { type: Date, required: true },
  status: { 
    type: String, 
    enum: ['Pending', 'In Progress', 'Completed', 'Cancelled'], 
    default: 'Pending' 
  },
  cost: { type: Number, default: 0 },
  images: [{ type: String }],
  serviceReport: { type: String, default: '' },
  resolvedAt: { type: Date },
  createdBy: { type: String, default: 'System' }
}, {
  timestamps: true
});

module.exports = mongoose.models.MaintenanceLog || mongoose.model('MaintenanceLog', maintenanceLogSchema);
