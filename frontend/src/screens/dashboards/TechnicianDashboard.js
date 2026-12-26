import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useMachine } from '../../context/MachineContext';
import { useBLE } from '../../context/BLEContext';
import { useAlert } from '../../context/AlertContext';
import apiClient from '../../api/client';
import { RoleBanner, KpiCard } from '../../components/DashboardShared';
import {
  Wrench,
  CheckCircle2,
  AlertTriangle,
  Bluetooth,
  Activity,
  Cpu
} from 'lucide-react-native';

const TechnicianDashboard = ({ onNavigate }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { setSelectedMachineId } = useMachine();
  const { isConnected, activeDevice } = useBLE();
  const { alerts, activeAlertsCount, acknowledgeAlert } = useAlert();

  const [workOrders, setWorkOrders] = useState([]);

  const fetchOrders = async () => {
    try {
      const res = await apiClient.get('/maintenance');
      if (res.data?.success) {
        setWorkOrders(res.data.workOrders || []);
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleComplete = async (ticketId) => {
    try {
      await apiClient.put(`/maintenance/${ticketId}`, { status: 'Completed' });
    } catch (_) {}
    setWorkOrders((prev) =>
      prev.map((w) => (w.ticketId === ticketId || w.id === ticketId ? { ...w, status: 'Completed' } : w))
    );
  };

  const myAssignedOpen = workOrders.filter(
    (w) =>
      w.status !== 'Completed' &&
      w.status !== 'Cancelled' &&
      (!user?.name || (w.assignedTo || '').toLowerCase().includes(user.name.toLowerCase()))
  );
  const displayOrders =
    myAssignedOpen.length > 0
      ? myAssignedOpen
      : workOrders.filter((w) => w.status !== 'Completed' && w.status !== 'Cancelled');
  const completedCount = workOrders.filter((w) => w.status === 'Completed').length;
  const unresolvedAlerts = alerts.filter((a) => !a.resolved).slice(0, 4);

  return (
    <View style={s.screen}>
      <RoleBanner
        roleTitle="Technician • Field Workbench"
        roleSubtitle="Assigned Repairs & Hardware Diagnostics"
        accentColor="#f97316"
        userName={user?.name}
        userDepartment={user?.department}
        isConnected={isConnected}
      />

      {/* Field Quick Tools */}
      <View style={s.toolRow}>
        <TouchableOpacity
          onPress={() => onNavigate && onNavigate('bluetooth')}
          activeOpacity={0.85}
          style={[s.toolBtn, { backgroundColor: theme.primary }]}
        >
          <Bluetooth size={14} color="#fff" />
          <Text style={s.toolText}>ESP32 Probe</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => onNavigate && onNavigate('live-monitoring')}
          activeOpacity={0.85}
          style={[s.toolBtn, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }]}
        >
          <Activity size={14} color={theme.success} />
          <Text style={[s.toolText, { color: theme.success }]}>Live Stream</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => onNavigate && onNavigate('ai-analysis')}
          activeOpacity={0.85}
          style={[s.toolBtn, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }]}
        >
          <Cpu size={14} color={theme.rpmColor} />
          <Text style={[s.toolText, { color: theme.rpmColor }]}>AI Faults</Text>
        </TouchableOpacity>
      </View>

      <View style={s.kpiGrid}>
        <KpiCard
          icon={Wrench}
          iconColor={theme.secondary}
          value={myAssignedOpen.length}
          label="My open tasks"
          sub={`${displayOrders.length} total in queue`}
        />
        <KpiCard
          icon={CheckCircle2}
          iconColor={theme.success}
          value={completedCount}
          valueColor={theme.success}
          label="Completed"
          sub="Service logs saved"
        />
        <KpiCard
          icon={AlertTriangle}
          iconColor={activeAlertsCount > 0 ? theme.danger : theme.success}
          value={activeAlertsCount}
          valueColor={activeAlertsCount > 0 ? theme.danger : theme.text}
          label="Active alerts"
          sub="Tap below to inspect"
        />
        <KpiCard
          icon={Bluetooth}
          iconColor={isConnected ? theme.success : theme.textMuted}
          value={isConnected ? 'Paired' : 'Ready'}
          label="BLE sensor"
          sub={activeDevice?.name || 'Tap Bluetooth to scan'}
        />
      </View>

      {/* Technician Work Order Checklist */}
      <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={s.cardHeader}>
          <Text style={[s.cardTitle, { color: theme.text }]}>My Repair Checklist</Text>
          <TouchableOpacity onPress={() => onNavigate && onNavigate('maintenance')}>
            <Text style={[s.link, { color: theme.primary }]}>All Orders →</Text>
          </TouchableOpacity>
        </View>

        {displayOrders.length === 0 ? (
          <Text style={[s.emptyText, { color: theme.success }]}>All assigned maintenance tasks are completed.</Text>
        ) : (
          displayOrders.map((wo) => {
            const pCol = wo.priority === 'Emergency' || wo.priority === 'High' ? theme.danger : theme.secondary;
            return (
              <View key={wo.id || wo.ticketId} style={[s.taskCard, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}>
                <View style={s.taskTop}>
                  <Text style={[s.taskId, { color: theme.primaryLight }]}>
                    {wo.ticketId} • {wo.machineId}
                  </Text>
                  <View style={[s.badge, { backgroundColor: `${pCol}20` }]}>
                    <Text style={[s.badgeText, { color: pCol }]}>{wo.priority}</Text>
                  </View>
                </View>
                <Text style={[s.taskTitle, { color: theme.text }]}>{wo.title}</Text>
                <Text style={[s.taskDesc, { color: theme.textSecondary }]} numberOfLines={2}>
                  {wo.description}
                </Text>

                <View style={s.taskActions}>
                  <TouchableOpacity
                    onPress={() => {
                      setSelectedMachineId(wo.machineId);
                      onNavigate && onNavigate('live-monitoring');
                    }}
                    style={[s.smallBtn, { borderColor: theme.border, backgroundColor: theme.card }]}
                  >
                    <Text style={[s.smallBtnText, { color: theme.primaryLight }]}>Inspect Machine</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleComplete(wo.ticketId || wo.id)}
                    style={[s.smallBtn, { borderColor: `${theme.success}40`, backgroundColor: theme.successBg }]}
                  >
                    <CheckCircle2 size={12} color={theme.success} />
                    <Text style={[s.smallBtnText, { color: theme.success }]}>Mark Done</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* Active Alerts to Acknowledge / Inspect */}
      <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={s.cardHeader}>
          <Text style={[s.cardTitle, { color: theme.text }]}>Active Machine Alarms</Text>
          <TouchableOpacity onPress={() => onNavigate && onNavigate('alerts')}>
            <Text style={[s.link, { color: theme.primary }]}>Alert Center →</Text>
          </TouchableOpacity>
        </View>

        {unresolvedAlerts.length === 0 ? (
          <Text style={[s.emptyText, { color: theme.textSecondary }]}>No unresolved machine alarms.</Text>
        ) : (
          unresolvedAlerts.map((a, idx) => {
            const col = a.severity === 'Critical' || a.severity === 'Emergency' ? theme.danger : theme.warning;
            return (
              <View key={a.id || idx} style={[s.alertRow, { borderBottomColor: theme.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[s.taskId, { color: col }]}>
                    {a.machineId} • {a.severity}
                  </Text>
                  <Text style={[s.alertMsg, { color: theme.text }]} numberOfLines={2}>
                    {a.message}
                  </Text>
                </View>
                {!a.acknowledged && (
                  <TouchableOpacity
                    onPress={() => acknowledgeAlert(a.id)}
                    style={[s.ackBtn, { borderColor: `${theme.primary}50`, backgroundColor: theme.primaryMuted }]}
                  >
                    <Text style={[s.ackText, { color: theme.primaryLight }]}>Ack</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })
        )}
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  screen: { gap: 14 },
  toolRow: { flexDirection: 'row', gap: 8 },
  toolBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 42,
    borderRadius: 10
  },
  toolText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' },
  card: { padding: 14, borderRadius: 12, borderWidth: 1, gap: 10 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 14, fontWeight: '700' },
  link: { fontSize: 13, fontWeight: '600' },
  emptyText: { fontSize: 13, paddingVertical: 4 },
  taskCard: { padding: 12, borderRadius: 10, borderWidth: 1, gap: 6 },
  taskTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  taskId: { fontSize: 11, fontWeight: '700' },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: '700' },
  taskTitle: { fontSize: 14, fontWeight: '600' },
  taskDesc: { fontSize: 12, lineHeight: 17 },
  taskActions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  smallBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 36,
    borderRadius: 8,
    borderWidth: 1
  },
  smallBtnText: { fontSize: 12, fontWeight: '600' },
  alertRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
    borderBottomWidth: 0.5
  },
  alertMsg: { fontSize: 12, marginTop: 2 },
  ackBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  ackText: { fontSize: 12, fontWeight: '600' }
});

export default TechnicianDashboard;
