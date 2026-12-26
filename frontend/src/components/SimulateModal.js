import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useBLE } from '../context/BLEContext';
import { X, Sliders } from 'lucide-react-native';

export const SimulateModal = ({ isOpen, onClose }) => {
  const { theme } = useTheme();
  const {
    simulationMode,
    setSimulationMode,
    isSimulationEnabled,
    toggleSimulationMode
  } = useBLE();

  const [selectedFault, setSelectedFault] = useState(simulationMode);

  if (!isOpen) return null;

  const handleApply = async (mode) => {
    setSelectedFault(mode);
    setSimulationMode(mode);
    if (!isSimulationEnabled) {
      await toggleSimulationMode(true);
    }
    onClose();
  };

  const handleDisableSim = async () => {
    await toggleSimulationMode(false);
    onClose();
  };

  const faults = [
    { id: 'NORMAL', label: 'Normal ISO Envelope', desc: 'Optimal lubrication, balanced (< 1.8 m/s²)' },
    { id: 'BEARING_WEAR', label: 'Bearing Wear (Inner Race)', desc: 'High frequency acoustic shock peaks, elevated temp' },
    { id: 'MOTOR_IMBALANCE', label: 'Dynamic Motor Imbalance', desc: '1X RPM dominant radial vibration surge' },
    { id: 'MISALIGNMENT', label: 'Shaft / Coupling Misalignment', desc: '2X RPM harmonic peak across X, Y, Z' },
    { id: 'OVERHEATING', label: 'Thermal Overheating', desc: 'Stator winding temperature > 75°C' },
    { id: 'LOOSE_COUPLING', label: 'Loose Coupling & Backlash', desc: 'RPM sudden drop with abnormal shock' }
  ];

  return (
    <Modal visible={isOpen} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
            <View style={styles.headerLeft}>
              <Sliders size={18} color={theme.secondary} />
              <Text style={[styles.modalTitle, { color: theme.text }]}>Demo Simulator (No Hardware)</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.formScroll} showsVerticalScrollIndicator={false}>
            <Text style={[styles.subText, { color: theme.textSecondary }]}>
              Selecting a fault scenario enables Demo Simulation Mode for offline testing without an ESP32. Disable simulation to use real BLE hardware.
            </Text>

            {isSimulationEnabled && (
              <TouchableOpacity
                onPress={handleDisableSim}
                style={[styles.disableBtn, { backgroundColor: 'rgba(239, 68, 68, 0.14)', borderColor: `${theme.danger}40` }]}
              >
                <Text style={[styles.disableBtnText, { color: theme.danger }]}>
                  Disable Simulation (Return to Real ESP32 BLE)
                </Text>
              </TouchableOpacity>
            )}

            {faults.map((f) => {
              const isSelected = isSimulationEnabled && selectedFault === f.id;
              return (
                <TouchableOpacity
                  key={f.id}
                  onPress={() => handleApply(f.id)}
                  style={[
                    styles.faultCard,
                    {
                      backgroundColor: isSelected ? 'rgba(2, 132, 199, 0.15)' : theme.bg,
                      borderColor: isSelected ? theme.primary : theme.border
                    }
                  ]}
                >
                  <Text style={[styles.faultTitle, { color: isSelected ? theme.primaryLight : theme.text }]}>
                    {f.label}
                  </Text>
                  <Text style={[styles.faultDesc, { color: theme.textSecondary }]}>
                    {f.desc}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    padding: 16
  },
  modalCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    maxHeight: '80%'
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderBottomWidth: 1
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '800'
  },
  formScroll: {
    padding: 16
  },
  subText: {
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 12
  },
  disableBtn: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 10
  },
  disableBtnText: {
    fontSize: 12,
    fontWeight: '700'
  },
  faultCard: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginVertical: 4
  },
  faultTitle: {
    fontSize: 13,
    fontWeight: '700'
  },
  faultDesc: {
    fontSize: 11,
    marginTop: 2
  }
});

export default SimulateModal;
