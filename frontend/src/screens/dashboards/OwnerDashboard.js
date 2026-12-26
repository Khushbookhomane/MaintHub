import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useMachine } from '../../context/MachineContext';
import { useBLE } from '../../context/BLEContext';
import { useAlert } from '../../context/AlertContext';
import apiClient from '../../api/client';
import ReportModal from '../../components/ReportModal';
import { RoleBanner, KpiCard, FleetDistributionCard } from '../../components/DashboardShared';
import {
  TrendingUp,
  DollarSign,
  ShieldAlert,
  Activity,
  FileBarChart,
  Cpu,
  ChevronRight,
  Building2
} from 'lucide-react-native';

const OwnerDashboard = ({ onNavigate }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const { machines, stats, setSelectedMachineId } = useMachine();
  const { isConnected } = useBLE();
  const { criticalAlertsCount, activeAlertsCount } = useAlert();

  const [maintenanceCost, setMaintenanceCost] = useState(0);
  const [isReportOpen, setIsReportOpen] = useState(false);

  useEffect(() => {
    apiClient
      .get('/maintenance')
      .then((res) => {
        if (res.data?.success && Array.isArray(res.data.workOrders)) {
          const total = res.data.workOrders.reduce((acc, w) => acc + (Number(w.cost) || 0), 0);
          setMaintenanceCost(total);
        }
      })
      .catch(() => {});
  }, []);

  const totalMachines = machines.length || stats.totalMachines || 0;
  const operationalCount = machines.filter((m) => m.status === 'Operational').length;
  const availabilityPct = totalMachines > 0 ? Math.round((operationalCount / totalMachines) * 100) : 0;

  // Group machines by department for executive rollup
  const deptMap = {};
  machines.forEach((m) => {
    const dept = m.department || 'General Plant';
    if (!deptMap[dept]) {
      deptMap[dept] = { count: 0, totalHealth: 0, critical: 0 };
    }
    deptMap[dept].count += 1;
    deptMap[dept].totalHealth += m.healthScore || 0;
    if (m.status === 'Critical') deptMap[dept].critical += 1;
  });
  const departments = Object.entries(deptMap).map(([name, info]) => ({
    name,
    count: info.count,
    avgHealth: Math.round(info.totalHealth / info.count),
    critical: info.critical
  }));

  // Highest failure-risk machines first
  const highRiskMachines = [...machines]
    .sort((a, b) => (a.healthScore || 0) - (b.healthScore || 0))
    .slice(0, 3);

  return (
    <View style={s.screen}>
      <RoleBanner
        roleTitle="Owner • Executive View"
        roleSubtitle="Plant Availability & Risk Exposure"
        accentColor="#f59e0b"
        userName={user?.name}
        userDepartment={user?.department}
        isConnected={isConnected}
      />

      {/* Executive Action Strip */}
      <View style={s.actionRow}>
        <TouchableOpacity
          onPress={() => setIsReportOpen(true)}
          activeOpacity={0.85}
          style={[s.actionBtn, { backgroundColor: theme.primary }]}
        >
          <FileBarChart size={14} color="#fff" />
          <Text style={s.actionBtnText}>Executive Audit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => onNavigate && onNavigate('ai-analysis')}
          activeOpacity={0.85}
          style={[s.actionBtn, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }]}
        >
          <Cpu size={14} color={theme.primary} />
          <Text style={[s.actionBtnText, { color: theme.primary }]}>AI Risk Forecast</Text>
        </TouchableOpacity>
      </View>

      <View style={s.kpiGrid}>
        <KpiCard
          icon={TrendingUp}
          iconColor={theme.success}
          value={`${stats.averageHealthScore}%`}
          valueColor={theme.success}
          label="Plant health"
          sub={`${operationalCount} of ${totalMachines} healthy`}
        />
        <KpiCard
          icon={Activity}
          iconColor={theme.primary}
          value={`${availabilityPct}%`}
          label="Availability"
          sub="Machines running"
        />
        <KpiCard
          icon={ShieldAlert}
          iconColor={criticalAlertsCount > 0 ? theme.danger : theme.warning}
          value={criticalAlertsCount}
          valueColor={criticalAlertsCount > 0 ? theme.danger : theme.warning}
          label="Critical risks"
          sub={`${activeAlertsCount} active alerts`}
        />
        <KpiCard
          icon={DollarSign}
          iconColor={theme.secondary}
          value={`₹${maintenanceCost.toLocaleString('en-IN')}`}
          label="Maintenance cost"
          sub="Logged work orders"
        />
      </View>

      <FleetDistributionCard machines={machines} />

      {/* Department Health Rollup */}
      <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={s.cardHeader}>
          <View style={s.cardTitleRow}>
            <Building2 size={15} color="#f59e0b" />
            <Text style={[s.cardTitle, { color: theme.text }]}>Department Health Summary</Text>
          </View>
          <TouchableOpacity onPress={() => onNavigate && onNavigate('reports')}>
            <Text style={[s.link, { color: theme.primary }]}>Reports →</Text>
          </TouchableOpacity>
        </View>

        {departments.map((d) => {
          const col = d.avgHealth >= 80 ? theme.success : d.avgHealth >= 60 ? theme.warning : theme.danger;
          return (
            <View key={d.name} style={[s.deptRow, { borderBottomColor: theme.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={[s.deptName, { color: theme.text }]}>{d.name}</Text>
                <Text style={[s.deptMeta, { color: theme.textSecondary }]}>
                  {d.count} asset{d.count > 1 ? 's' : ''}
                  {d.critical > 0 ? ` • ${d.critical} critical` : ''}
                </Text>
              </View>
              <View style={[s.scoreBadge, { backgroundColor: `${col}18` }]}>
                <Text style={[s.scoreText, { color: col }]}>{d.avgHealth}%</Text>
              </View>
            </View>
          );
        })}
      </View>

      {/* Highest Exposure Machines */}
      <View style={[s.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={s.cardHeader}>
          <Text style={[s.cardTitle, { color: theme.text }]}>Top Asset Risk Watchlist</Text>
          <TouchableOpacity onPress={() => onNavigate && onNavigate('machine-management')}>
            <Text style={[s.link, { color: theme.primary }]}>All Assets →</Text>
          </TouchableOpacity>
        </View>

        {highRiskMachines.map((m) => {
          const col = m.status === 'Critical' ? theme.danger : m.status === 'Warning' ? theme.warning : theme.success;
          return (
            <TouchableOpacity
              key={m.machineId}
              activeOpacity={0.8}
              onPress={() => {
                setSelectedMachineId(m.machineId);
                onNavigate && onNavigate('ai-analysis');
              }}
              style={[s.riskRow, { backgroundColor: theme.cardElevated, borderColor: theme.border }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[s.riskId, { color: col }]}>
                  {m.machineId} • {m.status.toUpperCase()}
                </Text>
                <Text style={[s.riskName, { color: theme.text }]} numberOfLines={1}>
                  {m.name}
                </Text>
                <Text style={[s.riskSub, { color: theme.textSecondary }]} numberOfLines={1}>
                  {m.prediction} • RUL {m.rulHours}h • Failure {m.failureProbability}%
                </Text>
              </View>
              <ChevronRight size={16} color={theme.textMuted} />
            </TouchableOpacity>
          );
        })}
      </View>

      <ReportModal isOpen={isReportOpen} onClose={() => setIsReportOpen(false)} />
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
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cardTitle: { fontSize: 14, fontWeight: '700' },
  link: { fontSize: 13, fontWeight: '600' },
  deptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderBottomWidth: 0.5
  },
  deptName: { fontSize: 14, fontWeight: '600' },
  deptMeta: { fontSize: 12, marginTop: 1 },
  scoreBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  scoreText: { fontSize: 13, fontWeight: '700' },
  riskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    gap: 8
  },
  riskId: { fontSize: 11, fontWeight: '700' },
  riskName: { fontSize: 14, fontWeight: '600', marginTop: 1 },
  riskSub: { fontSize: 12, marginTop: 2 }
});

export default OwnerDashboard;
