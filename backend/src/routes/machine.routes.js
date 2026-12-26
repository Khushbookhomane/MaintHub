const express = require('express');
const router = express.Router();
const memoryStore = require('../config/memoryStore');
const Machine = require('../models/Machine');
const BluetoothDevice = require('../models/BluetoothDevice');
const { isConnected } = require('../config/db');
const { requireRole } = require('../middleware/rbac');

// @route   GET /api/machines
// @desc    Get all machines with filters (department, status, search, prediction)
router.get('/', (req, res) => {
  try {
    let { department, status, search, prediction } = req.query;
    let machines = [...memoryStore.machines];

    if (department && department !== 'ALL') {
      machines = machines.filter(m => m.department.toLowerCase().includes(department.toLowerCase()));
    }
    if (status && status !== 'ALL') {
      machines = machines.filter(m => m.status.toLowerCase() === status.toLowerCase());
    }
    if (prediction && prediction !== 'ALL') {
      machines = machines.filter(m => m.prediction.toLowerCase().includes(prediction.toLowerCase()));
    }
    if (search) {
      const term = search.toLowerCase();
      machines = machines.filter(m => 
        m.name.toLowerCase().includes(term) ||
        m.machineId.toLowerCase().includes(term) ||
        m.model.toLowerCase().includes(term) ||
        m.type.toLowerCase().includes(term) ||
        m.location.toLowerCase().includes(term)
      );
    }

    res.json({
      success: true,
      count: machines.length,
      machines
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/machines/stats
// @desc    Get aggregated fleet KPIs
router.get('/stats', (req, res) => {
  try {
    const total = memoryStore.machines.length;
    const active = memoryStore.machines.filter(m => m.status === 'Operational').length;
    const warning = memoryStore.machines.filter(m => m.status === 'Warning').length;
    const critical = memoryStore.machines.filter(m => m.status === 'Critical').length;
    const offline = memoryStore.machines.filter(m => m.status === 'Offline').length;
    const requiringMaintenance = memoryStore.machines.filter(m => m.status === 'Critical' || m.status === 'Warning').length;
    
    const activeAlerts = memoryStore.alerts.filter(a => !a.resolved).length;
    const pendingMaintenance = memoryStore.maintenanceLogs.filter(w => w.status !== 'Completed' && w.status !== 'Cancelled').length;

    const avgHealthScore = total > 0 
      ? Math.round(memoryStore.machines.reduce((acc, m) => acc + (m.healthScore || 0), 0) / total)
      : 0;

    res.json({
      success: true,
      stats: {
        totalMachines: total,
        activeMachines: active,
        warningMachines: warning,
        criticalMachines: critical,
        offlineMachines: offline,
        machinesRequiringMaintenance: requiringMaintenance,
        activeAlerts,
        pendingMaintenance,
        averageHealthScore: avgHealthScore
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/machines/:id
// @desc    Get single machine details & component health
router.get('/:id', (req, res) => {
  const machine = memoryStore.machines.find(
    m => m.machineId === req.params.id || m.id === req.params.id
  );

  if (!machine) {
    return res.status(404).json({ success: false, message: 'Machine not found' });
  }

  const activeAlerts = memoryStore.alerts.filter(a => a.machineId === machine.machineId && !a.resolved);
  const maintenanceHistory = memoryStore.maintenanceLogs.filter(w => w.machineId === machine.machineId);
  const pairedBle = memoryStore.bluetoothDevices.find(b => b.pairedMachineId === machine.machineId);

  res.json({
    success: true,
    machine,
    activeAlerts,
    maintenanceHistory,
    pairedBle
  });
});

// @route   POST /api/machines
// @desc    Create / Add new machine
router.post('/', requireRole(['Owner', 'Administrator', 'Maintenance Manager']), async (req, res) => {
  try {
    const {
      machineId, name, manufacturer, model, type,
      department, location, installationDate, maintenanceSchedule,
      sensorDeviceId, image, specs
    } = req.body;

    if (!machineId || !name || !department || !location) {
      return res.status(400).json({ success: false, message: 'Machine ID, Name, Department and Location are required' });
    }

    const newMachine = {
      id: machineId.toUpperCase(),
      machineId: machineId.toUpperCase(),
      name,
      manufacturer: manufacturer || 'Industrial OEM',
      model: model || 'Standard Industrial',
      type: type || 'CNC Lathe',
      department,
      location,
      installationDate: installationDate || new Date().toISOString().split('T')[0],
      maintenanceSchedule: maintenanceSchedule || 'Monthly',
      sensorDeviceId: sensorDeviceId || `ESP32_${machineId.toUpperCase()}`,
      image: image || 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=600',
      status: 'Operational',
      healthScore: 98,
      rulHours: 800,
      prediction: 'Normal Operation',
      failureProbability: 2.5,
      specs: specs || { maxRpm: 3000, normalTempMin: 20, normalTempMax: 60, maxVibrationRms: 2.8 },
      lastReading: {
        temperature: 30.0,
        humidity: 45.0,
        rpm: 1450,
        vibration_x: 0.05,
        vibration_y: 0.02,
        vibration_z: 0.04,
        vibrationRms: 0.06,
        timestamp: new Date().toISOString()
      }
    };

    memoryStore.machines.push(newMachine);

    let bleDevicePayload = null;
    if (newMachine.sensorDeviceId) {
      const existingBle = memoryStore.bluetoothDevices.find(b => b.deviceId === newMachine.sensorDeviceId);
      if (existingBle) {
        existingBle.pairedMachineId = newMachine.machineId;
        bleDevicePayload = existingBle;
      } else {
        bleDevicePayload = {
          deviceId: newMachine.sensorDeviceId,
          name: `ESP32-${newMachine.machineId}`,
          macAddress: '24:6F:28:' + Math.random().toString(16).substring(2, 8).toUpperCase(),
          rssi: -60,
          battery: 100,
          pairedMachineId: newMachine.machineId,
          status: 'Connected',
          lastSeen: new Date().toISOString()
        };
        memoryStore.bluetoothDevices.push(bleDevicePayload);
      }
    }

    if (isConnected()) {
      await Machine.create(newMachine);
      if (bleDevicePayload) {
        await BluetoothDevice.findOneAndUpdate(
          { deviceId: bleDevicePayload.deviceId },
          {
            $set: {
              name: bleDevicePayload.name,
              macAddress: bleDevicePayload.macAddress,
              rssi: bleDevicePayload.rssi,
              battery: bleDevicePayload.battery,
              pairedMachineId: bleDevicePayload.pairedMachineId,
              status: bleDevicePayload.status,
              lastSeen: new Date(bleDevicePayload.lastSeen)
            }
          },
          { upsert: true, returnDocument: 'after' }
        );
      }
    }

    res.status(201).json({
      success: true,
      message: 'Machine registered successfully',
      machine: newMachine
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/machines/:id
// @desc    Update machine details
router.put('/:id', requireRole(['Owner', 'Administrator', 'Maintenance Manager']), async (req, res) => {
  try {
    const index = memoryStore.machines.findIndex(m => m.machineId === req.params.id || m.id === req.params.id);
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Machine not found' });
    }

    const allowedFields = [
      'name',
      'manufacturer',
      'model',
      'type',
      'department',
      'location',
      'installationDate',
      'maintenanceSchedule',
      'sensorDeviceId',
      'image',
      'status',
      'specs'
    ];
    const sanitizedUpdate = {};
    for (const key of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) {
        sanitizedUpdate[key] = req.body[key];
      }
    }

    memoryStore.machines[index] = {
      ...memoryStore.machines[index],
      ...sanitizedUpdate,
      machineId: memoryStore.machines[index].machineId // preserve ID
    };

    if (isConnected()) {
      await Machine.findOneAndUpdate(
        { machineId: memoryStore.machines[index].machineId },
        { $set: sanitizedUpdate },
        { returnDocument: 'after' }
      );
    }

    res.json({
      success: true,
      message: 'Machine updated successfully',
      machine: memoryStore.machines[index]
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   DELETE /api/machines/:id
// @desc    Delete a machine
router.delete('/:id', requireRole(['Owner', 'Administrator']), async (req, res) => {
  try {
    const id = req.params.id;
    const initialLen = memoryStore.machines.length;
    memoryStore.machines = memoryStore.machines.filter(m => m.machineId !== id && m.id !== id);

    if (memoryStore.machines.length === initialLen) {
      return res.status(404).json({ success: false, message: 'Machine not found' });
    }

    if (isConnected()) {
      await Machine.deleteOne({ machineId: id.toUpperCase() });
    }

    res.json({ success: true, message: 'Machine deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
