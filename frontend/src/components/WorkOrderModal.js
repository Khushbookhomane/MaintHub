import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, ScrollView, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { X, Wrench } from 'lucide-react-native';
import apiClient from '../api/client';

export const WorkOrderModal = ({ isOpen, onClose, machineId = 'LATHE_001', onSuccess }) => {
  const { theme } = useTheme();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('High');
  const [assignedTo, setAssignedTo] = useState('Priya Nair');
  const [cost, setCost] = useState('1500');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async () => {
    if (!title) return;
    setSubmitting(true);

    try {
      const res = await apiClient.post('/maintenance', {
        machineId,
        title,
        description,
        priority,
        assignedTo,
        dueDate: new Date(Date.now() + 86400000 * 2).toISOString(),
        cost: parseFloat(cost || 0)
      });

      if (res.data.success) {
        setSubmitting(false);
        onSuccess && onSuccess(res.data.workOrder);
        onClose();
      }
    } catch (err) {
      setSubmitting(false);
      onClose();
    }
  };

  return (
    <Modal visible={isOpen} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {/* Header */}
          <View style={[styles.modalHeader, { borderBottomColor: theme.border }]}>
            <View style={styles.headerLeft}>
              <Wrench size={18} color={theme.secondary} />
              <Text style={[styles.modalTitle, { color: theme.text }]}>New Work Order</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Form */}
          <ScrollView style={styles.formScroll} showsVerticalScrollIndicator={false}>
            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Target Machine: {machineId}</Text>

            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Task Title *</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="e.g., Bearing Lubrication & Acoustic Check"
              placeholderTextColor={theme.textMuted}
              style={[styles.textInput, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
            />

            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Instructions & Notes</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="ISO VG 220 synthetic grease..."
              placeholderTextColor={theme.textMuted}
              multiline
              numberOfLines={3}
              style={[styles.textInput, styles.textArea, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
            />

            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Priority</Text>
            <View style={styles.pillRow}>
              {['Routine', 'Medium', 'High', 'Emergency'].map(p => (
                <TouchableOpacity
                  key={p}
                  onPress={() => setPriority(p)}
                  style={[
                    styles.pill,
                    {
                      backgroundColor: priority === p ? theme.secondary : theme.bg,
                      borderColor: priority === p ? theme.secondary : theme.border
                    }
                  ]}
                >
                  <Text style={[styles.pillText, { color: priority === p ? '#ffffff' : theme.textSecondary }]}>{p}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Estimated Cost (₹)</Text>
            <TextInput
              value={cost}
              onChangeText={setCost}
              keyboardType="numeric"
              style={[styles.textInput, { backgroundColor: theme.bg, borderColor: theme.border, color: theme.text }]}
            />

            {/* Actions */}
            <View style={styles.actionRow}>
              <TouchableOpacity onPress={onClose} style={[styles.cancelBtn, { borderColor: theme.border }]}>
                <Text style={[styles.cancelText, { color: theme.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleSubmit}
                disabled={submitting}
                style={[styles.submitBtn, { backgroundColor: theme.secondary }]}
              >
                <Text style={styles.submitText}>{submitting ? 'Creating...' : 'Create Order'}</Text>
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
  textArea: {
    height: 70,
    textAlignVertical: 'top'
  },
  pillRow: {
    flexDirection: 'row',
    gap: 6
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1
  },
  pillText: {
    fontSize: 11,
    fontWeight: '700'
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

export default WorkOrderModal;
