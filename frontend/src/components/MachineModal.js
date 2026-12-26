import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, ScrollView, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useMachine } from '../context/MachineContext';
import { X, Server } from 'lucide-react-native';

export const MachineModal = ({ isOpen, onClose, machineToEdit = null }) => {
  const { theme } = useTheme();
  const { addMachine, updateMachine } = useMachine();

  const [machineId, setMachineId] = useState(machineToEdit ? machineToEdit.machineId : '');
  const [name, setName] = useState(machineToEdit ? machineToEdit.name : '');
  const [manufacturer, setManufacturer] = useState(machineToEdit ? machineToEdit.manufacturer : 'DMG MORI');
  const [type, setType] = useState(machineToEdit ? machineToEdit.type : 'CNC Lathe');
  const [department, setDepartment] = useState(machineToEdit ? machineToEdit.department : 'CNC Machining Bay A');
  const [location, setLocation] = useState(machineToEdit ? machineToEdit.location : 'Sector 4 - Bay 12');
  const [sensorDeviceId, setSensorDeviceId] = useState(machineToEdit ? machineToEdit.sensorDeviceId : '');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!machineId || !name) return;
    setSubmitting(true);

    const payload = {
      machineId: machineId.toUpperCase(),
      name,
      manufacturer,
      type,
      department,
      location,
      sensorDeviceId: sensorDeviceId || `ESP32_${machineId.toUpperCase()}`
    };

    if (machineToEdit) {
      await updateMachine(machineToEdit.machineId, payload);
    } else {
      await addMachine(payload);
    }

    setSubmitting(false);
    onClose();
  };

  return (
    <Modal visible={isOpen} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
            <View style={styles.headerLeft}>
              <Server size={18} color={theme.primary} />
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {machineToEdit ? 'Edit Machine' : 'Register Machine'}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.formScroll} showsVerticalScrollIndicator={false}>
            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Machine ID *</Text>
            <TextInput
              value={machineId}
              editable={!machineToEdit}
              onChangeText={setMachineId}
              placeholder="e.g. LATHE_007"
              placeholderTextColor={theme.textMuted}
              style={[styles.textInput, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
            />

            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Machine Name *</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. High-Speed CNC Lathe"
              placeholderTextColor={theme.textMuted}
              style={[styles.textInput, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
            />

            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Department</Text>
            <TextInput
              value={department}
              onChangeText={setDepartment}
              placeholder="e.g. CNC Bay A"
              placeholderTextColor={theme.textMuted}
              style={[styles.textInput, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
            />

            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Plant Bay / Location</Text>
            <TextInput
              value={location}
              onChangeText={setLocation}
              placeholder="e.g. Sector 4 - Bay 12"
              placeholderTextColor={theme.textMuted}
              style={[styles.textInput, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
            />

            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>ESP32 Bluetooth ID</Text>
            <TextInput
              value={sensorDeviceId}
              onChangeText={setSensorDeviceId}
              placeholder="e.g. ESP32_LATHE_01"
              placeholderTextColor={theme.textMuted}
              style={[styles.textInput, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
            />

            <View style={styles.actionRow}>
              <TouchableOpacity onPress={onClose} style={[styles.cancelBtn, { borderColor: theme.border }]}>
                <Text style={[styles.cancelText, { color: theme.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleSubmit}
                disabled={submitting}
                style={[styles.submitBtn, { backgroundColor: theme.primary }]}
              >
                <Text style={styles.submitText}>{submitting ? 'Saving...' : 'Save Machine'}</Text>
              </TouchableOpacity>
            </View>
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
    maxHeight: '85%'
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
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 4
  },
  textInput: {
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 18,
    marginBottom: 10
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1
  },
  cancelText: {
    fontSize: 12,
    fontWeight: '600'
  },
  submitBtn: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 8
  },
  submitText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800'
  }
});

export default MachineModal;
