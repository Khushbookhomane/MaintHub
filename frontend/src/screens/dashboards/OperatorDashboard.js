import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useMachine } from '../../context/MachineContext';
import { useBLE } from '../../context/BLEContext';
import { useAlert } from '../../context/AlertContext';
import WorkOrderModal from '../../components/WorkOrderModal';
import { RoleBanner, KpiCard } from '../../components/DashboardShared';
import {
  Thermometer,
  Gauge,
  Waves,
  Droplets,
  Activity,
  Bluetooth,
  AlertTriangle,
  Wrench,
  ChevronDown,
  ShieldCheck
} from 'lucide-react-native';

const OperatorDashboard = ({ onNavigate }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { machines, selectedMachine, setSelectedMachineId } = useMachine();
  const { isConnected, sensorData } = useBLE();
  const { alerts, acknowledgeAlert } = useAlert();

  const [showBayPicker, setShowBayPicker] = useState(false);
  const [isReportIssueOpen, setIsReportIssueOpen] = useState(false);

  // Default operator station to a machine in their assigned department (e.g. CNC Machining Bay A -> LATHE_001)
  useEffect(() => {
    if (user?.department && machines.length > 0) {
      const deptMachine = machines.find(
        (m) => (m.department || '').toLowerCase() === user.department.toLowerCase()
      );
      if (deptMachine) {
        setSelectedMachineId(deptMachine.machineId);
      }
    }
  }, [user?.department, machines.length]);

  const station = selectedMachine || machines[0];
  const liveMatch = isConnected && sensorData && sensorData.machine_id === station?.machineId;
  const reading = liveMatch ? sensorData : station?.lastReading || {};

  const tempVal = reading.temperature != null ? `${Number(reading.temperature).toFixed(1)} °C` : '--';
  const rpmVal = reading.rpm != null ? `${reading.rpm}` : '--';
  const vibRms = reading.vibrationRms ?? reading.vibration_rms ?? null;
  const vibVal = vibRms != null ? `${Number(vibRms).toFixed(2)} m/s²` : '--';
  const humVal = reading.humidity != null ? `${Number(reading.humidity).toFixed(0)} %` : '--';

  const statusColor =
    station?.status === 'Critical'
      ? theme.danger
      : station?.status === 'Warning'
      ? theme.warning
      : theme.success;

  const stationAlerts = alerts.filter((a) => !a.resolved && a.machineId === station?.machineId);

  return (
    <View style={s.screen}>
      <RoleBanner
        roleTitle="Machine Operator • Station"
        roleSubtitle={station?.machineId || 'Shop Floor Bay'}
        accentColor="#10b981"
        userName={user?.name}
        userDepartment={user?.department}
        isConnected={isConnected}
      />

      {/* Station Machine Selector & Safety Status */}
      <View style={[s.stationCard, { backgroundColor: theme.card, borderColor: `${statusColor}55` }]}>
        <TouchableOpacity
          onPress={() => setShowBayPicker(!showBayPicker)}
          activeOpacity={0.8}
          style={[s.pickerBtn, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}
        >
          <View style={s.pickerLeft}>
            <View style={[s.dot, { backgroundColor: statusColor }]} />
            <Text style={[s.pickerId, { color: theme.primaryLight }]}>{station?.machineId}</Text>
            <Text style={[s.pickerName, { color: theme.text }]} numberOfLines={1}>
              {station?.name}
            </Text>
          </View>
          <ChevronDown size={15} color={theme.textMuted} />
        </TouchableOpacity>

        {showBayPicker && (
          <View style={[s.pickerList, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}>
            {machines.map((m) => (
              <TouchableOpacity
                key={m.machineId}
                onPress={() => {
                  setSelectedMachineId(m.machineId);
                  setShowBayPicker(false);
                }}
                style={s.pickerOption}
              >
                <Text style={[s.pickerId, { color: theme.primaryLight }]}>{m.machineId}</Text>
                <Text style={[s.pickerName, { color: theme.text }]} numberOfLines={1}>
                  {m.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={s.safetyRow}>
          <View style={[s.safetyBadge, { backgroundColor: `${statusColor}18` }]}>
            <ShieldCheck size={16} color={statusColor} />
            <Text style={[s.safetyText, { color: statusColor }]}>
              {(station?.status || 'Operational').toUpperCase()}
            </Text>
          </View>
          <Text style={[s.healthText, { color: theme.text }]}>
            Health: <Text style={{ color: statusColor }}>{station?.healthScore ?? '--'}%</Text>
          </Text>
        </View>

        <Text style={[s.aiNote, { color: theme.textSecondary }]}>
          AI Status: {station?.prediction || 'Normal Operation'} • RUL: {station?.rulHours ?? '--'}h
        </Text>
      </View>

      <View style={s.kpiGrid}>
        <KpiCard
          icon={Thermometer}
          iconColor={theme.tempColor}
          value={tempVal}
          label="Temperature"
          sub="DHT11 sensor"
        />
        <KpiCard
          icon={Gauge}
          iconColor={theme.rpmColor}
          value={rpmVal}
          label="Spindle RPM"
          sub="49E Hall sensor"
        />
        <KpiCard
          icon={Waves}
          iconColor={vibRms > 4.5 ? theme.danger : vibRms > 2.8 ? theme.warning : theme.success}
          value={vibVal}
          label="Vibration RMS"
          sub={vibRms == null ? 'Waiting for data' : vibRms < 1.8 ? 'Smooth' : vibRms < 4.5 ? 'Acceptable' : 'High vibration'}
        />
        <KpiCard
          icon={Droplets}
          iconColor={theme.humidityColor}
          value={humVal}
          label="Humidity"
          sub="Target 40–60%"
        />
      </View>

      {/* Operator Controls */}
      <View style={s.actionRow}>
        <TouchableOpacity
          onPress={() => onNavigate && onNavigate('live-monitoring')}
          style={[s.actionBtn, { backgroundColor: theme.primary }]}
        >
          <Activity size={14} color="#fff" />
          <Text style={s.actionText}>Waveforms</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => onNavigate && onNavigate('bluetooth')}
          style={[s.actionBtn, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }]}
        >
          <Bluetooth size={14} color={theme.primaryLight} />
          <Text style={[s.actionText, { color: theme.primaryLight }]}>ESP32 Node</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setIsReportIssueOpen(true)}
          style={[s.actionBtn, { backgroundColor: theme.secondary }]}
        >
          <Wrench size={14} color="#fff" />
          <Text style={s.actionText}>Report Issue</Text>
        </TouchableOpacity>
      </View>

      {/* Station-Specific Alerts */}
      <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={s.cardHeader}>
          <View style={s.titleRow}>
            <AlertTriangle size={15} color={stationAlerts.length > 0 ? theme.danger : theme.success} />
            <Text style={[s.cardTitle, { color: theme.text }]}>
              {station?.machineId} Station Alerts ({stationAlerts.length})
            </Text>
          </View>
        </View>

        {stationAlerts.length === 0 ? (
          <Text style={[s.emptyText, { color: theme.success }]}>
            No active safety warnings on your assigned machine.
          </Text>
        ) : (
          stationAlerts.map((a, idx) => (
            <View key={a.id || idx} style={[s.alertRow, { borderBottomColor: theme.border }]}>
              <Text style={[s.alertMsg, { color: theme.text, flex: 1 }]}>{a.message}</Text>
              {!a.acknowledged && (
                <TouchableOpacity
                  onPress={() => acknowledgeAlert(a.id)}
                  style={[s.ackBtn, { backgroundColor: theme.dangerBg, borderColor: `${theme.danger}50` }]}
                >
                  <Text style={[s.ackText, { color: theme.danger }]}>Acknowledge</Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        )}
      </View>

      <WorkOrderModal
        isOpen={isReportIssueOpen}
        onClose={() => setIsReportIssueOpen(false)}
        machineId={station?.machineId || 'LATHE_001'}
      />
    </View>
  );
};

const s = StyleSheet.create({
  screen: { gap: 14 },
  stationCard: { padding: 14, borderRadius: 12, borderWidth: 1, gap: 10 },
  pickerBtn: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 11,
    borderRadius: 10,
    borderWidth: 1
  },
  pickerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  pickerId: { fontSize: 12, fontWeight: '700' },
  pickerName: { fontSize: 13, fontWeight: '600', flex: 1 },
  pickerList: { borderRadius: 10, borderWidth: 1, overflow: 'hidden' },
  pickerOption: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 11 },
  safetyRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  safetyBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  safetyText: { fontSize: 12, fontWeight: '700' },
  healthText: { fontSize: 14, fontWeight: '700' },
  aiNote: { fontSize: 12 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' },
  actionRow: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 42,
    borderRadius: 10
  },
  actionText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  card: { padding: 14, borderRadius: 12, borderWidth: 1, gap: 8 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardTitle: { fontSize: 14, fontWeight: '700' },
  emptyText: { fontSize: 13 },
  alertRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, borderBottomWidth: 0.5 },
  alertMsg: { fontSize: 13, fontWeight: '500' },
  ackBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  ackText: { fontSize: 12, fontWeight: '600' }
});

export default OperatorDashboard;
