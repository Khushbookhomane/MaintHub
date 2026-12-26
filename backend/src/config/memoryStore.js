/**
 * MAINTHUB In-Memory Resilient Data Store
 * Provides robust fallback storage and initial seed data for local testing
 */

const memoryStore = {
  users: [
    {
      id: 'usr_001',
      name: 'Ananya Sharma',
      email: 'owner@mainthub.com',
      role: 'Owner',
      department: 'Executive Management',
      phone: '+91 98201 45610',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
      createdAt: new Date().toISOString()
    },
    {
      id: 'usr_002',
      name: 'Aarav Mehta',
      email: 'admin@mainthub.com',
      role: 'Administrator',
      department: 'Plant Operations',
      phone: '+91 98765 43210',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      createdAt: new Date().toISOString()
    },
    {
      id: 'usr_003',
      name: 'Vikram Kulkarni',
      email: 'manager@mainthub.com',
      role: 'Maintenance Manager',
      department: 'Reliability Engineering',
      phone: '+91 98112 34567',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      createdAt: new Date().toISOString()
    },
    {
      id: 'usr_004',
      name: 'Priya Nair',
      email: 'tech@mainthub.com',
      role: 'Technician',
      department: 'Mechanical Maintenance',
      phone: '+91 98450 67890',
      avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150',
      createdAt: new Date().toISOString()
    },
    {
      id: 'usr_005',
      name: 'Rajesh Patel',
      email: 'operator@mainthub.com',
      role: 'Machine Operator',
      department: 'CNC Machining Bay A',
      phone: '+91 98250 11223',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
      createdAt: new Date().toISOString()
    }
  ],

  machines: [
    {
      id: 'LATHE_001',
      machineId: 'LATHE_001',
      name: 'High-Precision CNC Lathe #1',
      manufacturer: 'DMG MORI',
      model: 'CTX beta 800 TC',
      type: 'CNC Lathe',
      department: 'CNC Machining Bay A',
      location: 'Sector 4 - Bay 12',
      installationDate: '2023-03-15',
      maintenanceSchedule: 'Monthly - Next Due in 12 Days',
      sensorDeviceId: 'ESP32_LATHE_01',
      image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=600',
      status: 'Operational', // Operational, Warning, Critical, Maintenance, Offline
      healthScore: 94,
      lastReading: {
        temperature: 34.2,
        humidity: 42.8,
        rpm: 1485,
        vibration_x: 0.12,
        vibration_y: 0.03,
        vibration_z: 0.08,
        vibrationRms: 0.15,
        timestamp: new Date().toISOString()
      },
      rulHours: 720,
      prediction: 'Normal Operation',
      failureProbability: 4.2
    },
    {
      id: 'MILL_002',
      machineId: 'MILL_002',
      name: '5-Axis Vertical Machining Center',
      manufacturer: 'Haas Automation',
      model: 'VF-4SS Super Speed',
      type: 'Milling Center',
      department: 'Heavy Tooling Bay B',
      location: 'Sector 2 - Bay 05',
      installationDate: '2022-11-20',
      maintenanceSchedule: 'Bi-Weekly - Next Due in 3 Days',
      sensorDeviceId: 'ESP32_MILL_02',
      image: 'https://images.unsplash.com/photo-1581092335397-9583fe92d232?w=600',
      status: 'Warning',
      healthScore: 68,
      lastReading: {
        temperature: 58.6,
        humidity: 49.1,
        rpm: 3820,
        vibration_x: 2.85,
        vibration_y: 1.42,
        vibration_z: 3.10,
        vibrationRms: 4.45,
        timestamp: new Date().toISOString()
      },
      rulHours: 140,
      prediction: 'Bearing Wear (Inner Race Fatigue)',
      failureProbability: 42.8
    },
    {
      id: 'PRESS_003',
      machineId: 'PRESS_003',
      name: '200T Hydraulic Forming Press',
      manufacturer: 'Schuler Group',
      model: 'HP-200-SERVO',
      type: 'Hydraulic Press',
      department: 'Stamping & Forging',
      location: 'Sector 1 - Bay 01',
      installationDate: '2021-08-10',
      maintenanceSchedule: 'Quarterly',
      sensorDeviceId: 'ESP32_PRESS_03',
      image: 'https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?w=600',
      status: 'Critical',
      healthScore: 42,
      lastReading: {
        temperature: 74.5,
        humidity: 58.2,
        rpm: 850,
        vibration_x: 6.20,
        vibration_y: 4.15,
        vibration_z: 5.80,
        vibrationRms: 9.45,
        timestamp: new Date().toISOString()
      },
      rulHours: 36,
      prediction: 'Motor Imbalance & Severe Misalignment',
      failureProbability: 84.6
    },
    {
      id: 'PUMP_004',
      machineId: 'PUMP_004',
      name: 'Primary Coolant Centrifugal Pump',
      manufacturer: 'Grundfos',
      model: 'CRN 95-4 High Flow',
      type: 'Centrifugal Pump',
      department: 'Utilities & Cooling',
      location: 'Basement Facility B',
      installationDate: '2023-01-05',
      maintenanceSchedule: 'Monthly',
      sensorDeviceId: 'ESP32_PUMP_04',
      image: 'https://images.unsplash.com/photo-1581092580497-e0d23cbdf1dc?w=600',
      status: 'Operational',
      healthScore: 89,
      lastReading: {
        temperature: 39.1,
        humidity: 62.0,
        rpm: 2920,
        vibration_x: 0.45,
        vibration_y: 0.38,
        vibration_z: 0.52,
        vibrationRms: 0.78,
        timestamp: new Date().toISOString()
      },
      rulHours: 850,
      prediction: 'Normal Operation',
      failureProbability: 8.1
    },
    {
      id: 'COMP_005',
      machineId: 'COMP_005',
      name: 'Rotary Screw Air Compressor',
      manufacturer: 'Atlas Copco',
      model: 'GA 75 VSD+ FF',
      type: 'Air Compressor',
      department: 'Pneumatics & Supply',
      location: 'Utility Plant Room',
      installationDate: '2022-05-18',
      maintenanceSchedule: 'Bi-Monthly',
      sensorDeviceId: 'ESP32_COMP_05',
      image: 'https://images.unsplash.com/photo-1581092795360-fd1ca04f0952?w=600',
      status: 'Operational',
      healthScore: 82,
      lastReading: {
        temperature: 44.0,
        humidity: 38.5,
        rpm: 3200,
        vibration_x: 0.95,
        vibration_y: 0.88,
        vibration_z: 1.10,
        vibrationRms: 1.68,
        timestamp: new Date().toISOString()
      },
      rulHours: 520,
      prediction: 'Normal Operation',
      failureProbability: 15.0
    },
    {
      id: 'MOTOR_006',
      machineId: 'MOTOR_006',
      name: 'Conveyor Main Drive Induction Motor',
      manufacturer: 'Siemens',
      model: 'SIMOTICS GP 1LE1',
      type: 'Industrial Motor',
      department: 'Assembly Line 3',
      location: 'Sector 5 - Bay 19',
      installationDate: '2024-02-12',
      maintenanceSchedule: 'Monthly',
      sensorDeviceId: 'ESP32_MOTOR_06',
      image: 'https://images.unsplash.com/photo-1581092162384-8987c1d64718?w=600',
      status: 'Warning',
      healthScore: 61,
      lastReading: {
        temperature: 64.8,
        humidity: 45.0,
        rpm: 1410,
        vibration_x: 3.10,
        vibration_y: 2.45,
        vibration_z: 2.90,
        vibrationRms: 4.90,
        timestamp: new Date().toISOString()
      },
      rulHours: 180,
      prediction: 'Thermal Overheating & Loose Coupling',
      failureProbability: 51.5
    }
  ],

  bluetoothDevices: [
    {
      deviceId: 'ESP32_LATHE_01',
      name: 'ESP32-MAINTHUB-L01',
      macAddress: '24:6F:28:AE:3C:81',
      rssi: -58,
      battery: 92,
      pairedMachineId: 'LATHE_001',
      status: 'Connected',
      lastSeen: new Date().toISOString()
    },
    {
      deviceId: 'ESP32_MILL_02',
      name: 'ESP32-MAINTHUB-M02',
      macAddress: '24:6F:28:BC:4A:12',
      rssi: -67,
      battery: 78,
      pairedMachineId: 'MILL_002',
      status: 'Connected',
      lastSeen: new Date().toISOString()
    },
    {
      deviceId: 'ESP32_PRESS_03',
      name: 'ESP32-MAINTHUB-P03',
      macAddress: '24:6F:28:90:D1:55',
      rssi: -82,
      battery: 45,
      pairedMachineId: 'PRESS_003',
      status: 'Connected',
      lastSeen: new Date().toISOString()
    },
    {
      deviceId: 'ESP32_PUMP_04',
      name: 'ESP32-MAINTHUB-P04',
      macAddress: '24:6F:28:33:88:E2',
      rssi: -71,
      battery: 88,
      pairedMachineId: 'PUMP_004',
      status: 'Connected',
      lastSeen: new Date().toISOString()
    },
    {
      deviceId: 'ESP32_COMP_05',
      name: 'ESP32-MAINTHUB-C05',
      macAddress: '24:6F:28:FE:99:A0',
      rssi: -64,
      battery: 95,
      pairedMachineId: 'COMP_005',
      status: 'Connected',
      lastSeen: new Date().toISOString()
    },
    {
      deviceId: 'ESP32_MOTOR_06',
      name: 'ESP32-MAINTHUB-M06',
      macAddress: '24:6F:28:11:77:43',
      rssi: -75,
      battery: 60,
      pairedMachineId: 'MOTOR_006',
      status: 'Connected',
      lastSeen: new Date().toISOString()
    }
  ],

  sensorReadings: [],

  alerts: [
    {
      id: 'ALT_001',
      machineId: 'PRESS_003',
      type: 'VIBRATION_EXCEEDED',
      severity: 'Critical',
      message: 'Vibration RMS reached 9.45 mm/s (ISO 10816 Zone D: Unacceptable Damage Hazard)',
      value: 9.45,
      threshold: 7.10,
      acknowledged: false,
      resolved: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString()
    },
    {
      id: 'ALT_002',
      machineId: 'PRESS_003',
      type: 'TEMPERATURE_HIGH',
      severity: 'Critical',
      message: 'Hydraulic Pack temperature exceeded critical threshold at 74.5°C',
      value: 74.5,
      threshold: 70.0,
      acknowledged: true,
      resolved: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString()
    },
    {
      id: 'ALT_003',
      machineId: 'MILL_002',
      type: 'BEARING_DEFECT',
      severity: 'Warning',
      message: 'High frequency harmonic peak detected at 2.85 mm/s indicating inner race fatigue',
      value: 2.85,
      threshold: 2.50,
      acknowledged: false,
      resolved: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString()
    },
    {
      id: 'ALT_004',
      machineId: 'MOTOR_006',
      type: 'THERMAL_OVERHEATING',
      severity: 'Warning',
      message: 'Stator winding temperature elevated at 64.8°C with loose coupling harmonics',
      value: 64.8,
      threshold: 60.0,
      acknowledged: false,
      resolved: false,
      createdAt: new Date(Date.now() - 1000 * 60 * 180).toISOString()
    }
  ],

  maintenanceLogs: [
    {
      id: 'WO_8492',
      ticketId: 'WO-8492',
      machineId: 'PRESS_003',
      title: 'Emergency Hydraulic Pump Re-alignment & Vibration Isolation',
      description: 'Execute laser dial alignment on servo-hydraulic motor shaft. Inspect coupling elastomer and bearing clearance.',
      priority: 'Emergency',
      assignedTo: 'Priya Nair',
      dueDate: '2026-08-17T12:00:00.000Z',
      status: 'In Progress',
      cost: 4500,
      images: ['https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?w=400'],
      serviceReport: 'Preliminary teardown confirmed 0.35mm angular misalignment. Re-shimming underway.',
      createdAt: new Date(Date.now() - 1000 * 3600 * 6).toISOString()
    },
    {
      id: 'WO_8490',
      ticketId: 'WO-8490',
      machineId: 'MILL_002',
      title: 'Spindle Bearing Lubrication & Acoustic Envelope Verification',
      description: 'Inject 15ml high-speed spindle synthetic grease (Kluber Isoflex NBU 15). Re-test FFT acoustic resonance.',
      priority: 'High',
      assignedTo: 'Priya Nair',
      dueDate: '2026-08-18T17:00:00.000Z',
      status: 'Pending',
      cost: 1800,
      images: [],
      serviceReport: '',
      createdAt: new Date(Date.now() - 1000 * 3600 * 24).toISOString()
    },
    {
      id: 'WO_8485',
      ticketId: 'WO-8485',
      machineId: 'LATHE_001',
      title: 'ESP32 ADXL345 Accelerometer Zero-Drift Calibration',
      description: 'Calibrate 3-axis accelerometer zero-g offset and verify ambient temperature compensation curve.',
      priority: 'Routine',
      assignedTo: 'Vikram Kulkarni',
      dueDate: '2026-08-25T17:00:00.000Z',
      status: 'Completed',
      cost: 500,
      images: [],
      serviceReport: 'Calibration completed within ±0.005g tolerance. BLE transmission verified.',
      resolvedAt: new Date(Date.now() - 1000 * 3600 * 48).toISOString(),
      createdAt: new Date(Date.now() - 1000 * 3600 * 72).toISOString()
    }
  ],

  reports: [],

  predictions: []
};

