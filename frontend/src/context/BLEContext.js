import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback
} from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import apiClient from '../api/client';

const BLEContext = createContext();

export const ESP32_SERVICE_UUID = '4fafc201-1fb5-459e-8fcc-c5c9c331914b';
export const ESP32_CHAR_UUID = 'beb5483e-36e1-4688-b7f5-ea07361b26a8';
export const ESP32_NAME_PREFIXES = ['ESP32-MAINTHUB', 'ESP32-MEINTHUB'];

const SCAN_TIMEOUT_MS = 12000;
const CONNECT_TIMEOUT_MS = 12000;
const REQUESTED_MTU = 512;
const MAX_RECONNECT_ATTEMPTS = 5;
const RECONNECT_DELAYS_MS = [2000, 4000, 8000, 12000, 15000];
const MAX_RX_BUFFER_BYTES = 4096;
const MAX_FAILED_QUEUE = 15;

// Pure-JS Base64 -> UTF-8 decoder (safe across Hermes, JSC, and V8 without polyfills)
const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const decodeBase64ToUtf8 = (base64) => {
  if (!base64 || typeof base64 !== 'string') return '';
  const clean = base64.replace(/[^A-Za-z0-9+/=]/g, '');
  const bytes = [];

  for (let i = 0; i < clean.length; i += 4) {
    const c1 = BASE64_CHARS.indexOf(clean[i]);
    const c2 = BASE64_CHARS.indexOf(clean[i + 1]);
    const c3 = clean[i + 2] === '=' ? -1 : BASE64_CHARS.indexOf(clean[i + 2]);
    const c4 = clean[i + 3] === '=' ? -1 : BASE64_CHARS.indexOf(clean[i + 3]);

    if (c1 < 0 || c2 < 0) break;
    bytes.push((c1 << 2) | (c2 >> 4));
    if (c3 >= 0) bytes.push(((c2 & 15) << 4) | (c3 >> 2));
    if (c4 >= 0) bytes.push(((c3 & 3) << 6) | c4);
  }

  if (typeof TextDecoder !== 'undefined') {
    try {
      return new TextDecoder('utf-8').decode(new Uint8Array(bytes));
    } catch (_) {}
  }

  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i]);
  }
  try {
    return decodeURIComponent(escape(out));
  } catch (_) {
    return out;
  }
};

const matchesEsp32Prefix = (name) => {
  if (!name || typeof name !== 'string') return false;
  const upper = name.trim().toUpperCase();
  return ESP32_NAME_PREFIXES.some((prefix) => upper.startsWith(prefix));
};

const matchesEsp32Device = (device) => {
  if (!device) return false;
  const candidateName = (device.localName || device.name || '').trim().toUpperCase();
  if (
    matchesEsp32Prefix(candidateName) ||
    candidateName.includes('MAINTHUB') ||
    candidateName.includes('MEINTHUB')
  ) {
    return true;
  }
  const uuids = Array.isArray(device.serviceUUIDs) ? device.serviceUUIDs : [];
  return uuids.some((u) => String(u).toLowerCase() === ESP32_SERVICE_UUID.toLowerCase());
};

const inferMachineIdFromName = (name) => {
  if (!name || typeof name !== 'string') return 'LATHE_001';
  const upper = name.trim().toUpperCase();
  for (const prefix of ESP32_NAME_PREFIXES) {
    if (upper.startsWith(`${prefix}-`)) {
      const suffix = upper.slice(prefix.length + 1).trim();
      if (suffix) return suffix;
    }
  }
  return 'LATHE_001';
};

const isFiniteNumber = (val) => typeof val === 'number' && Number.isFinite(val);
const isNumberOrNull = (val) => val === null || isFiniteNumber(val);

const resolveValidTimestamp = (rawTs) => {
  if (typeof rawTs === 'string' && rawTs.trim().length > 0) {
    const parsed = Date.parse(rawTs);
    if (!Number.isNaN(parsed) && new Date(parsed).getUTCFullYear() >= 2024) {
      return new Date(parsed).toISOString();
    }
  }
  return new Date().toISOString();
};

