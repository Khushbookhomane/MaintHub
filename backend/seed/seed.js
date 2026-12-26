require('dotenv').config({ path: __dirname + '/../.env' });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../src/models/User');
const Machine = require('../src/models/Machine');
const BluetoothDevice = require('../src/models/BluetoothDevice');
const SensorReading = require('../src/models/SensorReading');
const Alert = require('../src/models/Alert');
const MaintenanceLog = require('../src/models/MaintenanceLog');
const memoryStore = require('../src/config/memoryStore');

async function seedDatabase() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/mainthub';
  
  if (mongoUri.includes('<db_password>') || mongoUri.includes('<password>')) {
    console.error('❌ [MAINTHUB Seed] Error: Your MONGO_URI in backend/.env still contains the placeholder "<db_password>".');
    console.error('👉 Please replace "<db_password>" with your actual MongoDB Atlas database password.');
    process.exit(1);
  }

  if (mongoUri.includes('admin:mainthub2026@cluster0.mongodb.net')) {
    console.error('❌ [MAINTHUB Seed] Error: "cluster0.mongodb.net" is a placeholder URL.');
    console.error('👉 Please paste your actual MongoDB Atlas cluster URI in backend/.env (e.g. cluster0.8yqlkof.mongodb.net).');
    process.exit(1);
  }

  console.log(`🌱 [MAINTHUB Seed] Connecting to MongoDB: ${mongoUri.includes('@') ? mongoUri.replace(/:([^:@]+)@/, ':****@') : mongoUri}`);

  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
    console.log('✅ Connected to MongoDB. Clearing existing collections...');

    await Promise.all([
      User.deleteMany({}),
      Machine.deleteMany({}),
      BluetoothDevice.deleteMany({}),
      SensorReading.deleteMany({}),
      Alert.deleteMany({}),
      MaintenanceLog.deleteMany({})
    ]);

    console.log('📦 Seeding 5 Industrial Role Users...');
    const seededPasswordHash = await bcrypt.hash('password123', 10);
    await User.insertMany(memoryStore.users.map(u => ({ ...u, password: seededPasswordHash })));

    console.log('📦 Seeding Machine Fleet...');
    await Machine.insertMany(memoryStore.machines);

    console.log('📦 Seeding ESP32 Bluetooth Nodes...');
    await BluetoothDevice.insertMany(memoryStore.bluetoothDevices);

    console.log('📦 Seeding Historical Sensor Readings...');
    await SensorReading.insertMany(memoryStore.sensorReadings.slice(0, 100));

    console.log('📦 Seeding Active Alerts...');
    await Alert.insertMany(memoryStore.alerts);

    console.log('📦 Seeding Maintenance Work Orders...');
    await MaintenanceLog.insertMany(memoryStore.maintenanceLogs);

    console.log('🎉 [MAINTHUB Seed] Database seeded successfully into MongoDB Atlas!');
    process.exit(0);
  } catch (error) {
    console.error('❌ [MAINTHUB Seed] Seeding error:', error.message);
    if (error.message.includes('querySrv') || error.message.includes('ECONNREFUSED')) {
      console.log('\n💡 Troubleshooting Tips:');
      console.log('1. Ensure your MongoDB Atlas Network Access allows your IP (Add "0.0.0.0/0" in Atlas -> Network Access -> IP Access List).');
      console.log('2. Verify the username and password in backend/.env are correct.');
      console.log('3. Ensure your MongoDB URI includes the database name: ...mongodb.net/mainthub?retryWrites=true&w=majority');
    }
    process.exit(1);
  }
}

seedDatabase();
