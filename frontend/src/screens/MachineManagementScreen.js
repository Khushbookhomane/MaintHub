import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useMachine } from '../context/MachineContext';
import { useAuth } from '../context/AuthContext';
import MachineCard from '../components/MachineCard';
import MachineModal from '../components/MachineModal';
import { PageHeading } from '../components/DashboardShared';
import { Plus, Search } from 'lucide-react-native';

export const MachineManagementScreen = ({ onSelectMachine }) => {
  const { theme } = useTheme();
  const { machines, setSelectedMachineId } = useMachine();
  const { user, hasPermission, roleConfig } = useAuth();

  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [machineToEdit, setMachineToEdit] = useState(null);

  const filtered = machines.filter(m => 
    m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.machineId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.department.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <PageHeading
        title={user?.role === 'Owner' ? 'Plant Machines' : 'Machines'}
        subtitle={user?.role === 'Owner' ? 'Equipment health & risk overview' : 'Manage equipment & sensor nodes'}
        actionLabel={hasPermission('machine:write') ? 'Add Machine' : null}
        actionIcon={Plus}
        actionColor={theme.primary}
        onAction={() => { setMachineToEdit(null); setIsModalOpen(true); }}
      />

      {/* Search Input */}
      <View style={[styles.searchBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Search size={16} color={theme.textSecondary} />
        <TextInput
          value={searchTerm}
          onChangeText={setSearchTerm}
          placeholder="Search machine ID or department..."
          placeholderTextColor={theme.textMuted}
          style={[styles.searchInput, { color: theme.text }]}
        />
      </View>

      {/* Machine Cards */}
      {filtered.map(machine => (
        <MachineCard
          key={machine.machineId}
          machine={machine}
          onSelect={() => {
            setSelectedMachineId(machine.machineId);
            onSelectMachine && onSelectMachine();
          }}
          onLiveMonitor={() => {
            setSelectedMachineId(machine.machineId);
            onSelectMachine && onSelectMachine();
          }}
          onAiDiagnostics={() => {
            setSelectedMachineId(machine.machineId);
            onSelectMachine && onSelectMachine();
          }}
        />
      ))}

      <MachineModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        machineToEdit={machineToEdit}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 14
  },
  headerCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  iconWrap: {
    padding: 8,
    borderRadius: 8
  },
  title: {
    fontSize: 15,
    fontWeight: '800'
  },
  subTitle: {
    fontSize: 11
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8
  },
  addBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700'
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 10,
    borderWidth: 1
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    padding: 0
  }
});

export default MachineManagementScreen;
