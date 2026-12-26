import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Switch,
  TextInput,
  ActivityIndicator
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useBLE, ESP32_SERVICE_UUID, ESP32_CHAR_UUID } from '../context/BLEContext';
import BLETerminal from '../components/BLETerminal';
import { PageHeading } from '../components/DashboardShared';
import apiClient, { getBackendOrigin, setBackendBaseUrl } from '../api/client';
import { reconnectSocket } from '../api/socket';
import {
  Bluetooth,
  RefreshCw,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Wifi,
  Activity,
  Server,
  PowerOff,
  Sliders
} from 'lucide-react-native';

export const BluetoothScreen = () => {
  const { theme } = useTheme();
  const {
    isConnected,
    activeDevice,
    discoveredDevices,
    nearbyBleDevices,
    sensorData,
    packetCount,
    lastPacketTime,
    connectionError,
    isScanning,
    isConnecting,
    isReconnecting,
    reconnectAttempt,
    autoReconnect,
    setAutoReconnect,
    bluetoothState,
    permissionStatus,
    commStatus,
    backendSyncStatus,
    backendSyncError,
    queuedPacketsCount,
    scanDevices,
    stopScan,
    connectDevice,
    disconnectDevice,
    reconnectDevice,
    clearError,
    isSimulationEnabled,
    toggleSimulationMode
  } = useBLE();

  const [serverUrlInput, setServerUrlInput] = useState(getBackendOrigin());
  const [serverTestMsg, setServerTestMsg] = useState(null);
  const [testingServer, setTestingServer] = useState(false);
  const [showAllBle, setShowAllBle] = useState(false);

  const visibleDevices = showAllBle
    ? [
        ...discoveredDevices,
        ...nearbyBleDevices.filter((n) => !discoveredDevices.some((d) => d.id === n.id))
      ]
    : discoveredDevices;

  const handleSaveAndTestServer = async () => {
    setTestingServer(true);
    setServerTestMsg(null);
    try {
      setBackendBaseUrl(serverUrlInput);
      const testedOrigin = getBackendOrigin();
      setServerUrlInput(testedOrigin);
      reconnectSocket();
      const res = await apiClient.get('/health', { timeout: 6000 });
      const dbMode = res.data?.database?.connected ? 'MongoDB Connected' : 'Memory Store';
      setServerTestMsg({ ok: true, text: `Backend ONLINE at ${testedOrigin} (${dbMode})` });
    } catch (err) {
      const testedOrigin = getBackendOrigin();
      setServerTestMsg({
        ok: false,
        text: `Cannot reach ${testedOrigin} (${err.message}). Allow TCP port 5000 in Windows Firewall (Private + Public) or use USB adb reverse tcp:5000 tcp:5000.`
      });
    } finally {
      setTestingServer(false);
    }
  };

  const statusColor = isConnected
    ? theme.success
    : isReconnecting || isConnecting
    ? theme.warning
    : connectionError
    ? theme.danger
    : theme.textSecondary;

  return (
    <View style={styles.container}>
      <PageHeading
        title="ESP32 Bluetooth"
        subtitle={`Bluetooth: ${bluetoothState} · Permissions: ${permissionStatus}`}
        actionLabel={isScanning ? 'Stop Scan' : 'Scan ESP32'}
        actionIcon={RefreshCw}
        actionColor={isScanning ? theme.warning : theme.primary}
        onAction={isScanning ? stopScan : scanDevices}
      />

      {/* Error Banner */}
      {connectionError && (
        <View style={[styles.errorCard, { backgroundColor: theme.dangerBg, borderColor: `${theme.danger}50` }]}>
          <AlertCircle size={16} color={theme.danger} />
          <Text style={[styles.errorText, { color: theme.danger }]}>{connectionError}</Text>
          <TouchableOpacity onPress={clearError}>
            <Text style={[styles.dismissText, { color: theme.danger }]}>Dismiss</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Connection & Communication Status Summary */}
      <View style={[styles.statusCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.statusTopRow}>
          <View style={styles.statusBadgeRow}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusTitle, { color: theme.text }]}>
              {isConnected
                ? `Connected: ${activeDevice?.name || 'ESP32'}`
                : isReconnecting
                ? `Reconnecting (Attempt ${reconnectAttempt}/5)...`
                : isConnecting
                ? 'Connecting to GATT...'
                : 'Offline / Not Connected'}
            </Text>
          </View>
          <View style={[styles.commPill, { backgroundColor: `${statusColor}18` }]}>
            <Text style={[styles.commPillText, { color: statusColor }]}>{commStatus}</Text>
          </View>
        </View>

        <View style={styles.metricsGrid}>
          <View style={[styles.metricBox, { backgroundColor: theme.cardElevated }]}>
            <Text style={[styles.metricLabel, { color: theme.textMuted }]}>PACKETS</Text>
            <Text style={[styles.metricValue, { color: theme.primaryLight }]}>{packetCount}</Text>
          </View>
          <View style={[styles.metricBox, { backgroundColor: theme.cardElevated }]}>
            <Text style={[styles.metricLabel, { color: theme.textMuted }]}>LAST PACKET</Text>
            <Text style={[styles.metricValue, { color: theme.text }]}>
              {lastPacketTime || '--:--:--'}
            </Text>
          </View>
          <View style={[styles.metricBox, { backgroundColor: theme.cardElevated }]}>
            <Text style={[styles.metricLabel, { color: theme.textMuted }]}>BACKEND SYNC</Text>
            <Text
              style={[
                styles.metricValue,
                {
                  color:
                    backendSyncStatus === 'SYNCED'
                      ? theme.success
                      : backendSyncStatus === 'ERROR'
                      ? theme.danger
                      : theme.textSecondary
                }
              ]}
            >
              {backendSyncStatus}
              {queuedPacketsCount > 0 ? ` (${queuedPacketsCount})` : ''}
            </Text>
          </View>
        </View>

        {backendSyncError && (
          <Text style={[styles.syncErrorText, { color: theme.danger }]}>
            Backend Sync Error: {backendSyncError}
          </Text>
        )}

        {/* Controls: Disconnect / Reconnect / Auto-Reconnect */}
        <View style={styles.controlsRow}>
          {isConnected ? (
            <TouchableOpacity
              onPress={disconnectDevice}
              style={[styles.actionBtn, { backgroundColor: 'rgba(239, 68, 68, 0.16)', borderColor: `${theme.danger}40`, borderWidth: 1 }]}
            >
              <PowerOff size={14} color={theme.danger} />
              <Text style={[styles.actionBtnText, { color: theme.danger }]}>Disconnect</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={reconnectDevice}
              disabled={!activeDevice || isConnecting || isReconnecting}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: activeDevice ? theme.primaryMuted : theme.cardElevated,
                  borderColor: activeDevice ? `${theme.primary}40` : theme.border,
                  borderWidth: 1,
                  opacity: activeDevice ? 1 : 0.5
                }
              ]}
            >
              <RotateCcw size={14} color={activeDevice ? theme.primaryLight : theme.textMuted} />
              <Text
                style={[
                  styles.actionBtnText,
                  { color: activeDevice ? theme.primaryLight : theme.textMuted }
                ]}
              >
                Reconnect
              </Text>
            </TouchableOpacity>
          )}

          <View style={styles.autoReconnectWrap}>
            <Text style={[styles.autoReconnectLabel, { color: theme.textSecondary }]}>
              Auto-Retry
            </Text>
            <Switch
              value={autoReconnect}
              onValueChange={setAutoReconnect}
              trackColor={{ false: '#374151', true: `${theme.primary}60` }}
              thumbColor={autoReconnect ? theme.primary : '#9ca3af'}
            />
          </View>
        </View>
      </View>

      {/* Live Decoded Sensor Snapshot from Active ESP32 */}
      {sensorData && (
        <View style={[styles.liveCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.liveHeader}>
            <Activity size={15} color={theme.success} />
            <Text style={[styles.liveTitle, { color: theme.text }]}>
              Latest Hardware Packet ({sensorData.machine_id})
            </Text>
          </View>
          <View style={styles.liveGrid}>
            <Text style={[styles.liveItem, { color: theme.textSecondary }]}>
              Temp: <Text style={{ color: theme.text, fontWeight: '700' }}>{sensorData.temperature !== null ? `${sensorData.temperature} °C` : 'N/A'}</Text>
            </Text>
            <Text style={[styles.liveItem, { color: theme.textSecondary }]}>
              Humidity: <Text style={{ color: theme.text, fontWeight: '700' }}>{sensorData.humidity !== null ? `${sensorData.humidity}%` : 'N/A'}</Text>
            </Text>
            <Text style={[styles.liveItem, { color: theme.textSecondary }]}>
              RPM: <Text style={{ color: theme.text, fontWeight: '700' }}>{sensorData.rpm}</Text>
            </Text>
            <Text style={[styles.liveItem, { color: theme.textSecondary }]}>
              Vib RMS: <Text style={{ color: theme.text, fontWeight: '700' }}>{sensorData.vibration_rms !== null ? `${sensorData.vibration_rms} m/s²` : 'N/A'}</Text>
            </Text>
            <Text style={[styles.liveItem, { color: theme.textSecondary }]}>
              Hall ADC: <Text style={{ color: theme.text, fontWeight: '700' }}>{sensorData.hall_value ?? '--'}</Text>
            </Text>
            <Text style={[styles.liveItem, { color: theme.textSecondary }]}>
              Magnet: <Text style={{ color: sensorData.magnet_detected ? theme.success : theme.text, fontWeight: '700' }}>{sensorData.magnet_detected ? 'DETECTED' : 'CLEAR'}</Text>
            </Text>
          </View>
        </View>
      )}

      {/* Discovered Real BLE Devices */}
      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          {showAllBle ? `All Nearby BLE (${visibleDevices.length})` : `Available ESP32 Devices (${discoveredDevices.length})`}
        </Text>
        <TouchableOpacity
          onPress={() => setShowAllBle((prev) => !prev)}
          style={[
            styles.filterToggleBtn,
            {
              backgroundColor: showAllBle ? theme.primaryMuted : theme.card,
              borderColor: showAllBle ? theme.primary : theme.border
            }
          ]}
        >
          <Text style={[styles.filterToggleText, { color: showAllBle ? theme.primary : theme.textSecondary }]}>
            {showAllBle ? 'MaintHub Only' : `Show All BLE (${nearbyBleDevices.length})`}
          </Text>
        </TouchableOpacity>
      </View>

      {visibleDevices.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Wifi size={20} color={theme.textMuted} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            {isScanning ? 'Scanning for ESP32-MAINTHUB / ESP32-MEINTHUB...' : 'No ESP32 Devices Discovered Yet'}
          </Text>
          <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
            {nearbyBleDevices.length > 0
              ? `Found ${nearbyBleDevices.length} other named BLE device(s), but none match ESP32-MAINTHUB. Tap "Show All BLE (${nearbyBleDevices.length})" above to check if your ESP32 has a different name.`
              : 'Power on your ESP32 node (flashed with ESP32_MAINTHUB_BLE.ino), turn ON phone Location (GPS), and tap "Scan ESP32".'}
          </Text>
        </View>
      ) : (
        visibleDevices.map((device) => {
          const isTarget = activeDevice?.id === device.id && isConnected;
          return (
            <View
              key={device.id}
              style={[
                styles.deviceCard,
                {
                  backgroundColor: isTarget ? 'rgba(2, 132, 199, 0.08)' : theme.card,
                  borderColor: isTarget ? theme.primary : theme.border
                }
              ]}
            >
              <View style={styles.deviceHeader}>
                <View style={styles.deviceInfoCol}>
                  <Text style={[styles.deviceName, { color: theme.text }]}>{device.name}</Text>
                  <Text style={[styles.deviceId, { color: theme.textMuted }]}>ID: {device.id}</Text>
                </View>

                <View
                  style={[
                    styles.statusPill,
                    { backgroundColor: isTarget ? theme.successBg : theme.bg }
                  ]}
                >
                  <Text
                    style={[
                      styles.statusPillText,
                      { color: isTarget ? theme.success : theme.textSecondary }
                    ]}
                  >
                    {isTarget ? 'CONNECTED' : 'AVAILABLE'}
                  </Text>
                </View>
              </View>

              <View style={styles.deviceMeta}>
                <Text style={[styles.metaItem, { color: theme.textSecondary }]}>
                  RSSI: {device.rssi != null ? `${device.rssi} dBm` : '--'}
                </Text>
                <Text style={[styles.metaItem, { color: theme.textSecondary }]}>
                  Machine: {device.pairedMachineId || 'LATHE_001'}
                </Text>
                <Text style={[styles.metaItem, { color: theme.textSecondary }]}>
                  MTU: {device.mtu || '--'}
                </Text>
              </View>

              <TouchableOpacity
                disabled={isConnecting}
                onPress={() => (isTarget ? disconnectDevice() : connectDevice(device))}
                style={[
                  styles.connectBtn,
                  {
                    backgroundColor: isTarget ? 'rgba(239, 68, 68, 0.15)' : theme.primary,
                    opacity: isConnecting ? 0.6 : 1
                  }
                ]}
              >
                <Text
                  style={[
                    styles.connectBtnText,
                    { color: isTarget ? theme.danger : '#ffffff' }
                  ]}
                >
                  {isTarget ? 'Disconnect' : isConnecting ? 'Connecting...' : 'Connect'}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })
      )}

      {/* Backend Server Connection Configuration (for physical Android devices) */}
      <View style={[styles.serverCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.liveHeader}>
          <Server size={15} color={theme.primary} />
          <Text style={[styles.liveTitle, { color: theme.text }]}>Backend API Server URL</Text>
        </View>
        <Text style={[styles.serverHint, { color: theme.textSecondary }]}>
          Use PC LAN IP (e.g. http://192.168.1.50:5000) on Wi-Fi, or http://localhost:5000 with adb reverse.
        </Text>
        <View style={styles.serverRow}>
          <TextInput
            value={serverUrlInput}
            onChangeText={setServerUrlInput}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="http://192.168.1.50:5000"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.serverInput,
              {
                backgroundColor: theme.cardElevated,
                borderColor: theme.border,
                color: theme.text
              }
            ]}
          />
          <TouchableOpacity
            onPress={handleSaveAndTestServer}
            disabled={testingServer}
            style={[styles.serverBtn, { backgroundColor: theme.primary }]}
          >
            <Text style={styles.serverBtnText}>{testingServer ? '...' : 'Test'}</Text>
          </TouchableOpacity>
        </View>
        {serverTestMsg && (
          <View style={styles.serverMsgRow}>
            {serverTestMsg.ok ? (
              <CheckCircle2 size={13} color={theme.success} />
            ) : (
              <AlertCircle size={13} color={theme.danger} />
            )}
            <Text
              style={[
                styles.serverMsgText,
                { color: serverTestMsg.ok ? theme.success : theme.danger }
              ]}
            >
              {serverTestMsg.text}
            </Text>
          </View>
        )}
      </View>

      {/* Separate Demo Simulation Mode Toggle */}
      <View style={[styles.simCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.simLeft}>
          <Sliders size={15} color={theme.secondary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.liveTitle, { color: theme.text }]}>Demo Simulation Mode</Text>
            <Text style={[styles.serverHint, { color: theme.textSecondary }]}>
              Off by default. Enable only to test UI/AI without physical ESP32 hardware.
            </Text>
          </View>
        </View>
        <Switch
          value={isSimulationEnabled}
          onValueChange={toggleSimulationMode}
          trackColor={{ false: '#374151', true: `${theme.secondary}60` }}
          thumbColor={isSimulationEnabled ? theme.secondary : '#9ca3af'}
        />
      </View>

      {/* GATT UUID Reference */}
      <Text style={[styles.uuidFooter, { color: theme.textMuted }]}>
        Service: {ESP32_SERVICE_UUID} • Char: {ESP32_CHAR_UUID}
      </Text>

      {/* Terminal */}
      <BLETerminal />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 14 },
  headerCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1
  },
  headerTextWrap: { flex: 1 },
  iconWrap: { padding: 8, borderRadius: 8 },
  title: { fontSize: 15, fontWeight: '800' },
  subTitle: { fontSize: 11, marginTop: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  scanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8
  },
  scanBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1
  },
  errorText: { fontSize: 11, fontWeight: '600', flex: 1 },
  dismissText: { fontSize: 11, fontWeight: '800' },
  statusCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12
  },
  statusTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8
  },
  statusBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1
  },
  statusDot: { width: 9, height: 9, borderRadius: 5 },
  statusTitle: { fontSize: 13, fontWeight: '800', flex: 1 },
  commPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  commPillText: { fontSize: 9, fontWeight: '800' },
  metricsGrid: { flexDirection: 'row', gap: 8 },
  metricBox: { flex: 1, padding: 8, borderRadius: 8, alignItems: 'center' },
  metricLabel: { fontSize: 9, fontWeight: '700' },
  metricValue: { fontSize: 12, fontWeight: '800', marginTop: 2 },
  syncErrorText: { fontSize: 10, fontWeight: '600' },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    flex: 1
  },
  actionBtnText: { fontSize: 12, fontWeight: '700' },
  autoReconnectWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  autoReconnectLabel: { fontSize: 11, fontWeight: '600' },
  liveCard: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 8 },
  liveHeader: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveTitle: { fontSize: 13, fontWeight: '800' },
  liveGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  liveItem: { fontSize: 11, minWidth: '45%' },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4
  },
  sectionTitle: { fontSize: 14, fontWeight: '700' },
  filterToggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1
  },
  filterToggleText: { fontSize: 11, fontWeight: '600' },
  emptyCard: {
    padding: 20,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6
  },
  emptyTitle: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  emptySub: { fontSize: 11, textAlign: 'center', lineHeight: 16 },
  deviceCard: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 8 },
  deviceHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  deviceInfoCol: { flex: 1 },
  deviceName: { fontSize: 13, fontWeight: '800' },
  deviceId: { fontSize: 10, marginTop: 2 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusPillText: { fontSize: 9, fontWeight: '800' },
  deviceMeta: { flexDirection: 'row', justifyContent: 'space-between' },
  metaItem: { fontSize: 11 },
  connectBtn: { paddingVertical: 9, borderRadius: 8, alignItems: 'center', marginTop: 4 },
  connectBtnText: { fontSize: 12, fontWeight: '700' },
  serverCard: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 8 },
  serverHint: { fontSize: 10, lineHeight: 14 },
  serverRow: { flexDirection: 'row', gap: 8 },
  serverInput: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 12
  },
  serverBtn: {
    paddingHorizontal: 14,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center'
  },
  serverBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  serverMsgRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  serverMsgText: { fontSize: 10, fontWeight: '600', flex: 1 },
  simCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10
  },
  simLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  uuidFooter: { fontSize: 9, textAlign: 'center' }
});

export default BluetoothScreen;
