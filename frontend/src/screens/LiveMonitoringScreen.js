import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Dimensions } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useMachine } from '../context/MachineContext';
import { useBLE } from '../context/BLEContext';
import LiveGauges from '../components/LiveGauges';
import TelemetryCharts from '../components/TelemetryCharts';
import HealthScoreGauge from '../components/HealthScoreGauge';
import BLETerminal from '../components/BLETerminal';
import { PageHeading } from '../components/DashboardShared';
import {
  Activity, Cpu, Clock, Shield, Zap, ChevronDown,
  Thermometer, Gauge, Waves, Droplets, Radio
} from 'lucide-react-native';

const { width } = Dimensions.get('window');

const LiveMonitoringScreen = () => {
  const { theme } = useTheme();
  const { machines, selectedMachine, setSelectedMachineId, historyBuffer } = useMachine();
  const { isConnected, packetCount, lastPacketTime, sensorData, isSimulationEnabled, simulationMode } = useBLE();

  const [showMachineSelect, setShowMachineSelect] = useState(false);
  const [showTerminal, setShowTerminal] = useState(false);

  const history = historyBuffer[selectedMachine?.machineId] || [];
  const liveMatch =
    isConnected &&
    sensorData &&
    sensorData.machine_id === selectedMachine?.machineId;
  const reading = liveMatch ? sensorData : (selectedMachine?.lastReading || {});

  // Calculated values (never fabricate if sensor reported null)
  const vibRms = reading.vibrationRms ?? reading.vibration_rms ?? null;
  const vibValForColor = vibRms ?? 0;
  const vibColor = vibValForColor > 4.5 ? theme.danger : vibValForColor > 2.8 ? theme.warning : theme.success;
  const tempVal = reading.temperature ?? null;
  const tempColor = (tempVal ?? 0) > 65 ? theme.danger : (tempVal ?? 0) > 50 ? theme.warning : theme.tempColor;

  return (
    <View style={s.screen}>
      <PageHeading
        title="Live Sensors"
        subtitle={isConnected ? 'Receiving live ESP32 readings' : 'Showing last saved readings'}
      />

      {/* Machine selector */}
      <View style={[s.header, { backgroundColor: theme.card, borderColor: theme.border }]}>

        {/* Machine Selector Dropdown */}
        <TouchableOpacity
          onPress={() => setShowMachineSelect(!showMachineSelect)}
          activeOpacity={0.8}
          style={[s.machineSelect, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}
        >
          <View style={s.machineSelectLeft}>
            <View style={[s.machineSelectDot, { backgroundColor: selectedMachine?.status === 'Operational' ? theme.success : theme.warning }]} />
            <Text style={[s.machineSelectId, { color: theme.primaryLight }]}>{selectedMachine?.machineId}</Text>
            <Text style={[s.machineSelectName, { color: theme.text }]} numberOfLines={1}>
              {selectedMachine?.name}
            </Text>
          </View>
          <ChevronDown size={14} color={theme.textMuted} />
        </TouchableOpacity>

        {/* Expandable machine list */}
        {showMachineSelect && (
          <View style={[s.machineList, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}>
            {machines.map(m => (
              <TouchableOpacity
                key={m.machineId}
                onPress={() => { setSelectedMachineId(m.machineId); setShowMachineSelect(false); }}
                style={[s.machineOption, selectedMachine?.machineId === m.machineId && { backgroundColor: theme.primaryMuted }]}
              >
                <View style={[s.optionDot, {
                  backgroundColor: m.status === 'Operational' ? theme.success : m.status === 'Warning' ? theme.warning : theme.danger
                }]} />
                <Text style={[s.optionId, { color: theme.primaryLight }]}>{m.machineId}</Text>
                <Text style={[s.optionName, { color: theme.text }]} numberOfLines={1}>{m.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* ─── Health Gauge + AI Status ─── */}
      <View style={[s.healthCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <HealthScoreGauge score={selectedMachine?.healthScore} size={160} label="" />

        {/* Live stats row below gauge */}
        <View style={s.statsRow}>
          <View style={s.statItem}>
            <Text style={[s.statLabel, { color: theme.textMuted }]}>Packets</Text>
            <Text style={[s.statValue, { color: theme.primaryLight }]}>{packetCount.toLocaleString()}</Text>
          </View>
          <View style={[s.statDivider, { backgroundColor: theme.border }]} />
          <View style={s.statItem}>
            <Text style={[s.statLabel, { color: theme.textMuted }]}>Last RX</Text>
            <Text style={[s.statValue, { color: theme.text }]}>{lastPacketTime || '--:--:--'}</Text>
          </View>
          <View style={[s.statDivider, { backgroundColor: theme.border }]} />
          <View style={s.statItem}>
            <Text style={[s.statLabel, { color: theme.textMuted }]}>Mode</Text>
            <Text style={[s.statValue, { color: isSimulationEnabled ? theme.secondary : isConnected ? theme.success : theme.danger }]}>
              {isSimulationEnabled ? simulationMode : isConnected ? 'BLE Live' : 'Offline'}
            </Text>
          </View>
        </View>

        {/* AI Diagnosis Strip */}
        <View style={[s.diagStrip, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}>
          <View style={s.diagLeft}>
            <Cpu size={14} color={theme.primary} />
            <Text style={[s.diagText, { color: theme.text }]}>
              {selectedMachine?.prediction || 'Normal Operation'}
            </Text>
          </View>
          <View style={s.diagRight}>
            <Clock size={11} color={theme.textMuted} />
            <Text style={[s.diagRul, { color: theme.textSecondary }]}>{selectedMachine?.rulHours || 720}h</Text>
          </View>
        </View>
      </View>

      {/* ─── Sensor Reading Cards (detailed view) ─── */}
      <Text style={[s.sectionTitle, { color: theme.text }]}>Sensor Readings</Text>

      <View style={s.sensorGrid}>
        {/* Temperature detail card */}
        <View style={[s.sensorCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={s.sensorCardHeader}>
            <View style={[s.sensorIconBox, { backgroundColor: 'rgba(249,115,22,0.10)' }]}>
              <Thermometer size={16} color={tempColor} />
            </View>
            <View>
              <Text style={[s.sensorCardLabel, { color: theme.textMuted }]}>TEMPERATURE</Text>
              <View style={s.sensorValueRow}>
                <Text style={[s.sensorBigVal, { color: theme.text }]}>
                  {tempVal !== null ? Number(tempVal).toFixed(1) : '--'}
                </Text>
                <Text style={[s.sensorUnit, { color: theme.textMuted }]}>°C</Text>
              </View>
            </View>
          </View>
          <View style={[s.sensorBar, { backgroundColor: theme.cardElevated }]}>
            <View style={[s.sensorBarFill, { width: `${Math.min(100, ((tempVal ?? 0) / 100) * 100)}%`, backgroundColor: tempColor }]} />
          </View>
          <View style={s.sensorMeta}>
            <Text style={[s.sensorMetaText, { color: theme.textMuted }]}>Min: 22°C</Text>
            <Text style={[s.sensorMetaText, { color: theme.textMuted }]}>Max: 75°C</Text>
          </View>
        </View>

        {/* RPM detail card */}
        <View style={[s.sensorCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={s.sensorCardHeader}>
            <View style={[s.sensorIconBox, { backgroundColor: 'rgba(99,102,241,0.10)' }]}>
              <Gauge size={16} color={theme.rpmColor} />
            </View>
            <View>
              <Text style={[s.sensorCardLabel, { color: theme.textMuted }]}>SPINDLE RPM</Text>
              <View style={s.sensorValueRow}>
                <Text style={[s.sensorBigVal, { color: theme.text }]}>{reading.rpm ?? '--'}</Text>
                <Text style={[s.sensorUnit, { color: theme.textMuted }]}>RPM</Text>
              </View>
            </View>
          </View>
          <View style={[s.sensorBar, { backgroundColor: theme.cardElevated }]}>
            <View style={[s.sensorBarFill, { width: `${Math.min(100, ((reading.rpm ?? 0) / 3000) * 100)}%`, backgroundColor: theme.rpmColor }]} />
          </View>
          <View style={s.sensorMeta}>
            <Text style={[s.sensorMetaText, { color: theme.textMuted }]}>Idle: 800</Text>
            <Text style={[s.sensorMetaText, { color: theme.textMuted }]}>Rated: 3000</Text>
          </View>
        </View>
      </View>

      {/* ─── Vibration 3-Axis Detail ─── */}
      <View style={[s.vibCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={s.vibHeader}>
          <View style={s.vibHeaderLeft}>
            <View style={[s.sensorIconBox, { backgroundColor: 'rgba(236,72,153,0.10)' }]}>
              <Waves size={16} color={vibColor} />
            </View>
            <View>
              <Text style={[s.sensorCardLabel, { color: theme.textMuted }]}>VIBRATION</Text>
              <View style={s.sensorValueRow}>
                <Text style={[s.sensorBigVal, { color: vibColor }]}>
                  {vibRms !== null ? Number(vibRms).toFixed(2) : '--'}
                </Text>
                <Text style={[s.sensorUnit, { color: theme.textMuted }]}>m/s² RMS</Text>
              </View>
            </View>
          </View>
          <View style={[s.zonePill, { backgroundColor: `${vibColor}15` }]}>
            <Text style={[s.zoneText, { color: vibColor }]}>
              {vibValForColor < 1.8 ? 'Zone A' : vibValForColor < 4.5 ? 'Zone B' : vibValForColor < 7.1 ? 'Zone C' : 'Zone D'}
            </Text>
          </View>
        </View>

        {/* 3-axis values */}
        <View style={s.axisRow}>
          <View style={[s.axisItem, { backgroundColor: theme.cardElevated }]}>
            <Text style={[s.axisLabel, { color: '#38bdf8' }]}>X-Axis</Text>
            <Text style={[s.axisVal, { color: theme.text }]}>
              {reading.vibration_x != null ? `${Number(reading.vibration_x).toFixed(3)} m/s²` : '--'}
            </Text>
          </View>
          <View style={[s.axisItem, { backgroundColor: theme.cardElevated }]}>
            <Text style={[s.axisLabel, { color: '#a855f7' }]}>Y-Axis</Text>
            <Text style={[s.axisVal, { color: theme.text }]}>
              {reading.vibration_y != null ? `${Number(reading.vibration_y).toFixed(3)} m/s²` : '--'}
            </Text>
          </View>
          <View style={[s.axisItem, { backgroundColor: theme.cardElevated }]}>
            <Text style={[s.axisLabel, { color: '#f43f5e' }]}>Z-Axis</Text>
            <Text style={[s.axisVal, { color: theme.text }]}>
              {reading.vibration_z != null ? `${Number(reading.vibration_z).toFixed(3)} m/s²` : '--'}
            </Text>
          </View>
        </View>
      </View>

      {/* ─── Humidity ─── */}
      <View style={[s.humCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={s.sensorCardHeader}>
          <View style={[s.sensorIconBox, { backgroundColor: 'rgba(6,182,212,0.10)' }]}>
            <Droplets size={16} color={theme.humidityColor} />
          </View>
          <View>
            <Text style={[s.sensorCardLabel, { color: theme.textMuted }]}>HUMIDITY</Text>
            <View style={s.sensorValueRow}>
              <Text style={[s.sensorBigVal, { color: theme.text }]}>
                {reading.humidity != null ? Number(reading.humidity).toFixed(0) : '--'}
              </Text>
              <Text style={[s.sensorUnit, { color: theme.textMuted }]}>% RH</Text>
            </View>
          </View>
        </View>
        <View style={[s.sensorBar, { backgroundColor: theme.cardElevated }]}>
          <View style={[s.sensorBarFill, { width: `${Math.min(100, Math.max(0, reading.humidity ?? 0))}%`, backgroundColor: theme.humidityColor }]} />
        </View>
        <View style={s.sensorMeta}>
          <Text style={[s.sensorMetaText, { color: theme.textMuted }]}>Optimal: 40–60%</Text>
          <Text style={[s.sensorMetaText, { color: theme.textMuted }]}>DHT11 Sensor</Text>
        </View>
      </View>

      {/* ─── Live Waveform Charts ─── */}
      <Text style={[s.sectionTitle, { color: theme.text }]}>Live Waveforms</Text>
      <TelemetryCharts data={history} />

      {/* ─── BLE Terminal Toggle ─── */}
      <TouchableOpacity
        onPress={() => setShowTerminal(!showTerminal)}
        activeOpacity={0.8}
        style={[s.terminalToggle, { backgroundColor: theme.card, borderColor: theme.border }]}
      >
        <Text style={[s.terminalToggleText, { color: theme.primaryLight }]}>
          {showTerminal ? '▼ Hide ESP32 Terminal' : '▶ Show ESP32 BLE Terminal'}
        </Text>
      </TouchableOpacity>

      {showTerminal && <BLETerminal />}
    </View>
  );
};

const s = StyleSheet.create({
  screen: { gap: 14 },
  // Header
  header: { padding: 14, borderRadius: 16, borderWidth: 1, gap: 10 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerIcon: { padding: 8, borderRadius: 10 },
  headerTitle: { fontSize: 16, fontWeight: '800' },
  headerSub: { fontSize: 11 },
  streamBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20 },
  streamText: { fontSize: 10, fontWeight: '700' },
  // Machine Selector
  machineSelect: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 10, borderRadius: 10, borderWidth: 1 },
  machineSelectLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  machineSelectDot: { width: 6, height: 6, borderRadius: 3 },
  machineSelectId: { fontSize: 10, fontWeight: '800' },
  machineSelectName: { fontSize: 12, fontWeight: '600', flex: 1 },
  machineList: { borderRadius: 10, borderWidth: 1, overflow: 'hidden' },
  machineOption: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10 },
  optionDot: { width: 6, height: 6, borderRadius: 3 },
  optionId: { fontSize: 10, fontWeight: '800', width: 80 },
  optionName: { fontSize: 12, flex: 1 },
  // Health Card
  healthCard: { padding: 16, borderRadius: 16, borderWidth: 1, alignItems: 'center', gap: 12 },
  statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: '100%' },
  statItem: { flex: 1, alignItems: 'center' },
  statLabel: { fontSize: 9, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  statValue: { fontSize: 12, fontWeight: '800', marginTop: 2 },
  statDivider: { width: 1, height: 24 },
  diagStrip: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%', padding: 10, borderRadius: 10, borderWidth: 1 },
  diagLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  diagText: { fontSize: 12, fontWeight: '700' },
  diagRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  diagRul: { fontSize: 11, fontWeight: '600' },
  // Sections
  sectionTitle: { fontSize: 15, fontWeight: '800', marginTop: 4 },
  // Sensor Cards
  sensorGrid: { flexDirection: 'row', gap: 10 },
  sensorCard: { flex: 1, padding: 14, borderRadius: 14, borderWidth: 1, gap: 8 },
  sensorCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sensorIconBox: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  sensorCardLabel: { fontSize: 9, fontWeight: '700', letterSpacing: 0.8 },
  sensorValueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
  sensorBigVal: { fontSize: 20, fontWeight: '800' },
  sensorUnit: { fontSize: 10, fontWeight: '600' },
  sensorBar: { height: 4, borderRadius: 2, overflow: 'hidden' },
  sensorBarFill: { height: '100%', borderRadius: 2 },
  sensorMeta: { flexDirection: 'row', justifyContent: 'space-between' },
  sensorMetaText: { fontSize: 9 },
  // Vibration
  vibCard: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 10 },
  vibHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  vibHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  zonePill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  zoneText: { fontSize: 10, fontWeight: '800' },
  axisRow: { flexDirection: 'row', gap: 6 },
  axisItem: { flex: 1, padding: 8, borderRadius: 8, alignItems: 'center' },
  axisLabel: { fontSize: 10, fontWeight: '700' },
  axisVal: { fontSize: 13, fontWeight: '800', marginTop: 2 },
  // Humidity
  humCard: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 8 },
  // Terminal Toggle
  terminalToggle: { padding: 12, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  terminalToggleText: { fontSize: 12, fontWeight: '700' }
});

export default LiveMonitoringScreen;
