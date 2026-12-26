require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const { connectDB, getDBStatus, isConnected } = require('./config/db');
const memoryStore = require('./config/memoryStore');
const Machine = require('./models/Machine');
const SensorReading = require('./models/SensorReading');
const User = require('./models/User');
const Alert = require('./models/Alert');
const MaintenanceLog = require('./models/MaintenanceLog');
const BluetoothDevice = require('./models/BluetoothDevice');
const Prediction = require('./models/Prediction');
const Report = require('./models/Report');
const { runAiDiagnostics } = require('./services/aiDiagnostics');
const { evaluateSensorAlerts } = require('./services/alertEngine');

// Import Route Handlers
const authRoutes = require('./routes/auth.routes');
const machineRoutes = require('./routes/machine.routes');
const sensorRoutes = require('./routes/sensor.routes');
const aiRoutes = require('./routes/ai.routes');
const alertRoutes = require('./routes/alert.routes');
const maintenanceRoutes = require('./routes/maintenance.routes');
const reportRoutes = require('./routes/report.routes');
const bluetoothRoutes = require('./routes/bluetooth.routes');
const { verifyToken } = require('./middleware/auth');

const app = express();
const server = http.createServer(app);

// Security headers & JSON parsing with bounded payload size
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '100kb' }));

// Initialize Socket.io Server for Real-Time 1-Second Telemetry Streaming
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Attach socket.io to app context for controllers
app.set('io', io);

// Health Check & Database Status Endpoint
app.get('/api/health', (req, res) => {
  const dbStatus = getDBStatus();
  res.json({
    status: 'ONLINE',
    service: 'MAINTHUB Predictive Maintenance Backend',
    timestamp: new Date().toISOString(),
    database: dbStatus,
    activeMachines: memoryStore.machines.length,
    activeAlerts: memoryStore.alerts.filter(a => !a.resolved).length
  });
});

// Register API Routes
app.use('/api/auth', authRoutes);
app.use('/api/machines', verifyToken, machineRoutes);
app.use('/api/sensors', verifyToken, sensorRoutes);
app.use('/api/ai', verifyToken, aiRoutes);
app.use('/api/alerts', verifyToken, alertRoutes);
app.use('/api/maintenance', verifyToken, maintenanceRoutes);
app.use('/api/reports', verifyToken, reportRoutes);
app.use('/api/bluetooth', verifyToken, bluetoothRoutes);

// Socket.io Real-Time Event Handlers
io.on('connection', (socket) => {
  console.log(`⚡ [MAINTHUB Realtime] Client connected: ${socket.id}`);

  // Send initial fleet snapshot
  socket.emit('fleet:init', {
    machines: memoryStore.machines,
    alerts: memoryStore.alerts.slice(0, 10),
    activeCount: memoryStore.machines.filter(m => m.status === 'Operational').length
  });

  socket.on('subscribe:machine', (machineId) => {
    socket.join(`machine_${machineId}`);
    console.log(`📡 [MAINTHUB Realtime] Client ${socket.id} subscribed to ${machineId}`);
  });

  socket.on('unsubscribe:machine', (machineId) => {
    socket.leave(`machine_${machineId}`);
  });

  socket.on('disconnect', () => {
    console.log(`🔌 [MAINTHUB Realtime] Client disconnected: ${socket.id}`);
  });
});

// Optional Demo Telemetry Simulator (OFF by default so real ESP32 BLE data is never overwritten)
const ENABLE_BACKEND_SIMULATOR = process.env.ENABLE_BACKEND_SIMULATOR === 'true';
let streamTick = 0;
if (ENABLE_BACKEND_SIMULATOR) {
  setInterval(() => {
    streamTick++;

    memoryStore.machines.forEach(machine => {
      // Never overwrite machines that received real hardware telemetry within the last 60s
      if (machine.lastHardwareIngestAt && (Date.now() - machine.lastHardwareIngestAt) < 60000) {
        return;
      }

      const tempDrift = (Math.sin(streamTick * 0.05) * 0.4) + (Math.random() * 0.3 - 0.15);
      const rpmDrift = Math.round(Math.sin(streamTick * 0.1) * 8 + (Math.random() * 6 - 3));
      const vibNoiseX = (Math.random() * 0.04 - 0.02);
      const vibNoiseY = (Math.random() * 0.03 - 0.015);
      const vibNoiseZ = (Math.random() * 0.04 - 0.02);

      let temp = Math.max(20, (machine.lastReading.temperature ?? 33) + tempDrift);
      let rpm = Math.max(0, (machine.lastReading.rpm ?? 0) + rpmDrift);
      let vibX = Math.max(0.01, (machine.lastReading.vibration_x ?? 0.1) + vibNoiseX);
      let vibY = Math.max(0.01, (machine.lastReading.vibration_y ?? 0.1) + vibNoiseY);
      let vibZ = Math.max(0.01, (machine.lastReading.vibration_z ?? 9.81) + vibNoiseZ);
      let hum = Math.max(20, Math.min(95, (machine.lastReading.humidity ?? 45) + (Math.random() * 0.2 - 0.1)));

      const aiResult = runAiDiagnostics({
        temperature: temp,
        humidity: hum,
        rpm: rpm,
        vibration_x: vibX,
        vibration_y: vibY,
        vibration_z: vibZ,
        targetRpm: (machine.specs && machine.specs.maxRpm) || 1500
      });

      const reading = {
        id: `reading_${machine.machineId}_${Date.now()}`,
        machine_id: machine.machineId,
        temperature: parseFloat(temp.toFixed(2)),
        humidity: parseFloat(hum.toFixed(1)),
        rpm: Math.round(rpm),
        vibration_x: parseFloat(vibX.toFixed(3)),
        vibration_y: parseFloat(vibY.toFixed(3)),
        vibration_z: parseFloat(vibZ.toFixed(3)),
        vibration_rms: aiResult.breakdown.vibration.rms,
        health_score: aiResult.healthScore,
        prediction: aiResult.predictionType,
        status: aiResult.status,
        timestamp: new Date().toISOString()
      };

      machine.lastReading = {
        temperature: reading.temperature,
        humidity: reading.humidity,
        rpm: reading.rpm,
        vibration_x: reading.vibration_x,
        vibration_y: reading.vibration_y,
        vibration_z: reading.vibration_z,
        vibrationRms: reading.vibration_rms,
        timestamp: reading.timestamp
      };
      machine.healthScore = aiResult.healthScore;
      machine.status = aiResult.status;
      machine.rulHours = aiResult.rulHours;
      machine.prediction = aiResult.predictionType;
      machine.failureProbability = aiResult.failureProbability;

      memoryStore.sensorReadings.unshift(reading);
      if (memoryStore.sensorReadings.length > 800) {
        memoryStore.sensorReadings.pop();
      }

      io.emit('telemetry:stream', {
        machineId: machine.machineId,
        reading,
        aiResult
      });
      io.to(`machine_${machine.machineId}`).emit(`sensor:${machine.machineId}`, {
        reading,
        aiResult
      });
    });
  }, parseInt(process.env.TELEMETRY_INTERVAL_MS || 1000));
}

