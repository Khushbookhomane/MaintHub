import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useMachine } from '../../context/MachineContext';
import { useBLE } from '../../context/BLEContext';
import { useAlert } from '../../context/AlertContext';
import apiClient from '../../api/client';
import WorkOrderModal from '../../components/WorkOrderModal';
import { RoleBanner, KpiCard, FleetDistributionCard } from '../../components/DashboardShared';
import { Wrench, AlertTriangle, Clock, Shield, Plus, FileBarChart, User } from 'lucide-react-native';

const ManagerDashboard = ({ onNavigate }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { machines, setSelectedMachineId } = useMachine();
  const { isConnected } = useBLE();
  const { activeAlertsCount } = useAlert();

  const [workOrders, setWorkOrders] = useState([]);
  const [isWOOpen, setIsWOOpen] = useState(false);
  const [woMachineId, setWoMachineId] = useState('PRESS_003');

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

  const openOrders = workOrders.filter((w) => w.status !== 'Completed' && w.status !== 'Cancelled');
  const urgentOrders = openOrders.filter((w) => w.priority === 'Emergency' || w.priority === 'High');
  const degradedMachines = [...machines]
    .filter((m) => m.status === 'Warning' || m.status === 'Critical' || (m.healthScore || 100) < 85)
    .sort((a, b) => (a.rulHours || 9999) - (b.rulHours || 9999));

  const minRul = machines.length > 0 ? Math.min(...machines.map((m) => m.rulHours || 720)) : 720;

  return (
    <View style={s.screen}>
      <RoleBanner
        roleTitle="Maintenance Manager • Reliability"
        roleSubtitle="Work Order Dispatch & RUL Scheduling"
        accentColor="#8b5cf6"
        userName={user?.name}
        userDepartment={user?.department}
        isConnected={isConnected}
      />

      {/* Manager Action Row */}
      <View style={s.actionRow}>
        <TouchableOpacity
          onPress={() => {
            setWoMachineId(degradedMachines[0]?.machineId || machines[0]?.machineId || 'LATHE_001');
            setIsWOOpen(true);
          }}
          activeOpacity={0.85}
          style={[s.actionBtn, { backgroundColor: theme.secondary }]}
        >
          <Plus size={14} color="#fff" />
          <Text style={s.actionBtnText}>Dispatch Work Order</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => onNavigate && onNavigate('reports')}
          activeOpacity={0.85}
          style={[s.actionBtn, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }]}
        >
          <FileBarChart size={14} color={theme.primary} />
          <Text style={[s.actionBtnText, { color: theme.primary }]}>ISO Audit</Text>
        </TouchableOpacity>
      </View>

      <View style={s.kpiGrid}>
        <KpiCard
          icon={Wrench}
          iconColor={theme.secondary}
          value={openOrders.length}
          label="Open work orders"
          sub={`${urgentOrders.length} high priority`}
          subColor={urgentOrders.length > 0 ? theme.danger : theme.textSecondary}
        />
        <KpiCard
          icon={Shield}
          iconColor={degradedMachines.length > 0 ? theme.warning : theme.success}
          value={degradedMachines.length}
          valueColor={degradedMachines.length > 0 ? theme.warning : theme.success}
          label="Need attention"
          sub="Health below 85%"
        />
        <KpiCard
          icon={Clock}
          iconColor={minRul < 100 ? theme.danger : theme.primary}
          value={`${minRul}h`}
          valueColor={minRul < 100 ? theme.danger : theme.text}
          label="Lowest est. RUL"
          sub="Next service window"
        />
        <KpiCard
          icon={AlertTriangle}
          iconColor={theme.danger}
          value={activeAlertsCount}
          label="Active alerts"
          sub="Across all bays"
        />
      </View>

      <FleetDistributionCard machines={machines} />

      {/* Open Dispatch Queue */}
      <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={s.cardHeader}>
          <Text style={[s.cardTitle, { color: theme.text }]}>Active Dispatch Queue</Text>
          <TouchableOpacity onPress={() => onNavigate && onNavigate('maintenance')}>
            <Text style={[s.link, { color: theme.primary }]}>Manage All →</Text>
          </TouchableOpacity>
        </View>

        {openOrders.length === 0 ? (
          <Text style={[s.emptyText, { color: theme.textSecondary }]}>No pending maintenance work orders.</Text>
        ) : (
          openOrders.slice(0, 3).map((wo) => {
            const pCol = wo.priority === 'Emergency' || wo.priority === 'High' ? theme.danger : theme.secondary;
            return (
              <View key={wo.id || wo.ticketId} style={[s.woRow, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}>
                <View style={s.woTop}>
                  <Text style={[s.woId, { color: theme.primaryLight }]}>
                    {wo.ticketId} • {wo.machineId}
                  </Text>
                  <View style={[s.badge, { backgroundColor: `${pCol}20` }]}>
                    <Text style={[s.badgeText, { color: pCol }]}>{wo.priority}</Text>
                  </View>
                </View>
                <Text style={[s.woTitle, { color: theme.text }]} numberOfLines={1}>
                  {wo.title}
                </Text>
                <View style={s.woFooter}>
                  <View style={s.assigneeWrap}>
                    <User size={11} color={theme.textSecondary} />
                    <Text style={[s.woMeta, { color: theme.textSecondary }]}>{wo.assignedTo}</Text>
                  </View>
                  <Text style={[s.woMeta, { color: theme.warning }]}>{wo.status}</Text>
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* RUL Intervention Queue */}
      <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[s.cardTitle, { color: theme.text }]}>Predictive Maintenance Priorities</Text>
        {degradedMachines.length === 0 ? (
          <Text style={[s.emptyText, { color: theme.success }]}>All machines operating within optimal RUL envelope.</Text>
        ) : (
          degradedMachines.map((m) => {
            const col = m.status === 'Critical' ? theme.danger : theme.warning;
            return (
              <View key={m.machineId} style={[s.rulRow, { borderBottomColor: theme.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[s.woId, { color: col }]}>
                    {m.machineId} • RUL {m.rulHours}h ({m.healthScore}%)
                  </Text>
                  <Text style={[s.woTitle, { color: theme.text }]} numberOfLines={1}>
                    {m.prediction}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    setSelectedMachineId(m.machineId);
                    setWoMachineId(m.machineId);
                    setIsWOOpen(true);
                  }}
                  style={[s.dispatchBtn, { backgroundColor: `${col}18`, borderColor: `${col}45` }]}
                >
                  <Text style={[s.dispatchText, { color: col }]}>Dispatch</Text>
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </View>

      <WorkOrderModal
        isOpen={isWOOpen}
        onClose={() => setIsWOOpen(false)}
        machineId={woMachineId}
        onSuccess={fetchOrders}
      />
    </View>
  );
};

const s = StyleSheet.create({
  screen: { gap: 14 },
  actionRow: { flexDirection: 'row', gap: 10 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 42,
    borderRadius: 10
  },
  actionBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' },
  card: { padding: 14, borderRadius: 12, borderWidth: 1, gap: 10 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 14, fontWeight: '700' },
  link: { fontSize: 13, fontWeight: '600' },
  emptyText: { fontSize: 13, paddingVertical: 6 },
  woRow: { padding: 12, borderRadius: 10, borderWidth: 1, gap: 4 },
  woTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  woId: { fontSize: 11, fontWeight: '700' },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: '700' },
  woTitle: { fontSize: 14, fontWeight: '600' },
  woFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
  assigneeWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  woMeta: { fontSize: 12, fontWeight: '500' },
  rulRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 9,
    borderBottomWidth: 0.5
  },
  dispatchBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  dispatchText: { fontSize: 12, fontWeight: '600' }
});

export default ManagerDashboard;