const validateTelemetryPacket = (raw, fallbackDeviceId) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, reason: 'Payload is not a JSON object' };
  }

  if (typeof raw.machine_id !== 'string' || !raw.machine_id.trim()) {
    return { valid: false, reason: 'Missing or invalid machine_id' };
  }

  if (!isNumberOrNull(raw.temperature) || !isNumberOrNull(raw.humidity)) {
    return { valid: false, reason: 'Invalid temperature or humidity type' };
  }

  if (
    !isNumberOrNull(raw.vibration_x) ||
    !isNumberOrNull(raw.vibration_y) ||
    !isNumberOrNull(raw.vibration_z) ||
    !isNumberOrNull(raw.vibration_rms)
  ) {
    return { valid: false, reason: 'Invalid vibration numeric fields' };
  }

  if (!isFiniteNumber(raw.rpm) || raw.rpm < 0) {
    return { valid: false, reason: 'Invalid rpm value' };
  }

  if (raw.hall_value !== undefined && !isFiniteNumber(raw.hall_value)) {
    return { valid: false, reason: 'Invalid hall_value' };
  }

  if (raw.magnet_detected !== undefined && typeof raw.magnet_detected !== 'boolean') {
    return { valid: false, reason: 'Invalid magnet_detected flag' };
  }

  const packet = {
    machine_id: raw.machine_id.trim().toUpperCase(),
    device_id:
      typeof raw.device_id === 'string' && raw.device_id.trim()
        ? raw.device_id.trim()
        : fallbackDeviceId || 'ESP32_MAINTHUB',
    temperature: raw.temperature === null ? null : Number(raw.temperature.toFixed(2)),
    humidity: raw.humidity === null ? null : Number(raw.humidity.toFixed(1)),
    vibration_x: raw.vibration_x === null ? null : Number(raw.vibration_x.toFixed(3)),
    vibration_y: raw.vibration_y === null ? null : Number(raw.vibration_y.toFixed(3)),
    vibration_z: raw.vibration_z === null ? null : Number(raw.vibration_z.toFixed(3)),
    vibration_rms: raw.vibration_rms === null ? null : Number(raw.vibration_rms.toFixed(3)),
    hall_value: raw.hall_value !== undefined ? Math.round(raw.hall_value) : null,
    magnet_detected: raw.magnet_detected !== undefined ? raw.magnet_detected : false,
    rpm: Math.round(raw.rpm),
    timestamp: resolveValidTimestamp(raw.timestamp)
  };

  return { valid: true, packet };
};

