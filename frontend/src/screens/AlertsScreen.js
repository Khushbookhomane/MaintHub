import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAlert } from '../context/AlertContext';
import { useAuth } from '../context/AuthContext';
import WorkOrderModal from '../components/WorkOrderModal';
import { PageHeading } from '../components/DashboardShared';
import { CheckCircle2, Volume2, VolumeX, Wrench } from 'lucide-react-native';

export const AlertsScreen = () => {
  const { theme } = useTheme();
  const { alerts, acknowledgeAlert, resolveAlert, soundEnabled, setSoundEnabled } = useAlert();
  const { user, hasPermission } = useAuth();
  const [selectedMachineForWO, setSelectedMachineForWO] = useState(null);
  const [isWOOpen, setIsWOOpen] = useState(false);

  const activeAlerts = alerts.filter(a => !a.resolved);

  return (
    <View style={styles.container}>
      <View style={styles.headingRow}>
        <View style={{ flex: 1 }}>
          <PageHeading
            title={user?.role === 'Machine Operator' ? 'Station Alarms' : 'Alerts'}
            subtitle={user?.role === 'Machine Operator' ? 'Safety warnings on your station' : 'Active machine warnings and faults'}
          />
        </View>
        <TouchableOpacity
          onPress={() => setSoundEnabled(!soundEnabled)}
          style={[styles.alarmBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          {soundEnabled ? <Volume2 size={16} color={theme.success} /> : <VolumeX size={16} color={theme.textMuted} />}
          <Text style={[styles.alarmBtnText, { color: theme.textSecondary }]}>
            {soundEnabled ? 'Sound on' : 'Muted'}
          </Text>
        </TouchableOpacity>
      </View>

      {activeAlerts.length === 0 ? (
        <View style={[styles.emptyBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <CheckCircle2 size={32} color={theme.success} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>All Telemetry Optimal</Text>
          <Text style={[styles.emptySub, { color: theme.textSecondary }]}>No active emergency or warning dispatches.</Text>
        </View>
      ) : (
        activeAlerts.map(alert => {
          const isCritical = alert.severity === 'Critical' || alert.severity === 'Emergency';
          const col = isCritical ? theme.danger : theme.warning;

          return (
            <View key={alert.id} style={[styles.alertCard, { backgroundColor: theme.card, borderLeftColor: col, borderColor: theme.border }]}>
              <View style={styles.alertHeader}>
                <View style={styles.alertHeaderLeft}>
                  <View style={[styles.sevTag, { backgroundColor: `${col}18`, borderColor: `${col}35`, borderWidth: 1 }]}>
                    <Text style={[styles.sevTagText, { color: col }]}>{alert.severity.toUpperCase()}</Text>
                  </View>
                  <Text style={[styles.machineTag, { color: theme.primaryLight }]}>{alert.machineId}</Text>
                </View>
                {alert.acknowledged && (
                  <Text style={[styles.ackLabel, { color: theme.textMuted }]}>Acknowledged</Text>
                )}
              </View>

              <Text style={[styles.alertMsg, { color: theme.text }]}>{alert.message}</Text>

              {/* Action Buttons */}
              <View style={styles.btnRow}>
                {!alert.acknowledged && (
                  <TouchableOpacity
                    onPress={() => acknowledgeAlert(alert.id)}
                    style={[styles.smallBtn, { borderColor: theme.border }]}
                  >
                    <Text style={[styles.smallBtnText, { color: theme.textSecondary }]}>Acknowledge</Text>
                  </TouchableOpacity>
                )}

                {hasPermission('alert:manage') && (
                  <TouchableOpacity
                    onPress={() => resolveAlert(alert.id)}
                    style={[styles.smallBtn, { backgroundColor: 'rgba(16, 185, 129, 0.15)', borderColor: `${theme.success}40` }]}
                  >
                    <Text style={[styles.smallBtnText, { color: theme.success }]}>Resolve</Text>
                  </TouchableOpacity>
                )}

                {hasPermission('maintenance:create') && (
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedMachineForWO(alert.machineId);
                      setIsWOOpen(true);
                    }}
                    style={[styles.smallBtn, { backgroundColor: theme.secondary }]}
                  >
                    <Wrench size={11} color="#ffffff" />
                    <Text style={[styles.smallBtnText, { color: '#ffffff' }]}>Work Order</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })
      )}

      <WorkOrderModal
        isOpen={isWOOpen}
        onClose={() => setIsWOOpen(false)}
        machineId={selectedMachineForWO || 'LATHE_001'}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 14 },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  alarmBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, height: 36, borderRadius: 10, borderWidth: 1 },
  alarmBtnText: { fontSize: 12, fontWeight: '600' },
  emptyBox: { padding: 28, borderRadius: 12, borderWidth: 1, alignItems: 'center', gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginTop: 4 },
  emptySub: { fontSize: 13 },
  alertCard: { padding: 14, borderRadius: 12, borderWidth: 1, borderLeftWidth: 4, gap: 10 },
  alertHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  alertHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sevTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  sevTagText: { fontSize: 10, fontWeight: '700' },
  machineTag: { fontSize: 12, fontWeight: '700' },
  ackLabel: { fontSize: 11, fontWeight: '600' },
  alertMsg: { fontSize: 14, fontWeight: '500', lineHeight: 20 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 2 },
  smallBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, minHeight: 36, borderRadius: 8, borderWidth: 1 },
  smallBtnText: { fontSize: 12, fontWeight: '600' }
});

export default AlertsScreen;
