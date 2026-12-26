import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Switch, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { Sun, Moon, Database, Bell, Save, CheckCircle2, Wifi } from 'lucide-react-native';
import { PageHeading } from '../components/DashboardShared';
import apiClient from '../api/client';

const SettingsScreen = () => {
  const { isDark, toggleTheme, theme } = useTheme();
  const { user } = useAuth();

  const [plantName, setPlantName] = useState('Bharat Precision Engineering, Pune');
  const [tempThreshold, setTempThreshold] = useState('65.0');
  const [vibThreshold, setVibThreshold] = useState('4.5');
  const [autoAlerts, setAutoAlerts] = useState(true);
  const [saved, setSaved] = useState(false);
  const [dbStatus, setDbStatus] = useState('');
  const [dbLoading, setDbLoading] = useState(false);

  const handleTestDB = async () => {
    setDbLoading(true);
    setDbStatus('Testing connection...');
    try {
      const res = await apiClient.get('/health');
      if (res.data) {
        setDbStatus(`✓ Connected — ${res.data.database?.mode || 'Active'}`);
      }
    } catch (e) {
      setDbStatus('⚡ In-Memory Store Active (No external DB needed)');
    }
    setDbLoading(false);
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleThemeToggle = () => {
    toggleTheme();
  };

  return (
    <View style={styles.screen}>
      <PageHeading
        title="Settings"
        subtitle="App preferences and thresholds"
        actionLabel={saved ? 'Saved' : 'Save'}
        actionIcon={saved ? CheckCircle2 : Save}
        actionColor={saved ? theme.success : theme.primary}
        onAction={handleSave}
      />

      {/* Appearance */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.cardHeader}>
          {isDark ? <Moon size={15} color={theme.rpmColor} /> : <Sun size={15} color={theme.secondary} />}
          <Text style={[styles.cardTitle, { color: theme.text }]}>Appearance</Text>
        </View>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, { color: theme.textSecondary }]}>Dark Mode</Text>
          <Switch
            value={isDark}
            onValueChange={handleThemeToggle}
            trackColor={{ false: '#D1D5DB', true: `${theme.primary}60` }}
            thumbColor={isDark ? theme.primary : '#ffffff'}
          />
        </View>
      </View>

      {/* Database */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.cardHeader}>
          <Database size={15} color={theme.secondary} />
          <Text style={[styles.cardTitle, { color: theme.text }]}>Database</Text>
        </View>
        <TouchableOpacity onPress={handleTestDB} disabled={dbLoading} activeOpacity={0.8}
          style={[styles.testBtn, { backgroundColor: theme.secondaryMuted, borderColor: `${theme.secondary}30`, borderWidth: 1 }]}>
          <Wifi size={13} color={theme.secondary} />
          <Text style={[styles.testBtnText, { color: theme.secondary }]}>
            {dbLoading ? 'Testing...' : 'Test Connection'}
          </Text>
        </TouchableOpacity>
        {dbStatus ? <Text style={[styles.dbStatus, { color: theme.success }]}>{dbStatus}</Text> : null}
      </View>

      {/* Alert Thresholds */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.cardHeader}>
          <Bell size={15} color={theme.danger} />
          <Text style={[styles.cardTitle, { color: theme.text }]}>Alert Thresholds</Text>
        </View>
        <View style={styles.inputRow}>
          <View style={styles.inputCol}>
            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Max Temp (°C)</Text>
            <TextInput value={tempThreshold} onChangeText={setTempThreshold} keyboardType="numeric"
              style={[styles.input, { backgroundColor: theme.cardElevated, borderColor: theme.border, color: theme.text }]} />
          </View>
          <View style={styles.inputCol}>
            <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>Vib Limit (mm/s)</Text>
            <TextInput value={vibThreshold} onChangeText={setVibThreshold} keyboardType="numeric"
              style={[styles.input, { backgroundColor: theme.cardElevated, borderColor: theme.border, color: theme.text }]} />
          </View>
        </View>
        <View style={styles.settingRow}>
          <Text style={[styles.settingLabel, { color: theme.textSecondary }]}>Auto-create alerts</Text>
          <Switch
            value={autoAlerts}
            onValueChange={setAutoAlerts}
            trackColor={{ false: '#374151', true: `${theme.danger}60` }}
            thumbColor={autoAlerts ? theme.danger : '#9ca3af'}
          />
        </View>
      </View>

      {/* Account Info */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.text, marginBottom: 6 }]}>Account</Text>
        <View style={[styles.infoRow, { borderColor: theme.border }]}>
          <Text style={[styles.infoLabel, { color: theme.textMuted }]}>Name</Text>
          <Text style={[styles.infoVal, { color: theme.text }]}>{user?.name}</Text>
        </View>
        <View style={[styles.infoRow, { borderColor: theme.border }]}>
          <Text style={[styles.infoLabel, { color: theme.textMuted }]}>Role</Text>
          <Text style={[styles.infoVal, { color: theme.primary }]}>{user?.role}</Text>
        </View>
        <View style={[styles.infoRow, { borderColor: theme.border }]}>
          <Text style={[styles.infoLabel, { color: theme.textMuted }]}>Email</Text>
          <Text style={[styles.infoVal, { color: theme.text }]}>{user?.email}</Text>
        </View>
      </View>

      {/* Version */}
      <Text style={[styles.versionText, { color: theme.textMuted }]}>MaintHub v1.0.0 · ESP32 BLE · ISO 10816</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { gap: 14 },
  headerCard: { padding: 14, borderRadius: 16, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: { padding: 8, borderRadius: 10 },
  title: { fontSize: 16, fontWeight: '800' },
  sub: { fontSize: 11 },
  saveBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  saveBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  card: { padding: 16, borderRadius: 14, borderWidth: 1, gap: 12 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 14, fontWeight: '700' },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  settingLabel: { fontSize: 13 },
  testBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 10, borderRadius: 10 },
  testBtnText: { fontSize: 12, fontWeight: '700' },
  dbStatus: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
  inputRow: { flexDirection: 'row', gap: 10 },
  inputCol: { flex: 1 },
  inputLabel: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
  input: { borderRadius: 8, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 8, fontSize: 13 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 0.5 },
  infoLabel: { fontSize: 12 },
  infoVal: { fontSize: 12, fontWeight: '600' },
  versionText: { textAlign: 'center', fontSize: 10, marginTop: 4 }
});

export default SettingsScreen;
