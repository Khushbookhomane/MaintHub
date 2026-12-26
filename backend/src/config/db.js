const mongoose = require('mongoose');

let isConnected = false;
let useMockStore = false;

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/mainthub';

  try {
    console.log(`[MAINTHUB DB] Connecting to MongoDB at: ${mongoUri.includes('@') ? mongoUri.replace(/:([^:@]+)@/, ':****@') : mongoUri}...`);
    
    // Attempt Mongoose connection with timeout
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
    });

    isConnected = true;
    useMockStore = false;
    console.log('✅ [MAINTHUB DB] MongoDB Connected Successfully!');
  } catch (error) {
    console.warn('⚠️ [MAINTHUB DB] MongoDB connection could not be established:');
    console.warn(`   Error: ${error.message}`);
    console.warn('💡 [MAINTHUB DB] Switching to High-Performance In-Memory Data Store so all APIs, Telemetry, and AI functions work immediately without interruption!');
    console.warn('💡 [MAINTHUB DB] You can update your MongoDB Database URL anytime in backend/.env');
    
    isConnected = false;
    useMockStore = true;
  }

  mongoose.connection.on('error', (err) => {
    console.error(`❌ [MAINTHUB DB] MongoDB runtime error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    if (isConnected) {
      console.warn('⚠️ [MAINTHUB DB] MongoDB disconnected. Attempting reconnection...');
      isConnected = false;
    }
  });

  return { isConnected, useMockStore };
};

const getDBStatus = () => {
  return {
    connected: isConnected,
    mode: useMockStore ? 'In-Memory Resilient Store (Active)' : 'MongoDB Connected (Active)',
    uri: process.env.MONGO_URI ? (process.env.MONGO_URI.includes('@') ? process.env.MONGO_URI.replace(/:([^:@]+)@/, ':****@') : process.env.MONGO_URI) : 'mongodb://localhost:27017/mainthub'
  };
};

module.exports = { connectDB, getDBStatus, isConnected: () => isConnected, useMockStore: () => useMockStore };
