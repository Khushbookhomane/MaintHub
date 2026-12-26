const express = require('express');
const router = express.Router();
const memoryStore = require('../config/memoryStore');
const BluetoothDevice = require('../models/BluetoothDevice');
const Machine = require('../models/Machine');
const { isConnected } = require('../config/db');

// @route   GET /api/bluetooth/devices
// @desc    List all discovered and paired BLE devices
router.get('/devices', (req, res) => {
  res.json({
    success: true,
    devices: memoryStore.bluetoothDevices
  });
});

// @route   POST /api/bluetooth/pair
// @desc    Pair or connect BLE device to a machine
router.post('/pair', async (req, res) => {
  try {
    const { deviceId, machineId, name, macAddress, rssi, battery } = req.body || {};
    const resolvedDeviceId = (deviceId && String(deviceId).trim()) || `ESP32_${Math.floor(1000 + Math.random() * 9000)}`;
    const resolvedMachineId = machineId ? String(machineId).trim().toUpperCase() : '';

    let device = memoryStore.bluetoothDevices.find(b => b.deviceId === resolvedDeviceId);
    const nowIso = new Date().toISOString();

    if (!device) {
      device = {
        deviceId: resolvedDeviceId,
        name: name || `ESP32-MAINTHUB-${resolvedDeviceId}`,
        macAddress: macAddress || '24:6F:28:' + Math.random().toString(16).substring(2, 8).toUpperCase(),
        rssi: typeof rssi === 'number' ? rssi : -62,
        battery: typeof battery === 'number' ? battery : 95,
        pairedMachineId: resolvedMachineId,
        status: 'Connected',
        lastSeen: nowIso
      };
      memoryStore.bluetoothDevices.push(device);
    } else {
      if (name) device.name = name;
      if (macAddress) device.macAddress = macAddress;
      if (typeof rssi === 'number') device.rssi = rssi;
      if (typeof battery === 'number') device.battery = battery;
      device.pairedMachineId = resolvedMachineId;
      device.status = 'Connected';
      device.lastSeen = nowIso;
    }

    // Update machine sensorDeviceId
    const machine = resolvedMachineId
      ? memoryStore.machines.find(m => m.machineId === resolvedMachineId)
      : null;
    if (machine) {
      machine.sensorDeviceId = device.deviceId;
    }

    if (isConnected()) {
      await BluetoothDevice.findOneAndUpdate(
        { deviceId: device.deviceId },
        {
          $set: {
            name: device.name,
            macAddress: device.macAddress,
            rssi: device.rssi,
            battery: device.battery,
            pairedMachineId: device.pairedMachineId,
            status: device.status,
            lastSeen: new Date(device.lastSeen)
          }
        },
        { upsert: true, returnDocument: 'after' }
      );

      if (resolvedMachineId) {
        await Machine.findOneAndUpdate(
          { machineId: resolvedMachineId },
          { $set: { sensorDeviceId: device.deviceId } }
        );
      }
    }

    res.json({
      success: true,
      message: 'Bluetooth device paired successfully',
      device
    });
  } catch (error) {
    console.error('[BLUETOOTH] Failed to pair device:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/bluetooth/disconnect
// @desc    Disconnect BLE device
router.post('/disconnect', async (req, res) => {
  try {
    const { deviceId } = req.body || {};
    const device = memoryStore.bluetoothDevices.find(b => b.deviceId === deviceId);
    if (device) {
      device.status = 'Disconnected';
      device.lastSeen = new Date().toISOString();
    }

    if (isConnected() && deviceId) {
      await BluetoothDevice.findOneAndUpdate(
        { deviceId },
        { $set: { status: 'Disconnected', lastSeen: new Date() } },
        { returnDocument: 'after' }
      );
    }

    res.json({ success: true, message: 'Device disconnected', device });
  } catch (error) {
    console.error('[BLUETOOTH] Failed to disconnect device:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
