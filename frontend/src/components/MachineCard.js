import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { Activity, Clock, Cpu, Thermometer, Gauge, Waves } from 'lucide-react-native';

const MachineCard = ({ machine, onSelect, onLiveMonitor, onAiDiagnostics }) => {
  const { theme } = useTheme();

  const statusMap = {
    'Operational': { color: theme.success, bg: theme.successBg },
    'Warning': { color: theme.warning, bg: theme.warningBg },
    'Critical': { color: theme.danger, bg: theme.dangerBg },
  };
  const st = statusMap[machine.status] || { color: theme.offline, bg: theme.offlineBg };

  const health = machine.healthScore || 90;
  const healthColor = health >= 85 ? theme.success : health >= 50 ? theme.warning : theme.danger;
  const temp = machine.lastReading?.temperature ?? 32;
  const rpm = machine.lastReading?.rpm ?? 1450;
  const vib = machine.lastReading?.vibrationRms ?? machine.lastReading?.vibration_rms ?? 0.15;
  const vibColor = vib > 4.5 ? theme.danger : vib > 2.8 ? theme.warning : theme.success;

  return (
    <TouchableOpacity
      activeOpacity={0.85} onPress={onSelect}
      style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}
    >
      {/* Image with overlays */}
      <View style={styles.imageArea}>
        <Image
          source={{ uri: machine.image || 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=600' }}
          style={styles.img}
        />
        <View style={styles.overlay} />

        <View style={[styles.statusPill, { backgroundColor: `${st.color}22`, borderColor: `${st.color}50`, borderWidth: 1 }]}>
          <View style={[styles.dot, { backgroundColor: st.color }]} />
          <Text style={[styles.statusText, { color: st.color }]}>{machine.status}</Text>
        </View>

        <View style={[styles.healthPill, { backgroundColor: 'rgba(17, 24, 39, 0.84)' }]}>
          <Text style={[styles.healthScore, { color: healthColor }]}>{health}</Text>
          <Text style={[styles.healthPct, { color: healthColor }]}>%</Text>
        </View>

        <View style={styles.nameArea}>
          <Text style={styles.machineId}>{machine.machineId}</Text>
          <Text style={styles.machineName} numberOfLines={1}>{machine.name}</Text>
        </View>
      </View>

      {/* Body */}
      <View style={styles.body}>
        <View style={styles.deptRow}>
          <Text style={[styles.dept, { color: theme.textSecondary }]}>{machine.department}</Text>
          <Text style={[styles.loc, { color: theme.textMuted }]}>{machine.location}</Text>
        </View>

        {/* AI Prediction */}
        <View style={[styles.aiStrip, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}>
          <View style={styles.aiLeft}>
            <Cpu size={12} color={theme.primary} />
            <Text style={[styles.aiText, { color: theme.text }]} numberOfLines={1}>
              {machine.prediction || 'Normal Operation'}
            </Text>
          </View>
          <View style={styles.aiRight}>
            <Clock size={10} color={theme.textMuted} />
            <Text style={[styles.rulText, { color: theme.primaryLight }]}>{machine.rulHours || 720}h RUL</Text>
          </View>
        </View>

        {/* Metrics */}
        <View style={styles.metrics}>
          <View style={[styles.metric, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}>
            <Thermometer size={11} color={theme.tempColor} />
            <Text style={[styles.metricVal, { color: theme.tempColor }]}>{temp.toFixed(1)}°C</Text>
          </View>
          <View style={[styles.metric, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}>
            <Gauge size={11} color={theme.rpmColor} />
            <Text style={[styles.metricVal, { color: theme.rpmColor }]}>{rpm} RPM</Text>
          </View>
          <View style={[styles.metric, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}>
            <Waves size={11} color={vibColor} />
            <Text style={[styles.metricVal, { color: vibColor }]}>{vib.toFixed(2)} mm/s</Text>
          </View>
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity onPress={onLiveMonitor} activeOpacity={0.8}
            style={[styles.actBtn, { backgroundColor: theme.primary }]}>
            <Activity size={13} color="#fff" />
            <Text style={styles.actTextPrimary}>Live Data</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onAiDiagnostics} activeOpacity={0.8}
            style={[styles.actBtn, { backgroundColor: theme.cardElevated, borderColor: theme.border, borderWidth: 1 }]}>
            <Cpu size={13} color={theme.text} />
            <Text style={[styles.actText, { color: theme.text }]}>Diagnostics</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: { borderRadius: 12, borderWidth: 1, overflow: 'hidden', marginBottom: 14 },
  imageArea: { height: 112, position: 'relative' },
  img: { width: '100%', height: '100%' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(17, 24, 39, 0.42)' },
  statusPill: { position: 'absolute', top: 10, right: 10, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: '600' },
  healthPill: { position: 'absolute', top: 10, left: 10, flexDirection: 'row', alignItems: 'baseline', gap: 1, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  healthScore: { fontSize: 13, fontWeight: '700' },
  healthPct: { fontSize: 10, fontWeight: '600' },
  nameArea: { position: 'absolute', bottom: 10, left: 12, right: 12 },
  machineId: { fontSize: 11, fontWeight: '700', color: '#E5E7EB' },
  machineName: { fontSize: 16, fontWeight: '700', color: '#ffffff', marginTop: 1 },
  body: { padding: 14, gap: 10 },
  deptRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dept: { fontSize: 12, fontWeight: '600' },
  loc: { fontSize: 12 },
  aiStrip: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, borderWidth: 1 },
  aiLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  aiText: { fontSize: 12, fontWeight: '600' },
  aiRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rulText: { fontSize: 11, fontWeight: '600' },
  metrics: { flexDirection: 'row', gap: 6 },
  metric: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 8, borderRadius: 8, borderWidth: 1 },
  metricVal: { fontSize: 12, fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 8 },
  actBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 38, borderRadius: 8 },
  actTextPrimary: { color: '#ffffff', fontSize: 13, fontWeight: '600' },
  actText: { fontSize: 13, fontWeight: '600' },
});

export default MachineCard;
