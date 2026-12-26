import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useBLE } from '../context/BLEContext';
import { Terminal, Play, Pause, Trash2, Wifi, Cpu, Radio } from 'lucide-react-native';

export const BLETerminal = () => {
  const { theme } = useTheme();
  const {
    activeDevice,
    isConnected,
    commStatus,
    packetCount,
    rawLogs,
    isPaused,
    setIsPaused,
    clearLogs
  } = useBLE();

  return (
    <View style={[styles.terminalBox, { borderColor: theme.border }]}>
      {/* Top Header */}
      <View style={[styles.terminalHeader, { borderBottomColor: theme.border }]}>
        <View style={styles.headerLeft}>
          <Terminal size={16} color={theme.primaryLight} />
          <Text style={styles.headerTitle}>ESP32 BLE GATT Stream</Text>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() => setIsPaused(!isPaused)}
            style={[
              styles.ctrlBtn,
              { backgroundColor: isPaused ? 'rgba(249,115,22,0.2)' : 'rgba(255,255,255,0.08)' }
            ]}
          >
            {isPaused ? (
              <Play size={12} color={theme.secondary} />
            ) : (
              <Pause size={12} color="#ffffff" />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={clearLogs}
            style={[styles.ctrlBtn, { backgroundColor: 'rgba(255,255,255,0.08)' }]}
          >
            <Trash2 size={12} color={theme.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Meta Strip */}
      <View style={[styles.metaStrip, { backgroundColor: '#070b14' }]}>
        <View style={styles.metaItem}>
          <Wifi size={11} color={isConnected ? theme.primary : theme.textMuted} />
          <Text style={[styles.metaText, { color: theme.textSecondary }]}>
            {activeDevice?.rssi != null ? `${activeDevice.rssi} dBm` : '-- dBm'}
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Cpu size={11} color={isConnected ? theme.success : theme.textMuted} />
          <Text style={[styles.metaText, { color: isConnected ? theme.success : theme.textMuted }]}>
            {commStatus}
          </Text>
        </View>
        <View style={styles.metaItem}>
          <Radio size={11} color={theme.secondary} />
          <Text style={[styles.metaText, { color: theme.secondary }]}>
            Packets: {packetCount}
          </Text>
        </View>
      </View>

      {/* Logs Scroll Area */}
      <ScrollView style={styles.logScroll} nestedScrollEnabled showsVerticalScrollIndicator={false}>
        {rawLogs.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>
            Waiting for incoming BLE packets from ESP32 node...
          </Text>
        ) : (
          rawLogs.map((log) => {
            const color =
              log.type === 'BLE_RX'
                ? '#38bdf8'
                : log.type === 'INFO'
                ? '#10b981'
                : log.type === 'WARN'
                ? '#f59e0b'
                : '#f43f5e';

            return (
              <View key={log.id} style={styles.logRow}>
                <Text style={styles.timeText}>[{log.timestamp}]</Text>
                <Text style={[styles.typeText, { color }]}>[{log.type}]</Text>
                <Text style={styles.msgText} numberOfLines={2}>
                  {log.message}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  terminalBox: {
    backgroundColor: '#090d16',
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    marginVertical: 6
  },
  terminalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: 1
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  headerTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff'
  },
  headerRight: {
    flexDirection: 'row',
    gap: 6
  },
  ctrlBtn: {
    padding: 5,
    borderRadius: 6
  },
  metaStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 6,
    marginVertical: 6
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  metaText: {
    fontSize: 10,
    fontWeight: '700'
  },
  logScroll: {
    maxHeight: 160
  },
  emptyText: {
    fontSize: 11,
    textAlign: 'center',
    padding: 16
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginVertical: 1
  },
  timeText: {
    color: '#475569',
    fontSize: 9
  },
  typeText: {
    fontSize: 9,
    fontWeight: '800'
  },
  msgText: {
    color: '#cbd5e1',
    fontSize: 10,
    flex: 1
  }
});

export default BLETerminal;
