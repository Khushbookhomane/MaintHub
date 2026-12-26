import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useMachine } from '../context/MachineContext';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';
import WorkOrderModal from '../components/WorkOrderModal';
import { PageHeading } from '../components/DashboardShared';
import { Plus, CheckCircle2, User } from 'lucide-react-native';

export const MaintenanceScreen = () => {
  const { theme } = useTheme();
  const { machines } = useMachine();
  const { user, hasPermission, roleConfig } = useAuth();
  const [workOrders, setWorkOrders] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchOrders = async () => {
    try {
      const res = await apiClient.get('/maintenance');
      if (res.data.success) {
        setWorkOrders(res.data.workOrders);
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleMarkDone = async (id) => {
    try {
      await apiClient.put(`/maintenance/${id}`, { status: 'Completed' });
      setWorkOrders(prev => prev.map(w => w.ticketId === id || w.id === id ? { ...w, status: 'Completed' } : w));
    } catch (e) {
      setWorkOrders(prev => prev.map(w => w.ticketId === id || w.id === id ? { ...w, status: 'Completed' } : w));
    }
  };

  const orderedWorkOrders =
    user?.role === 'Technician'
      ? [...workOrders].sort((a, b) => {
          const aMine = (a.assignedTo || '').toLowerCase().includes((user?.name || '').toLowerCase()) ? 0 : 1;
          const bMine = (b.assignedTo || '').toLowerCase().includes((user?.name || '').toLowerCase()) ? 0 : 1;
          return aMine - bMine;
        })
      : workOrders;

  return (
    <View style={styles.container}>
      <PageHeading
        title={user?.role === 'Technician' ? 'My Tasks' : 'Work Orders'}
        subtitle={user?.role === 'Technician' ? `Assigned tasks for ${user?.name}` : 'Schedule and track maintenance'}
        actionLabel={hasPermission('maintenance:create') ? 'New Task' : null}
        actionIcon={Plus}
        actionColor={roleConfig.accent}
        onAction={() => setIsModalOpen(true)}
      />

      {/* Orders List */}
      {orderedWorkOrders.map(wo => {
        const isDone = wo.status === 'Completed';
        const isEmerg = wo.priority === 'Emergency' || wo.priority === 'High';
        const pCol = isEmerg ? theme.danger : theme.secondary;

        return (
          <View key={wo.id || wo.ticketId} style={[styles.orderCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.orderHeader}>
              <Text style={[styles.ticketId, { color: theme.primaryLight }]}>{wo.ticketId}</Text>
              <View style={[styles.pBadge, { backgroundColor: `${pCol}20` }]}>
                <Text style={[styles.pText, { color: pCol }]}>{wo.priority}</Text>
              </View>
            </View>

            <Text style={[styles.orderTitle, { color: theme.text }]}>{wo.title}</Text>
            <Text style={[styles.orderDesc, { color: theme.textSecondary }]} numberOfLines={2}>{wo.description}</Text>

            <View style={[styles.metaStrip, { backgroundColor: theme.bg }]}>
              <View style={styles.metaRow}>
                <User size={11} color={theme.primary} />
                <Text style={[styles.metaVal, { color: theme.text }]}>{wo.assignedTo}</Text>
              </View>
              <Text style={[styles.metaVal, { color: theme.success }]}>₹{Number(wo.cost || 0).toLocaleString('en-IN')}</Text>
            </View>

            {!isDone ? (
              <TouchableOpacity
                onPress={() => handleMarkDone(wo.ticketId)}
                style={[styles.doneBtn, { backgroundColor: 'rgba(16, 185, 129, 0.15)', borderColor: `${theme.success}40` }]}
              >
                <CheckCircle2 size={13} color={theme.success} />
                <Text style={[styles.doneText, { color: theme.success }]}>Mark Completed</Text>
              </TouchableOpacity>
            ) : (
              <View style={[styles.doneTag, { backgroundColor: theme.successBg }]}>
                <Text style={[styles.doneTagText, { color: theme.success }]}>✓ Task Completed</Text>
              </View>
            )}
          </View>
        );
      })}

      <WorkOrderModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        machineId={machines[0]?.machineId || 'LATHE_001'}
        onSuccess={fetchOrders}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 14 },
  headerCard: { padding: 16, borderRadius: 18, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconWrap: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '800' },
  subTitle: { fontSize: 11, marginTop: 1 },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 13, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  orderCard: { padding: 14, borderRadius: 12, borderWidth: 1, gap: 8 },
  orderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ticketId: { fontSize: 12, fontWeight: '700' },
  pBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  pText: { fontSize: 11, fontWeight: '600' },
  orderTitle: { fontSize: 15, fontWeight: '600' },
  orderDesc: { fontSize: 13, lineHeight: 18 },
  metaStrip: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 10, borderRadius: 8, marginVertical: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaVal: { fontSize: 13, fontWeight: '600' },
  doneBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 40, borderRadius: 8, borderWidth: 1, marginTop: 2 },
  doneText: { fontSize: 13, fontWeight: '600' },
  doneTag: { paddingVertical: 9, borderRadius: 8, alignItems: 'center' },
  doneTagText: { fontSize: 13, fontWeight: '600' }
});

export default MaintenanceScreen;
