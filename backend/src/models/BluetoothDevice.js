const mongoose = require('mongoose');

const bluetoothDeviceSchema = new mongoose.Schema({
  deviceId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  macAddress: { type: String, required: true },
  rssi: { type: Number, default: -65 },
  battery: { type: Number, default: 100, min: 0, max: 100 },
  pairedMachineId: { type: String, default: '' },
  status: { type: String, enum: ['Connected', 'Disconnected', 'Pairing', 'Scanning'], default: 'Disconnected' },
  lastSeen: { type: Date, default: Date.now }
}, {
  timestamps: true
});

module.exports = mongoose.models.BluetoothDevice || mongoose.model('BluetoothDevice', bluetoothDeviceSchema);