// Generate realistic initial historical readings for each machine
const initHistoricalReadings = () => {
  const now = Date.now();
  memoryStore.machines.forEach(machine => {
    for (let i = 20; i >= 0; i--) {
      const time = new Date(now - i * 5000).toISOString();
      const baseTemp = machine.lastReading.temperature + (Math.random() * 1.5 - 0.75);
      const baseRpm = machine.lastReading.rpm + (Math.random() * 20 - 10);
      const baseHum = machine.lastReading.humidity + (Math.random() * 1.0 - 0.5);
      const baseVibX = machine.lastReading.vibration_x + (Math.random() * 0.1 - 0.05);
      const baseVibY = machine.lastReading.vibration_y + (Math.random() * 0.05 - 0.025);
      const baseVibZ = machine.lastReading.vibration_z + (Math.random() * 0.08 - 0.04);
      
      memoryStore.sensorReadings.push({
        id: `reading_${machine.machineId}_${now - i * 5000}`,
        machine_id: machine.machineId,
        temperature: parseFloat(baseTemp.toFixed(2)),
        humidity: parseFloat(baseHum.toFixed(1)),
        rpm: Math.round(baseRpm),
        vibration_x: parseFloat(baseVibX.toFixed(3)),
        vibration_y: parseFloat(baseVibY.toFixed(3)),
        vibration_z: parseFloat(baseVibZ.toFixed(3)),
        health_score: machine.healthScore,
        prediction: machine.prediction,
        status: machine.status,
        timestamp: time
      });
    }
  });
};

initHistoricalReadings();

module.exports = memoryStore;
