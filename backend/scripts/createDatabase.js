/**
 * Create and initialize a new MongoDB database for MaintHub.
 *
 * Usage:
 *   node scripts/createDatabase.js <dbNameOrUri> [--seed] [--set-env]
 *
 * Examples:
 *   node scripts/createDatabase.js mainthub_prod
 *   node scripts/createDatabase.js mainthub_demo --seed
 *   node scripts/createDatabase.js mainthub_prod --seed --set-env
 *   node scripts/createDatabase.js "mongodb://127.0.0.1:27017/mainthub_v2" --seed
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const MODELS = [
  require('../src/models/User'),
  require('../src/models/Machine'),
  require('../src/models/BluetoothDevice'),
  require('../src/models/SensorReading'),
  require('../src/models/Alert'),
  require('../src/models/MaintenanceLog'),
  require('../src/models/Prediction'),
  require('../src/models/Report')
];

const DB_NAME_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

/**
 * Parse CLI arguments into target database/URI and behavior flags.
 */
function parseArgs(argv) {
  const flags = new Set(argv.filter((arg) => arg.startsWith('-')));
  const positional = argv.filter((arg) => !arg.startsWith('-'));

  return {
    target: positional[0] || 'mainthub_new',
    seed: flags.has('--seed'),
    setEnv: flags.has('--set-env'),
    help: flags.has('--help') || flags.has('-h')
  };
}

/**
 * Mask password credentials inside a MongoDB URI before printing to stdout.
 */
function maskMongoUri(uri) {
  return uri.replace(/(mongodb(?:\+srv)?:\/\/[^:]+:)([^@]+)(@)/i, '$1****$3');
}

/**
 * Resolve either a plain database name or a full MongoDB URI into { uri, dbName }.
 */
function resolveConnectionTarget(target) {
  if (/^mongodb(\+srv)?:\/\//i.test(target)) {
    const match = target.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?/#]+)/i);
    const dbName = match ? decodeURIComponent(match[1].trim()) : '';
    if (!dbName) {
      throw new Error('MongoDB URI must include a database name in the path (e.g. .../mainthub_new).');
    }
    return { uri: target, dbName };
  }

  if (!DB_NAME_REGEX.test(target)) {
    throw new Error(
      `Invalid database name "${target}". Use 1-64 letters, numbers, underscores, or hyphens (or pass a full mongodb:// URI).`
    );
  }

  return {
    uri: `mongodb://127.0.0.1:27017/${target}`,
    dbName: target
  };
}

/**
 * Ensure every MaintHub Mongoose collection and its schema indexes exist in the target database.
 */
async function initializeCollections(models) {
  const summary = [];

  for (const model of models) {
    const collectionName = model.collection.name;
    try {
      await model.createCollection();
    } catch (err) {
      // Ignore NamespaceExists (code 48) when re-running on an existing database
      if (err && err.code !== 48 && err.codeName !== 'NamespaceExists') {
        throw err;
      }
    }
    await model.syncIndexes();
    const count = await model.countDocuments();
    summary.push({ collection: collectionName, documents: count });
  }

  return summary;
}

/**
 * Run the existing MaintHub seed script against the newly created database URI.
 */
function runSeedScript(targetUri) {
  const seedScriptPath = path.join(__dirname, '..', 'seed', 'seed.js');
  execFileSync(process.execPath, [seedScriptPath], {
    stdio: 'inherit',
    env: { ...process.env, MONGO_URI: targetUri }
  });
}

/**
 * Update or append MONGO_URI in backend/.env cleanly.
 */
function updateEnvMongoUri(envPath, newUri) {
  const line = `MONGO_URI=${newUri}`;
  if (!fs.existsSync(envPath)) {
    fs.writeFileSync(envPath, `${line}\n`, 'utf8');
    return;
  }

  const content = fs.readFileSync(envPath, 'utf8');
  const updated = /^MONGO_URI=.*$/m.test(content)
    ? content.replace(/^MONGO_URI=.*$/m, line)
    : `${content.trimEnd()}\n${line}\n`;

  fs.writeFileSync(envPath, updated, 'utf8');
}

function printUsage() {
  console.log([
    'Usage: npm run db:create -- <dbNameOrUri> [--seed] [--set-env]',
    '',
    'Options:',
    '  <dbNameOrUri>  New database name (default: mainthub_new) or full MongoDB URI',
    '  --seed         Populate demo users, machines, BLE devices, readings, alerts, and logs',
    '  --set-env      Update backend/.env MONGO_URI to use the new database',
    '  --help, -h     Show this help message'
  ].join('\n'));
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printUsage();
    return;
  }

  const { uri, dbName } = resolveConnectionTarget(options.target);
  console.log(`[MAINTHUB DB] Creating/initializing database "${dbName}" at ${maskMongoUri(uri)}...`);

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  const collectionsBeforeSeed = await initializeCollections(MODELS);
  await mongoose.disconnect();

  if (options.seed) {
    console.log(`\n[MAINTHUB DB] Seeding base MaintHub data into "${dbName}"...`);
    runSeedScript(uri);
  }

  // Re-check document counts so the final table reflects seeded data if --seed ran
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  const finalSummary = [];
  for (const item of collectionsBeforeSeed) {
    const count = await mongoose.connection.db.collection(item.collection).countDocuments();
    finalSummary.push({ collection: item.collection, documents: count });
  }
  await mongoose.disconnect();

  console.log(`\n[MAINTHUB DB] Database "${dbName}" is ready with ${finalSummary.length} collections:`);
  console.table(finalSummary);

  const envPath = path.join(__dirname, '..', '.env');
  if (options.setEnv) {
    updateEnvMongoUri(envPath, uri);
    console.log(`[MAINTHUB DB] Updated backend/.env MONGO_URI -> ${maskMongoUri(uri)}`);
  } else {
    console.log(`To connect the MaintHub backend to "${dbName}", set in backend/.env:`);
    console.log(`MONGO_URI=${maskMongoUri(uri)}`);
    console.log('Or re-run with --set-env to update backend/.env automatically.');
  }
}

main().catch(async (err) => {
  console.error('[MAINTHUB DB] Failed to create database:', err.message);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore cleanup error
  }
  process.exit(1);
});
