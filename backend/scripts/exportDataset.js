require('dotenv').config({ path: __dirname + '/../.env' });
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Machine = require('../src/models/Machine');
const SensorReading = require('../src/models/SensorReading');

async function exportDataset() {
  const argPath = process.argv[2] || path.join(__dirname, '../../ml/exported_esp32_dataset.csv');
  const resolvedPath = path.resolve(process.cwd(), argPath);

  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mainthub';
  console.log(`📤 [MaintHub Export] Connecting to MongoDB: ${mongoUri.replace(/:([^:@]+)@/, ':****@')}`);
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });

  const machines = await Machine.find({}).lean();
  const machineTypeMap = new Map(machines.map((m) => [m.machineId, m.type || 'Other']));

  const readings = await SensorReading.find({}).sort({ machine_id: 1, timestamp: 1 }).lean();
  if (readings.length === 0) {
    console.warn('⚠️ No SensorReading documents found in MongoDB yet.');
    await mongoose.disconnect();
    process.exit(0);
  }

  const headers = [
    'timestamp',
    'machine_id',
    'machine_type',
    'temperature',
    'humidity',
    'vibration_x',
    'vibration_y',
    'vibration_z',
    'vibration_rms',
    'acceleration_magnitude',
    'hall_value',
    'magnet_detected',
    'rpm',
    'machine_status'
  ];

  const rows = [headers.join(',')];
  for (const r of readings) {
    const vx = typeof r.vibration_x === 'number' ? r.vibration_x : '';
    const vy = typeof r.vibration_y === 'number' ? r.vibration_y : '';
    const vz = typeof r.vibration_z === 'number' ? r.vibration_z : '';
    const accMag =
      typeof r.vibration_x === 'number' && typeof r.vibration_y === 'number' && typeof r.vibration_z === 'number'
        ? Math.sqrt(r.vibration_x ** 2 + r.vibration_y ** 2 + r.vibration_z ** 2).toFixed(3)
        : '';

    const mappedStatus =
      r.status === 'Critical' ? 'Critical' : r.status === 'Warning' ? 'Warning' : 'Healthy';

    rows.push(
      [
        r.timestamp ? new Date(r.timestamp).toISOString() : '',
        r.machine_id || '',
        `"${machineTypeMap.get(r.machine_id) || 'Other'}"`,
        r.temperature ?? '',
        r.humidity ?? '',
        vx,
        vy,
        vz,
        r.vibration_rms ?? '',
        accMag,
        r.hall_value ?? '',
        Boolean(r.magnet_detected),
        r.rpm ?? '',
        mappedStatus
      ].join(',')
    );
  }

  fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  fs.writeFileSync(resolvedPath, rows.join('\n'), 'utf8');
  console.log(`✅ Exported ${readings.length} readings to ${resolvedPath}`);
  await mongoose.disconnect();
  process.exit(0);
}

exportDataset().catch((err) => {
  console.error('❌ Export failed:', err.message);
  process.exit(1);
});