export const BLEProvider = ({ children }) => {
  // Single source of truth for BLE & telemetry state
  const [isConnected, setIsConnected] = useState(false);
  const [activeDevice, setActiveDevice] = useState(null);
  const [discoveredDevices, setDiscoveredDevices] = useState([]);
  const [nearbyBleDevices, setNearbyBleDevices] = useState([]);
  const [sensorData, setSensorData] = useState(null);
  const [packetCount, setPacketCount] = useState(0);
  const [lastPacketTime, setLastPacketTime] = useState(null);
  const [rawLogs, setRawLogs] = useState([]);
  const [connectionError, setConnectionError] = useState(null);

  // Operational lifecycle state
  const [isScanning, setIsScanning] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [reconnectAttempt, setReconnectAttempt] = useState(0);
  const [autoReconnect, setAutoReconnect] = useState(true);
  const [bluetoothState, setBluetoothState] = useState(
    Platform.OS === 'web' ? 'Unsupported' : 'Unknown'
  );
  const [permissionStatus, setPermissionStatus] = useState('unknown');
  const [commStatus, setCommStatus] = useState('IDLE');
  const [isPaused, setIsPaused] = useState(false);
  const [backendSyncStatus, setBackendSyncStatus] = useState('IDLE');
  const [backendSyncError, setBackendSyncError] = useState(null);
  const [queuedPacketsCount, setQueuedPacketsCount] = useState(0);

  // Separate demo simulation mode (strictly OFF by default in production)
  const [isSimulationEnabled, setIsSimulationEnabled] = useState(false);
  const [simulationMode, setSimulationMode] = useState('NORMAL');
  const [simSeverity, setSimSeverity] = useState(1.0);

  // Internal refs for cleanup, subscriptions & non-stale callbacks
  const bleManagerRef = useRef(null);
  const scanTimeoutRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const monitorSubRef = useRef(null);
  const disconnectSubRef = useRef(null);
  const stateSubRef = useRef(null);
  const connectedBleDeviceRef = useRef(null);
  const lastTargetDeviceRef = useRef(null);
  const manualDisconnectRef = useRef(false);
  const rxBufferRef = useRef('');
  const bluetoothStateRef = useRef(bluetoothState);
  const autoReconnectRef = useRef(autoReconnect);
  const isPausedRef = useRef(isPaused);
  const failedPacketsRef = useRef([]);
  const isFlushingQueueRef = useRef(false);
  const rawScanCountRef = useRef(0);
  const matchedScanCountRef = useRef(0);

  useEffect(() => {
    bluetoothStateRef.current = bluetoothState;
  }, [bluetoothState]);

  useEffect(() => {
    autoReconnectRef.current = autoReconnect;
  }, [autoReconnect]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  const addLog = useCallback((type, message, data = null) => {
    if (isPausedRef.current && type === 'BLE_RX') return;
    const entry = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      timestamp: new Date().toLocaleTimeString(),
      type,
      message,
      data
    };
    setRawLogs((prev) => [entry, ...prev.slice(0, 99)]);
  }, []);

  const getBleManager = useCallback(() => {
    if (Platform.OS === 'web') {
      return null;
    }
    if (bleManagerRef.current) {
      return bleManagerRef.current;
    }
    try {
      const { BleManager } = require('react-native-ble-plx');
      bleManagerRef.current = new BleManager();
      return bleManagerRef.current;
    } catch (err) {
      const msg =
        'Native BLE module unavailable. Install and run the Expo Development Build (npx expo run:android) on an Android device; Expo Go does not include react-native-ble-plx.';
      setConnectionError(msg);
      setCommStatus('ERROR');
      addLog('ERROR', msg);
      return null;
    }
  }, [addLog]);

  const clearTimers = useCallback(() => {
    if (scanTimeoutRef.current) {
      clearTimeout(scanTimeoutRef.current);
      scanTimeoutRef.current = null;
    }
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
  }, []);

  const cleanupDeviceSubscriptions = useCallback(() => {
    if (monitorSubRef.current) {
      try {
        monitorSubRef.current.remove();
      } catch (_) {}
      monitorSubRef.current = null;
    }
    if (disconnectSubRef.current) {
      try {
        disconnectSubRef.current.remove();
      } catch (_) {}
      disconnectSubRef.current = null;
    }
    rxBufferRef.current = '';
  }, []);

  const flushFailedQueue = useCallback(async () => {
    if (isFlushingQueueRef.current || failedPacketsRef.current.length === 0) return;
    isFlushingQueueRef.current = true;
    try {
      while (failedPacketsRef.current.length > 0) {
        const nextPacket = failedPacketsRef.current[0];
        await apiClient.post('/sensors/ingest', nextPacket);
        failedPacketsRef.current.shift();
        setQueuedPacketsCount(failedPacketsRef.current.length);
      }
    } catch (_) {
      // Stop flushing on first failure; next live packet will retry
    } finally {
      isFlushingQueueRef.current = false;
    }
  }, []);

  const sendPacketToBackend = useCallback(
    async (packet) => {
      try {
        const res = await apiClient.post('/sensors/ingest', packet);
        setBackendSyncStatus('SYNCED');
        setBackendSyncError(null);
        if (res?.data?.persistedToMongo === false) {
          addLog('WARN', 'Backend ingested packet into memory store (MongoDB disconnected).');
        }
        if (failedPacketsRef.current.length > 0) {
          flushFailedQueue();
        }
      } catch (err) {
        const status = err.response?.status;
        const serverMsg = err.response?.data?.message || err.message || 'Backend request failed';
        const errorSummary = status ? `HTTP ${status}: ${serverMsg}` : serverMsg;
        setBackendSyncStatus('ERROR');
        setBackendSyncError(errorSummary);
        console.warn('[BLEContext] /sensors/ingest failed:', errorSummary);
        addLog('ERROR', `Backend sync failed (${errorSummary})`);

        // Queue for retry on network/5xx errors (skip 4xx validation errors)
        if (!status || status >= 500) {
          if (failedPacketsRef.current.length >= MAX_FAILED_QUEUE) {
            failedPacketsRef.current.shift();
          }
          failedPacketsRef.current.push(packet);
          setQueuedPacketsCount(failedPacketsRef.current.length);
        }
      }
    },
    [addLog, flushFailedQueue]
  );

  const handleValidatedPacket = useCallback(
    (packet) => {
      const rxTime = new Date().toLocaleTimeString();
      setSensorData(packet);
      setPacketCount((c) => c + 1);
      setLastPacketTime(rxTime);
      setCommStatus('RECEIVING');
      setConnectionError(null);

      if (packet.temperature === null || packet.humidity === null) {
        addLog('WARN', `[${packet.machine_id}] DHT11 reading unavailable (null) in packet`);
      }

      const summary = `[${packet.machine_id}] T:${
        packet.temperature !== null ? `${packet.temperature}°C` : 'N/A'
      } H:${packet.humidity !== null ? `${packet.humidity}%` : 'N/A'} RPM:${
        packet.rpm
      } RMS:${packet.vibration_rms !== null ? `${packet.vibration_rms}m/s²` : 'N/A'} Hall:${
        packet.hall_value ?? 'N/A'
      }`;

      addLog('BLE_RX', summary, packet);
      sendPacketToBackend(packet);
    },
    [addLog, sendPacketToBackend]
  );

  const processIncomingBleChunk = useCallback(
    (base64Value, deviceLabel) => {
      const decoded = decodeBase64ToUtf8(base64Value);
      if (!decoded) return;

      rxBufferRef.current += decoded;
      if (rxBufferRef.current.length > MAX_RX_BUFFER_BYTES) {
        addLog('WARN', 'BLE RX buffer overflow; resetting partial frame.');
        rxBufferRef.current = '';
        return;
      }

      const frames = [];
      if (rxBufferRef.current.includes('\n')) {
        const parts = rxBufferRef.current.split('\n');
        rxBufferRef.current = parts.pop() || '';
        for (const part of parts) {
          const trimmed = part.trim();
          if (trimmed) frames.push(trimmed);
        }
      } else {
        const trimmed = rxBufferRef.current.trim();
        if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
          try {
            JSON.parse(trimmed);
            frames.push(trimmed);
            rxBufferRef.current = '';
          } catch (_) {
            // Wait for remaining fragmented chunks
          }
        }
      }

      for (const frame of frames) {
        try {
          const parsed = JSON.parse(frame);
          const check = validateTelemetryPacket(parsed, deviceLabel);
          if (!check.valid) {
            addLog('WARN', `Rejected invalid BLE packet: ${check.reason}`);
            continue;
          }
          handleValidatedPacket(check.packet);
        } catch (parseErr) {
          addLog('WARN', `Malformed JSON frame ignored: ${parseErr.message}`);
        }
      }
    },
    [addLog, handleValidatedPacket]
  );

  const requestAndroidBlePermissions = useCallback(async () => {
    if (Platform.OS !== 'android') {
      setPermissionStatus('granted');
      return true;
    }

    try {
      const apiLevel = Number(Platform.Version) || 0;
      const requiredPerms =
        apiLevel >= 31
          ? [
              PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
              PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
              PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
            ]
          : [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];

      const results = await PermissionsAndroid.requestMultiple(requiredPerms);
      const allGranted = requiredPerms.every(
        (perm) => results[perm] === PermissionsAndroid.RESULTS.GRANTED
      );

      if (allGranted) {
        setPermissionStatus('granted');
        return true;
      }

      const permanentlyDenied = requiredPerms.some(
        (perm) => results[perm] === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN
      );
      setPermissionStatus('denied');
      const msg = permanentlyDenied
        ? 'Bluetooth permission permanently denied. Enable Nearby Devices / Bluetooth permission in Android Settings.'
        : 'Bluetooth permissions are required to scan and connect to the ESP32 node.';
      setConnectionError(msg);
      setCommStatus('ERROR');
      addLog('ERROR', msg);
      return false;
    } catch (err) {
      setPermissionStatus('denied');
      const msg = `Permission request failed: ${err.message}`;
      setConnectionError(msg);
      addLog('ERROR', msg);
      return false;
    }
  }, [addLog]);

  // Monitor Bluetooth adapter state across app lifecycle
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const manager = getBleManager();
    if (!manager) return;

    stateSubRef.current = manager.onStateChange((state) => {
      setBluetoothState(state);
      bluetoothStateRef.current = state;

      if (state === 'PoweredOn') {
        setConnectionError((prev) =>
          prev && prev.toLowerCase().includes('bluetooth is') ? null : prev
        );
        addLog('INFO', 'Android Bluetooth adapter is PoweredOn.');
      } else if (state === 'PoweredOff') {
        const msg = 'Bluetooth is turned OFF. Please enable Bluetooth on your Android device.';
        setConnectionError(msg);
        setIsScanning(false);
        setIsConnecting(false);
        setIsReconnecting(false);
        setIsConnected(false);
        setCommStatus('DISCONNECTED');
        cleanupDeviceSubscriptions();
        connectedBleDeviceRef.current = null;
        addLog('WARN', msg);
      } else if (state === 'Unauthorized') {
        const msg = 'Bluetooth permission unauthorized. Grant Nearby Devices permission in Settings.';
        setConnectionError(msg);
        setPermissionStatus('denied');
        addLog('ERROR', msg);
      } else if (state === 'Unsupported') {
        const msg = 'Bluetooth Low Energy is not supported on this device.';
        setConnectionError(msg);
        addLog('ERROR', msg);
      }
    }, true);

    return () => {
      clearTimers();
      cleanupDeviceSubscriptions();
      if (stateSubRef.current) {
        try {
          stateSubRef.current.remove();
        } catch (_) {}
        stateSubRef.current = null;
      }
      if (connectedBleDeviceRef.current && bleManagerRef.current) {
        bleManagerRef.current
          .cancelDeviceConnection(connectedBleDeviceRef.current.id)
          .catch(() => {});
      }
      if (bleManagerRef.current) {
        try {
          bleManagerRef.current.stopDeviceScan();
          bleManagerRef.current.destroy();
        } catch (_) {}
        bleManagerRef.current = null;
      }
    };
  }, [addLog, cleanupDeviceSubscriptions, clearTimers, getBleManager]);

  const connectDeviceRef = useRef(null);
  const stopScan = useCallback(() => {
    if (scanTimeoutRef.current) {
      clearTimeout(scanTimeoutRef.current);
      scanTimeoutRef.current = null;
    }
    const manager = bleManagerRef.current;
    if (manager) {
      try {
        manager.stopDeviceScan();
      } catch (_) {}
    }
    setIsScanning(false);
  }, []);

  const scanDevices = useCallback(async () => {
    setConnectionError(null);

    if (Platform.OS === 'web') {
      const msg =
        'Real ESP32 BLE scanning requires the Android Development Build. Enable Demo Simulation Mode only if testing UI without hardware.';
      setConnectionError(msg);
      addLog('WARN', msg);
      return;
    }

    // Switching to real hardware scan disables simulation mode
    if (isSimulationEnabled) {
      setIsSimulationEnabled(false);
    }

    const manager = getBleManager();
    if (!manager) return;

    const permsOk = await requestAndroidBlePermissions();
    if (!permsOk) return;

    const currentState = await manager.state();
    setBluetoothState(currentState);
    if (currentState !== 'PoweredOn') {
      const msg = `Cannot scan: Bluetooth adapter state is "${currentState}". Enable Bluetooth and try again.`;
      setConnectionError(msg);
      setCommStatus('ERROR');
      addLog('ERROR', msg);
      return;
    }

    stopScan();

    // Check devices already connected at Android OS GATT level (they stop advertising once connected)
    let osConnectedMatches = [];
    try {
      const osConnected = await manager.connectedDevices([ESP32_SERVICE_UUID]);
      osConnectedMatches = (osConnected || []).map((dev) => {
        const devName = dev.localName || dev.name || `ESP32-MAINTHUB (${dev.id.slice(-5)})`;
        return {
          id: dev.id,
          name: devName,
          rssi: typeof dev.rssi === 'number' ? dev.rssi : null,
          mtu: dev.mtu || null,
          pairedMachineId: inferMachineIdFromName(devName),
          isConnectable: true,
          status: connectedBleDeviceRef.current?.id === dev.id ? 'Connected' : 'Available'
        };
      });
    } catch (_) {}

    setDiscoveredDevices((prev) => {
      const base = connectedBleDeviceRef.current
        ? prev.filter((d) => d.id === connectedBleDeviceRef.current.id)
        : [];
      const merged = [...base];
      for (const item of osConnectedMatches) {
        if (!merged.some((d) => d.id === item.id)) {
          merged.push(item);
        }
      }
      return merged;
    });

    if (osConnectedMatches.length > 0 && !connectedBleDeviceRef.current) {
      addLog('INFO', `Found already-connected OS BLE device: ${osConnectedMatches[0].name}. Attaching...`);
      connectDeviceRef.current?.(osConnectedMatches[0]);
      return;
    }

    rawScanCountRef.current = 0;
    matchedScanCountRef.current = 0;
    setNearbyBleDevices([]);

    setIsScanning(true);
    setCommStatus('SCANNING');
    addLog('INFO', 'Scanning BLE devices (LowLatency) for ESP32-MAINTHUB / ESP32-MEINTHUB...');

    manager.startDeviceScan(
      null,
      { allowDuplicates: true, scanMode: 2, callbackType: 1 },
      (error, device) => {
      if (error) {
        const rawErr = error.message || 'Unknown scan failure';
        const msg = rawErr.toLowerCase().includes('location')
          ? 'Enable Location (GPS) on your Android phone for BLE scanning, then scan again.'
          : `BLE scan error: ${rawErr}`;
        setConnectionError(msg);
        setCommStatus('ERROR');
        setIsScanning(false);
        addLog('ERROR', msg);
        return;
      }

      if (!device) return;
      rawScanCountRef.current += 1;

      const rawName = (device.localName || device.name || '').trim();
      const isMatch = matchesEsp32Device(device);

      if (!isMatch) {
        if (rawName) {
          setNearbyBleDevices((prev) => {
            const idx = prev.findIndex((d) => d.id === device.id);
            const entry = {
              id: device.id,
              name: rawName,
              rssi: typeof device.rssi === 'number' ? device.rssi : null,
              pairedMachineId: 'LATHE_001',
              isConnectable: device.isConnectable,
              serviceUUIDs: device.serviceUUIDs || [],
              status: connectedBleDeviceRef.current?.id === device.id ? 'Connected' : 'Available'
            };
            if (idx === -1) return [entry, ...prev.slice(0, 29)];
            const next = [...prev];
            next[idx] = { ...next[idx], ...entry };
            return next;
          });
        }
        return;
      }

      matchedScanCountRef.current += 1;
      const candidateName = rawName || `ESP32-MAINTHUB (${device.id.slice(-5)})`;

      const pairedMachineId = inferMachineIdFromName(candidateName);
      const isCurrentlyActive = connectedBleDeviceRef.current?.id === device.id;

      const formatted = {
        id: device.id,
        name: candidateName,
        rssi: typeof device.rssi === 'number' ? device.rssi : null,
        mtu: device.mtu || null,
        pairedMachineId,
        isConnectable: device.isConnectable,
        status: isCurrentlyActive ? 'Connected' : 'Available'
      };

      setDiscoveredDevices((prev) => {
        const idx = prev.findIndex((d) => d.id === device.id);
        if (idx === -1) {
          addLog('INFO', `Discovered ESP32 node: ${candidateName} (${device.id})`);
          return [formatted, ...prev];
        }
        const updated = [...prev];
        updated[idx] = { ...updated[idx], ...formatted };
        return updated;
      });
    });

    scanTimeoutRef.current = setTimeout(() => {
      stopScan();
      setCommStatus((prev) => (prev === 'SCANNING' ? (isConnected ? 'CONNECTED' : 'IDLE') : prev));
      addLog(
        'INFO',
        `BLE scan finished: ${rawScanCountRef.current} packets seen, ${matchedScanCountRef.current} MaintHub matches.`
      );
    }, SCAN_TIMEOUT_MS);
  }, [
    addLog,
    getBleManager,
    isConnected,
    isSimulationEnabled,
    requestAndroidBlePermissions,
    stopScan
  ]);

  const scheduleReconnectRef = useRef(null);

  const connectDevice = useCallback(
    async (device, isRetryAttempt = false) => {
      if (!device || !device.id) return;

      if (Platform.OS === 'web') {
        const msg = 'Direct BLE GATT connections require the Android Development Build.';
        setConnectionError(msg);
        return;
      }

      const manager = getBleManager();
      if (!manager) return;

      const permsOk = await requestAndroidBlePermissions();
      if (!permsOk) return;

      const adapterState = await manager.state();
      setBluetoothState(adapterState);
      if (adapterState !== 'PoweredOn') {
        const msg = `Cannot connect: Bluetooth is ${adapterState}. Enable Bluetooth first.`;
        setConnectionError(msg);
        setCommStatus('ERROR');
        addLog('ERROR', msg);
        return;
      }

      if (isSimulationEnabled) {
        setIsSimulationEnabled(false);
      }

      manualDisconnectRef.current = false;
      clearTimers();
      stopScan();

      // Disconnect any different existing connection before opening a new one
      if (connectedBleDeviceRef.current && connectedBleDeviceRef.current.id !== device.id) {
        cleanupDeviceSubscriptions();
        try {
          await manager.cancelDeviceConnection(connectedBleDeviceRef.current.id);
        } catch (_) {}
        connectedBleDeviceRef.current = null;
      }

      setIsConnecting(true);
      if (!isRetryAttempt) {
        setIsReconnecting(false);
        setReconnectAttempt(0);
      }
      setConnectionError(null);
      setCommStatus(isRetryAttempt ? 'RECONNECTING' : 'CONNECTING');
      lastTargetDeviceRef.current = device;

      addLog('INFO', `Connecting to ${device.name || device.id}...`);

      try {
        let connected = null;
        try {
          const alreadyConnected = await manager.isDeviceConnected(device.id);
          if (alreadyConnected) {
            const existingList = await manager.connectedDevices([ESP32_SERVICE_UUID]);
            connected = existingList.find((d) => d.id === device.id) || null;
          }
        } catch (_) {}

        if (!connected) {
          connected = await manager.connectToDevice(device.id, {
            autoConnect: false,
            timeout: CONNECT_TIMEOUT_MS
          });
        }

        let negotiatedMtu = connected.mtu || 23;
        try {
          const mtuDevice = await connected.requestMTU(REQUESTED_MTU);
          negotiatedMtu = mtuDevice?.mtu || negotiatedMtu;
          addLog('INFO', `Negotiated BLE MTU: ${negotiatedMtu} bytes`);
        } catch (mtuErr) {
          addLog('WARN', `MTU negotiation fallback (${mtuErr.message}); chunk reassembly active.`);
        }

        await connected.discoverAllServicesAndCharacteristics();

        // Verify target service and characteristic exist on the peripheral
        const services = await connected.services();
        const targetService = services.find(
          (s) => s.uuid.toLowerCase() === ESP32_SERVICE_UUID.toLowerCase()
        );
        if (!targetService) {
          throw new Error(`GATT Service ${ESP32_SERVICE_UUID} not found on device`);
        }

        const characteristics = await targetService.characteristics();
        const targetChar = characteristics.find(
          (c) => c.uuid.toLowerCase() === ESP32_CHAR_UUID.toLowerCase()
        );
        if (!targetChar) {
          throw new Error(`Telemetry Characteristic ${ESP32_CHAR_UUID} not found`);
        }

        cleanupDeviceSubscriptions();
        connectedBleDeviceRef.current = connected;

        disconnectSubRef.current = manager.onDeviceDisconnected(
          connected.id,
          (discError) => {
            cleanupDeviceSubscriptions();
            connectedBleDeviceRef.current = null;
            setIsConnected(false);
            setIsConnecting(false);

            setDiscoveredDevices((prev) =>
              prev.map((d) => (d.id === connected.id ? { ...d, status: 'Available' } : d))
            );

            if (manualDisconnectRef.current) {
              setCommStatus('DISCONNECTED');
              setIsReconnecting(false);
              setReconnectAttempt(0);
              addLog('INFO', `Disconnected safely from ${device.name || connected.id}.`);
              return;
            }

            const reason = discError?.message || 'Connection lost with ESP32 node';
            setConnectionError(reason);
            setCommStatus('DISCONNECTED');
            addLog('WARN', `Unexpected BLE disconnect: ${reason}`);

            if (
              autoReconnectRef.current &&
              bluetoothStateRef.current === 'PoweredOn' &&
              lastTargetDeviceRef.current &&
              scheduleReconnectRef.current
            ) {
              scheduleReconnectRef.current(lastTargetDeviceRef.current, 1);
            }
          }
        );

        monitorSubRef.current = connected.monitorCharacteristicForService(
          ESP32_SERVICE_UUID,
          ESP32_CHAR_UUID,
          (monError, characteristic) => {
            if (monError) {
              // Ignore expected cancellation errors when disconnecting intentionally
              if (manualDisconnectRef.current) return;
              const msg = `BLE notification error: ${monError.message}`;
              setConnectionError(msg);
              addLog('ERROR', msg);
              return;
            }
            if (characteristic?.value) {
              processIncomingBleChunk(characteristic.value, device.name || device.id);
            }
          }
        );

        const activeInfo = {
          id: connected.id,
          name: connected.name || device.name || 'ESP32-MAINTHUB',
          rssi: device.rssi ?? null,
          mtu: negotiatedMtu,
          pairedMachineId: device.pairedMachineId || inferMachineIdFromName(device.name),
          status: 'Connected'
        };

        setActiveDevice(activeInfo);
        lastTargetDeviceRef.current = activeInfo;
        setIsConnected(true);
        setIsConnecting(false);
        setIsReconnecting(false);
        setReconnectAttempt(0);
        setCommStatus('CONNECTED');
        setConnectionError(null);

        setDiscoveredDevices((prev) => {
          const exists = prev.some((d) => d.id === activeInfo.id);
          const mapped = prev.map((d) => ({
            ...d,
            status: d.id === activeInfo.id ? 'Connected' : 'Available'
          }));
          return exists ? mapped : [activeInfo, ...mapped];
        });

        addLog('INFO', `Subscribed to GATT notifications on ${activeInfo.name}`);
      } catch (err) {
        cleanupDeviceSubscriptions();
        if (connectedBleDeviceRef.current?.id === device.id) {
          try {
            await manager.cancelDeviceConnection(device.id);
          } catch (_) {}
          connectedBleDeviceRef.current = null;
        }
        setIsConnecting(false);
        setIsConnected(false);
        const msg = err?.message || 'Failed to connect to ESP32 GATT server';
        setConnectionError(msg);
        setCommStatus('ERROR');
        addLog('ERROR', `Connection failed: ${msg}`);

        if (isRetryAttempt && scheduleReconnectRef.current) {
          throw err;
        }
      }
    },
    [
      addLog,
      cleanupDeviceSubscriptions,
      clearTimers,
      getBleManager,
      isSimulationEnabled,
      processIncomingBleChunk,
      requestAndroidBlePermissions,
      stopScan
    ]
  );

  useEffect(() => {
    connectDeviceRef.current = connectDevice;
  }, [connectDevice]);

  useEffect(() => {
    scheduleReconnectRef.current = (targetDevice, attemptNum) => {
      if (manualDisconnectRef.current || !autoReconnectRef.current) return;
      if (bluetoothStateRef.current !== 'PoweredOn') return;

      if (attemptNum > MAX_RECONNECT_ATTEMPTS) {
        setIsReconnecting(false);
        setReconnectAttempt(0);
        setCommStatus('ERROR');
        const msg = `Reconnection failed after ${MAX_RECONNECT_ATTEMPTS} attempts. Tap Reconnect when ESP32 is powered on.`;
        setConnectionError(msg);
        addLog('ERROR', msg);
        return;
      }

      const delayMs = RECONNECT_DELAYS_MS[attemptNum - 1] || 15000;
      setIsReconnecting(true);
      setReconnectAttempt(attemptNum);
      setCommStatus('RECONNECTING');
      addLog(
        'WARN',
        `Reconnect attempt ${attemptNum}/${MAX_RECONNECT_ATTEMPTS} in ${delayMs / 1000}s...`
      );

      reconnectTimerRef.current = setTimeout(async () => {
        if (manualDisconnectRef.current || bluetoothStateRef.current !== 'PoweredOn') {
          setIsReconnecting(false);
          return;
        }
        try {
          await connectDevice(targetDevice, true);
        } catch (_) {
          if (!manualDisconnectRef.current) {
            scheduleReconnectRef.current?.(targetDevice, attemptNum + 1);
          }
        }
      }, delayMs);
    };
  }, [addLog, connectDevice]);

  const disconnectDevice = useCallback(async () => {
    manualDisconnectRef.current = true;
    clearTimers();
    stopScan();
    cleanupDeviceSubscriptions();
    setIsReconnecting(false);
    setReconnectAttempt(0);
    setIsConnecting(false);

    if (isSimulationEnabled) {
      setIsSimulationEnabled(false);
      setIsConnected(false);
      setActiveDevice(null);
      setCommStatus('DISCONNECTED');
      addLog('WARN', 'Stopped Demo Simulation Mode.');
      return;
    }

    const manager = bleManagerRef.current;
    const targetId = connectedBleDeviceRef.current?.id || activeDevice?.id;

    if (manager && targetId) {
      try {
        await manager.cancelDeviceConnection(targetId);
      } catch (err) {
        addLog('WARN', `Disconnect cleanup notice: ${err.message}`);
      }
    }

    connectedBleDeviceRef.current = null;
    setIsConnected(false);
    setCommStatus('DISCONNECTED');
    setDiscoveredDevices((prev) =>
      prev.map((d) => ({ ...d, status: 'Available' }))
    );
    addLog('WARN', `Disconnected from ${activeDevice?.name || 'ESP32 node'}`);
  }, [
    activeDevice,
    addLog,
    cleanupDeviceSubscriptions,
    clearTimers,
    isSimulationEnabled,
    stopScan
  ]);

  const reconnectDevice = useCallback(async () => {
    const target = activeDevice || lastTargetDeviceRef.current;
    if (!target) {
      setConnectionError('No previously selected ESP32 device to reconnect to. Scan first.');
      return;
    }
    setConnectionError(null);
    await connectDevice(target, false);
  }, [activeDevice, connectDevice]);

  const toggleSimulationMode = useCallback(
    async (enable) => {
      if (enable) {
        if (connectedBleDeviceRef.current) {
          await disconnectDevice();
        }
        const simDevice = {
          id: 'SIM_ESP32_LATHE_01',
          name: 'SIMULATED-ESP32-LATHE_001',
          rssi: null,
          mtu: null,
          pairedMachineId: 'LATHE_001',
          status: 'Connected',
          isSimulated: true
        };
        setIsSimulationEnabled(true);
        setActiveDevice(simDevice);
        setIsConnected(true);
        setConnectionError(null);
        setCommStatus('RECEIVING');
        addLog('WARN', 'Demo Simulation Mode ENABLED (no real hardware connected).');
      } else {
        setIsSimulationEnabled(false);
        if (activeDevice?.isSimulated) {
          setIsConnected(false);
          setActiveDevice(null);
          setCommStatus('IDLE');
        }
        addLog('INFO', 'Demo Simulation Mode disabled. Real BLE hardware mode active.');
      }
    },
    [activeDevice, addLog, disconnectDevice]
  );

  // Separate Simulation Generator (ONLY active when explicitly enabled by user)
  useEffect(() => {
    if (!isSimulationEnabled || !isConnected || isPaused) return;

    const interval = setInterval(() => {
      const targetMachineId = activeDevice?.pairedMachineId || 'LATHE_001';

      let temp = 33.5;
      let hum = 48.0;
      let rpm = 1480;
      let vx = 0.12;
      let vy = 0.18;
      let vz = 9.81;
      let vrms = 0.15;

      if (simulationMode === 'BEARING_WEAR') {
        temp = 48.2 * simSeverity;
        vx = 2.85 * simSeverity;
        vz = 10.65;
        vrms = 4.95 * simSeverity;
        rpm = 1460;
      } else if (simulationMode === 'MOTOR_IMBALANCE') {
        temp = 41.0;
        vx = 5.4 * simSeverity;
        vy = 1.1;
        vz = 9.95;
        vrms = 6.1 * simSeverity;
        rpm = 1390;
      } else if (simulationMode === 'OVERHEATING') {
        temp = 76.5 * simSeverity;
        vx = 1.2;
        vy = 0.9;
        vz = 9.85;
        vrms = 2.4;
        rpm = 1420;
      } else if (simulationMode === 'MISALIGNMENT') {
        temp = 54.0;
        vx = 3.4 * simSeverity;
        vy = 3.6 * simSeverity;
        vz = 11.2;
        vrms = 5.2 * simSeverity;
        rpm = 1440;
      } else if (simulationMode === 'LOOSE_COUPLING') {
        temp = 43.0;
        vx = 2.9 * simSeverity;
        vy = 2.6 * simSeverity;
        vz = 10.4;
        vrms = 3.8 * simSeverity;
        rpm = 920;
      } else {
        temp += Math.random() * 0.4 - 0.2;
        hum += Math.random() * 0.4 - 0.2;
        rpm += Math.round(Math.random() * 8 - 4);
        vx += Math.random() * 0.04 - 0.02;
        vy += Math.random() * 0.04 - 0.02;
        vz += Math.random() * 0.04 - 0.02;
        vrms += Math.random() * 0.03 - 0.015;
      }

      const simPacket = {
        machine_id: targetMachineId,
        device_id: 'SIM_ESP32_MAINTHUB_01',
        temperature: Number(temp.toFixed(2)),
        humidity: Number(hum.toFixed(1)),
        vibration_x: Number(vx.toFixed(3)),
        vibration_y: Number(vy.toFixed(3)),
        vibration_z: Number(vz.toFixed(3)),
        vibration_rms: Number(vrms.toFixed(3)),
        hall_value: 2048,
        magnet_detected: false,
        rpm: Math.round(rpm),
        timestamp: new Date().toISOString()
      };

      handleValidatedPacket(simPacket);
    }, 1000);

    return () => clearInterval(interval);
  }, [
    isSimulationEnabled,
    isConnected,
    isPaused,
    activeDevice,
    simulationMode,
    simSeverity,
    handleValidatedPacket
  ]);

  return (
    <BLEContext.Provider
      value={{
        // Core single-source-of-truth state
        isConnected,
        activeDevice,
        discoveredDevices,
        nearbyBleDevices,
        sensorData,
        packetCount,
        lastPacketTime,
        rawLogs,
        connectionError,

        // Operational / status state
        isScanning,
        isConnecting,
        isReconnecting,
        reconnectAttempt,
        autoReconnect,
        setAutoReconnect,
        bluetoothState,
        permissionStatus,
        commStatus,
        isPaused,
        setIsPaused,
        backendSyncStatus,
        backendSyncError,
        queuedPacketsCount,

        // Actions
        scanDevices,
        stopScan,
        connectDevice,
        disconnectDevice,
        reconnectDevice,
        clearLogs: () => setRawLogs([]),
        clearError: () => setConnectionError(null),

        // Separate Demo Simulation Mode
        isSimulationEnabled,
        toggleSimulationMode,
        simulationMode,
        setSimulationMode,
        simSeverity,
        setSimSeverity
      }}
    >
      {children}
    </BLEContext.Provider>
  );
};

export const useBLE = () => useContext(BLEContext);