async function hydrateMemoryStoreFromDB() {
  if (!isConnected()) return;
  try {
    const [
      dbMachines,
      dbReadings,
      dbUsers,
      dbAlerts,
      dbLogs,
      dbBleDevices,
      dbPredictions,
      dbReports
    ] = await Promise.all([
      Machine.find({}).lean(),
      SensorReading.find({}).sort({ timestamp: -1 }).limit(500).lean(),
      User.find({}).lean(),
      Alert.find({}).sort({ createdAt: -1 }).limit(200).lean(),
      MaintenanceLog.find({}).sort({ createdAt: -1 }).limit(200).lean(),
      BluetoothDevice.find({}).lean(),
      Prediction.find({}).sort({ timestamp: -1 }).limit(200).lean(),
      Report.find({}).sort({ createdAt: -1 }).limit(100).lean()
    ]);

    if (dbMachines.length > 0) {
      memoryStore.machines = dbMachines.map((m) => ({
        ...m,
        id: m.machineId || String(m._id)
      }));
    }
    if (dbReadings.length > 0) {
      memoryStore.sensorReadings = dbReadings.map((r) => ({
        ...r,
        id: String(r._id)
      }));
    }
    if (dbUsers.length > 0) {
      memoryStore.users = dbUsers.map((u) => ({
        ...u,
        id: String(u._id)
      }));
    }
    if (dbAlerts.length > 0) {
      memoryStore.alerts = dbAlerts.map((a) => ({
        ...a,
        id: String(a._id)
      }));
    }
    if (dbLogs.length > 0) {
      memoryStore.maintenanceLogs = dbLogs.map((l) => ({
        ...l,
        id: l.ticketId || String(l._id)
      }));
    }
    if (dbBleDevices.length > 0) {
      memoryStore.bluetoothDevices = dbBleDevices.map((d) => ({
        ...d,
        id: d.deviceId || String(d._id)
      }));
    }
    if (dbPredictions.length > 0) {
      memoryStore.predictions = dbPredictions.map((p) => ({
        ...p,
        id: String(p._id)
      }));
    }
    if (dbReports.length > 0) {
      memoryStore.reports = dbReports.map((r) => (
        r.dataSnapshot && typeof r.dataSnapshot === 'object' && r.dataSnapshot.reportId
          ? r.dataSnapshot
          : { ...r, id: r.reportId || String(r._id) }
      ));
    }

    console.log(
      `[MaintHub DB] Hydrated ${memoryStore.machines.length} machines, ${memoryStore.sensorReadings.length} readings, ${memoryStore.users.length} users, ${memoryStore.alerts.length} alerts, ${memoryStore.maintenanceLogs.length} logs, ${memoryStore.bluetoothDevices.length} BLE devices, ${memoryStore.predictions.length} predictions, ${memoryStore.reports.length} reports from MongoDB.`
    );
  } catch (err) {
    console.error('[MaintHub DB] Hydration error:', err.message);
  }
}

// Start Server
const PORT = process.env.PORT || 5000;
server.listen(PORT, '0.0.0.0', async () => {
  console.log(`=======================================================`);
  console.log(`MaintHub AI Predictive Maintenance Platform Backend`);
  console.log(`Port: http://0.0.0.0:${PORT}`);
  console.log(`WebSocket Stream: Enabled (Simulator: ${ENABLE_BACKEND_SIMULATOR ? 'ON' : 'OFF - Real Hardware Mode'})`);
  console.log(`=======================================================`);
  
  await connectDB();
  await hydrateMemoryStoreFromDB();
});

module.exports = { app, server, io };
