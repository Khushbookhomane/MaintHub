import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useMachine } from '../../context/MachineContext';
import { useBLE } from '../../context/BLEContext';
import { useAlert } from '../../context/AlertContext';
import SimulateModal from '../../components/SimulateModal';
import MachineCard from '../../components/MachineCard';
import { RoleBanner, KpiCard, FleetDistributionCard } from '../../components/DashboardShared';
import {
  Server,
  Bluetooth,
  AlertTriangle,
  Wrench,
  Cpu,
  Settings,
  ShieldCheck,
  ChevronRight
} from 'lucide-react-native';

const AdminDashboard = ({ onNavigate }) => {
  const { theme } = useTheme();
  const { user, demoUsers, switchRole } = useAuth();
  const { machines, setSelectedMachineId, stats } = useMachine();
  const {
    isConnected,
    activeDevice,
    bluetoothState,
    packetCount,
    backendSyncStatus,
    isSimulationEnabled
  } = useBLE();
  const { activeAlertsCount, criticalAlertsCount } = useAlert();

  const [isSimOpen, setIsSimOpen] = useState(false);

  return (
    <View style={s.screen}>
      <RoleBanner
        roleTitle="Administrator • System Control"
        roleSubtitle="IoT Gateway, Fleet & RBAC Governance"
        accentColor="#0ea5e9"
        userName={user?.name}
        userDepartment={user?.department}
        isConnected={isConnected}
      />

      {/* Admin Quick Actions */}
      <View style={s.quickRow}>
        <TouchableOpacity
          onPress={() => onNavigate && onNavigate('bluetooth')}
          activeOpacity={0.85}
          style={[s.quickBtn, { backgroundColor: theme.primary }]}
        >
          <Bluetooth size={14} color="#fff" />
          <Text style={s.quickBtnText}>BLE Gateway</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setIsSimOpen(true)}
          activeOpacity={0.85}
          style={[s.quickBtn, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }]}
        >
          <Cpu size={14} color={theme.secondary} />
          <Text style={[s.quickBtnText, { color: theme.secondary }]}>Simulate</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => onNavigate && onNavigate('settings')}
          activeOpacity={0.85}
          style={[s.quickBtn, { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1 }]}
        >
          <Settings size={14} color={theme.textSecondary} />
          <Text style={[s.quickBtnText, { color: theme.textSecondary }]}>Settings</Text>
        </TouchableOpacity>
      </View>

      <View style={s.kpiGrid}>
        <KpiCard
          icon={Server}
          iconColor={theme.primary}
          value={stats.totalMachines}
          label="Machines"
          sub={`${stats.activeMachines} operational`}
          subColor={theme.success}
        />
        <KpiCard
          icon={Bluetooth}
          iconColor={isConnected ? theme.success : theme.textMuted}
          value={isConnected ? 'Online' : 'Idle'}
          valueColor={isConnected ? theme.success : theme.text}
          label="ESP32 sensor"
          sub={`${packetCount} packets · ${bluetoothState}`}
        />
        <KpiCard
          icon={AlertTriangle}
          iconColor={criticalAlertsCount > 0 ? theme.danger : theme.warning}
          value={activeAlertsCount}
          valueColor={criticalAlertsCount > 0 ? theme.danger : theme.text}
          label="Active alerts"
          sub={`${criticalAlertsCount} critical`}
        />
        <KpiCard
          icon={Wrench}
          iconColor={theme.rpmColor}
          value={stats.pendingMaintenance}
          label="Open tasks"
          sub={`Sync: ${backendSyncStatus}`}
        />
      </View>

      {/* Gateway & Telemetry Status Card */}
      <TouchableOpacity
        onPress={() => onNavigate && onNavigate('bluetooth')}
        activeOpacity={0.85}
        style={[s.gatewayCard, { backgroundColor: theme.card, borderColor: theme.border }]}
      >
        <View style={{ flex: 1 }}>
          <Text style={[s.cardTitle, { color: theme.text }]}>
            {activeDevice ? `Active Node: ${activeDevice.name}` : 'No ESP32 Node Connected'}
          </Text>
          <Text style={[s.gatewaySub, { color: theme.textSecondary }]}>
            Adapter: {bluetoothState} • Backend Sync: {backendSyncStatus} • Mode:{' '}
            {isSimulationEnabled ? 'Simulation' : 'Real BLE Hardware'}
          </Text>
        </View>
        <ChevronRight size={18} color={theme.primary} />
      </TouchableOpacity>

      <FleetDistributionCard machines={machines} />

      {/* RBAC Role Switcher Panel for Admin Verification */}
      <View style={[s.rbacCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={s.cardHeader}>
          <View style={s.cardTitleRow}>
            <ShieldCheck size={15} color={theme.primary} />
            <Text style={[s.cardTitle, { color: theme.text }]}>Role Dashboards & Access Control</Text>
          </View>
        </View>
        <Text style={[s.rbacSub, { color: theme.textSecondary }]}>
          Preview any plant profile dashboard instantly:
        </Text>
        <View style={s.roleWrap}>
          {demoUsers.map((u) => {
            const active = user?.role === u.role;
            return (
              <TouchableOpacity
                key={u.id}
                onPress={() => switchRole(u.role)}
                style={[
                  s.roleChip,
                  {
                    backgroundColor: active ? theme.primaryMuted : theme.cardElevated,
                    borderColor: active ? theme.primary : theme.border
                  }
                ]}
              >
                <Text style={[s.roleChipText, { color: active ? theme.primaryLight : theme.textSecondary }]}>
                  {u.role}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Machine Fleet Preview */}
      <View style={s.sectionRow}>
        <Text style={[s.sectionTitle, { color: theme.text }]}>Machine Fleet</Text>
        <TouchableOpacity onPress={() => onNavigate && onNavigate('machine-management')}>
          <Text style={[s.link, { color: theme.primary }]}>Configure →</Text>
        </TouchableOpacity>
      </View>

      {machines.slice(0, 2).map((m) => (
        <MachineCard
          key={m.machineId}
          machine={m}
          onSelect={() => setSelectedMachineId(m.machineId)}
          onLiveMonitor={() => {
            setSelectedMachineId(m.machineId);
            onNavigate && onNavigate('live-monitoring');
          }}
          onAiDiagnostics={() => {
            setSelectedMachineId(m.machineId);
            onNavigate && onNavigate('ai-analysis');
          }}
        />
      ))}

      <SimulateModal isOpen={isSimOpen} onClose={() => setIsSimOpen(false)} />
    </View>
  );
};

const s = StyleSheet.create({
  screen: { gap: 14 },
  quickRow: { flexDirection: 'row', gap: 8 },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 42,
    borderRadius: 10
  },
  quickBtnText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' },
  gatewayCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10
  },
  cardTitle: { fontSize: 14, fontWeight: '700' },
  gatewaySub: { fontSize: 12, marginTop: 3 },
  rbacCard: { padding: 14, borderRadius: 12, borderWidth: 1, gap: 8 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rbacSub: { fontSize: 12 },
  roleWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  roleChip: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 8, borderWidth: 1 },
  roleChipText: { fontSize: 12, fontWeight: '600' },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  link: { fontSize: 13, fontWeight: '600' }
});

export default AdminDashboard;
