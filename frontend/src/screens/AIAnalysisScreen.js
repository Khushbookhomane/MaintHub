import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useMachine } from '../context/MachineContext';
import AIAnalysisWidget from '../components/AIAnalysisWidget';
import SimulateModal from '../components/SimulateModal';
import { PageHeading } from '../components/DashboardShared';
import { AlertTriangle, ShieldCheck, BarChart2 } from 'lucide-react-native';

export const AIAnalysisScreen = () => {
  const { theme } = useTheme();
  const { selectedMachine } = useMachine();
  const [isSimOpen, setIsSimOpen] = useState(false);

  const faultClassification = [
    { title: 'Bearing Wear (Inner/Outer Race)', prob: selectedMachine.prediction?.includes('Bearing') ? '78.5%' : '4.2%', sev: selectedMachine.prediction?.includes('Bearing') ? 'Warning' : 'Normal' },
    { title: 'Dynamic Motor Imbalance', prob: selectedMachine.prediction?.includes('Imbalance') ? '84.6%' : '3.1%', sev: selectedMachine.prediction?.includes('Imbalance') ? 'Critical' : 'Normal' },
    { title: 'Shaft & Coupling Misalignment', prob: selectedMachine.prediction?.includes('Misalignment') ? '76.0%' : '5.5%', sev: selectedMachine.prediction?.includes('Misalignment') ? 'Warning' : 'Normal' },
    { title: 'Loose Coupling & Backlash', prob: selectedMachine.prediction?.includes('Loose') ? '68.0%' : '2.0%', sev: selectedMachine.prediction?.includes('Loose') ? 'Warning' : 'Normal' },
    { title: 'Thermal Overheating', prob: (selectedMachine.lastReading?.temperature > 65) ? '88.0%' : '6.4%', sev: (selectedMachine.lastReading?.temperature > 65) ? 'Critical' : 'Normal' }
  ];

  return (
    <View style={styles.container}>
      <PageHeading
        title="Health Diagnostics"
        subtitle={`${selectedMachine.machineId} · ${selectedMachine.name}`}
        actionLabel="Test Fault"
        actionIcon={BarChart2}
        actionColor={theme.secondary}
        onAction={() => setIsSimOpen(true)}
      />

      {/* Widget */}
      <AIAnalysisWidget machine={selectedMachine} onOpenSimulate={() => setIsSimOpen(true)} />

      {/* Fault Breakdown Cards */}
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Failure Mode Classifiers</Text>

      {faultClassification.map((f, i) => {
        const isCritical = f.sev === 'Critical';
        const isWarn = f.sev === 'Warning';
        const col = isCritical ? theme.danger : isWarn ? theme.warning : theme.success;

        return (
          <View key={i} style={[styles.faultRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={styles.faultLeft}>
              <View style={[styles.statusIcon, { backgroundColor: `${col}15` }]}>
                {isCritical || isWarn ? <AlertTriangle size={14} color={col} /> : <ShieldCheck size={14} color={col} />}
              </View>
              <Text style={[styles.faultName, { color: theme.text }]} numberOfLines={1}>{f.title}</Text>
            </View>

            <View style={styles.faultRight}>
              <Text style={[styles.probText, { color: col }]}>{f.prob}</Text>
              <View style={[styles.sevBadge, { backgroundColor: `${col}20` }]}>
                <Text style={[styles.sevText, { color: col }]}>{f.sev}</Text>
              </View>
            </View>
          </View>
        );
      })}

      <SimulateModal isOpen={isSimOpen} onClose={() => setIsSimOpen(false)} />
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
  simBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 13, paddingVertical: 8, borderRadius: 10 },
  simBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '700' },
  sectionTitle: { fontSize: 15, fontWeight: '800', marginTop: 4 },
  faultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 14, borderWidth: 1 },
  faultLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  statusIcon: { width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  faultName: { fontSize: 12, fontWeight: '700', flex: 1 },
  faultRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  probText: { fontSize: 13, fontWeight: '800' },
  sevBadge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6 },
  sevText: { fontSize: 9, fontWeight: '800', letterSpacing: 0.3 }
});

export default AIAnalysisScreen;
