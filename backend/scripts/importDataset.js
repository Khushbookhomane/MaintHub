require('dotenv').config({ path: __dirname + '/../.env' });
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Machine = require('../src/models/Machine');
const SensorReading = require('../src/models/SensorReading');
const { runAiDiagnostics } = require('../src/services/aiDiagnostics');

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function toNumberOrNull(val) {
  if (val === undefined || val === null || val === '' || val.toLowerCase() === 'nan' || val.toLowerCase() === 'null') {
    return null;
  }
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

async function importDataset() {
  const argPath = process.argv[2] || path.join(__dirname, '../../ml/sample_dataset.csv');
  const resolvedPath = path.resolve(process.cwd(), argPath);

  if (!fs.existsSync(resolvedPath)) {
    console.error(`❌ Dataset file not found: ${resolvedPath}`);
    process.exit(1);
  }

  const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mainthub';
  console.log(`📥 [MaintHub Import] Connecting to MongoDB: ${mongoUri.replace(/:([^:@]+)@/, ':****@')}`);
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
  console.log('✅ MongoDB connected.');

  const rawText = fs.readFileSync(resolvedPath, 'utf8').trim();
  const lines = rawText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    console.error('❌ CSV file has no data rows.');
    process.exit(1);
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const docs = [];
  const machinesSeen = new Map();
  let skippedInvalid = 0;

  for (let i = 1; i < lines.length; i++) {
    const vals = parseCsvLine(lines[i]);
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = vals[idx];
    });

    const machineId = (row.machine_id || '').trim().toUpperCase();
    if (!machineId) {
      skippedInvalid++;
      continue;
    }

    const rpm = toNumberOrNull(row.rpm);
    if (rpm === null || rpm < 0) {
      skippedInvalid++;
      continue;
    }

    let temp = toNumberOrNull(row.temperature);
    if (temp !== null && (temp < -20 || temp > 125)) temp = null;

    let hum = toNumberOrNull(row.humidity);
    if (hum !== null && (hum < 0 || hum > 100)) hum = null;

    const vx = toNumberOrNull(row.vibration_x);
    const vy = toNumberOrNull(row.vibration_y);
    const vz = toNumberOrNull(row.vibration_z);
    const vrms = toNumberOrNull(row.vibration_rms);
    const hall = toNumberOrNull(row.hall_value);
    const magnet = ['true', '1', 'yes'].includes((row.magnet_detected || '').toLowerCase());
    const ts = row.timestamp && !Number.isNaN(Date.parse(row.timestamp))
      ? new Date(row.timestamp)
      : new Date();

    const ai = runAiDiagnostics({
      temperature: temp,
      humidity: hum,
      rpm: Math.round(rpm),
      vibration_x: vx,
      vibration_y: vy,
      vibration_z: vz,
      vibration_rms: vrms
    });

    const machineType = (row.machine_type || 'Other').trim();
    machinesSeen.set(machineId, {
      machineId,
      machineType,
      ai,
      lastReading: {
        temperature: temp,
        humidity: hum,
        rpm: Math.round(rpm),
        vibration_x: vx,
        vibration_y: vy,
        vibration_z: vz,
        vibrationRms: ai.breakdown.vibration.rms,
        hall_value: hall,
        magnet_detected: magnet,
        timestamp: ts
      }
    });

    docs.push({
      machine_id: machineId,
      device_id: (row.device_id || `ESP32_${machineId}`).trim(),
      temperature: temp,
      humidity: hum,
      rpm: Math.round(rpm),
      vibration_x: vx,
      vibration_y: vy,
      vibration_z: vz,
      vibration_rms: ai.breakdown.vibration.rms,
      hall_value: hall,
      magnet_detected: magnet,
      health_score: ai.healthScore,
      prediction: ai.predictionType,
      status: ai.status,
      timestamp: ts
    });
  }

  // Upsert machines referenced by the CSV
  for (const [mId, info] of machinesSeen.entries()) {
    await Machine.findOneAndUpdate(
      { machineId: mId },
      {
        $setOnInsert: {
          machineId: mId,
          name: `${info.machineType} (${mId})`,
          type: info.machineType,
          department: 'Production Floor',
          location: 'Imported Dataset Node',
          sensorDeviceId: `ESP32_${mId}`
        },
        $set: {
          status: info.ai.status,
          healthScore: info.ai.healthScore,
          rulHours: info.ai.rulHours,
          prediction: info.ai.predictionType,
          failureProbability: info.ai.failureProbability,
          lastReading: info.lastReading
        }
      },
      { upsert: true, returnDocument: 'after' }
    );
  }

  await SensorReading.insertMany(docs, { ordered: false });
  console.log(`🎉 Imported ${docs.length} sensor readings across ${machinesSeen.size} machines (skipped ${skippedInvalid} invalid rows).`);
  await mongoose.disconnect();
  process.exit(0);
}

importDataset().catch((err) => {
  console.error('❌ Import failed:', err.message);
  process.exit(1);
});
