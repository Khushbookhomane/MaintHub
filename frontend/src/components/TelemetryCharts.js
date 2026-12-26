import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import Svg, { Path, Line, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';
import { Activity, Flame, Gauge, TrendingUp } from 'lucide-react-native';

const chartHeight = 160;
const padding = 20;

export const TelemetryCharts = ({ data = [] }) => {
  const { theme } = useTheme();
  const { width } = useWindowDimensions();
  const chartWidth = Math.max(260, width - 58);
  const [activeTab, setActiveTab] = useState('vibration');

  const points = data.length > 0 ? data : [
    { time: '18:32:00', temp: 33.2, rpm: 1478, vibX: 0.12, vibY: 0.03, vibZ: 0.08, vibRms: 0.15, health: 95 },
    { time: '18:32:05', temp: 33.4, rpm: 1482, vibX: 0.14, vibY: 0.02, vibZ: 0.09, vibRms: 0.17, health: 94 },
    { time: '18:32:10', temp: 33.5, rpm: 1480, vibX: 0.13, vibY: 0.04, vibZ: 0.07, vibRms: 0.16, health: 94 },
    { time: '18:32:15', temp: 33.6, rpm: 1485, vibX: 0.15, vibY: 0.03, vibZ: 0.08, vibRms: 0.18, health: 93 },
    { time: '18:32:20', temp: 33.5, rpm: 1480, vibX: 0.12, vibY: 0.03, vibZ: 0.08, vibRms: 0.15, health: 94 }
  ];

  const generatePath = (getValue, minVal, maxVal) => {
    const validPoints = points.filter(p => typeof getValue(p) === 'number' && Number.isFinite(getValue(p)));
    if (validPoints.length < 2) return '';
    const span = maxVal - minVal || 1;
    return validPoints.map((p, idx) => {
      const x = padding + (idx / (validPoints.length - 1)) * (chartWidth - padding * 2);
      const val = getValue(p);
      const normalized = Math.max(0, Math.min(1, (val - minVal) / span));
      const y = chartHeight - padding - normalized * (chartHeight - padding * 2);
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(' ');
  };

  const tabs = [
    { id: 'vibration', label: 'Vibration', icon: Activity, color: theme.vibColor },
    { id: 'temperature', label: 'Temp', icon: Flame, color: theme.tempColor },
    { id: 'rpm', label: 'RPM', icon: Gauge, color: theme.rpmColor },
    { id: 'health', label: 'Health', icon: TrendingUp, color: theme.healthColor }
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.card, borderColor: theme.border }]}>
      {/* Tab Switcher */}
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: theme.text }]}>Live 1s Waveforms</Text>

        <View style={styles.tabGroup}>
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                style={[
                  styles.tabBtn,
                  {
                    backgroundColor: isSelected ? theme.card : 'transparent',
                    borderColor: isSelected ? theme.border : 'transparent'
                  }
                ]}
              >
                <Icon size={12} color={isSelected ? tab.color : theme.textSecondary} />
                <Text style={[styles.tabLabel, { color: isSelected ? tab.color : theme.textSecondary, fontWeight: isSelected ? '700' : '500' }]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* SVG Chart */}
      <View style={styles.chartWrapper}>
        <Svg width={chartWidth} height={chartHeight}>
          <Line x1={padding} y1={padding} x2={chartWidth - padding} y2={padding} stroke={theme.border} strokeDasharray="3,3" />
          <Line x1={padding} y1={chartHeight / 2} x2={chartWidth - padding} y2={chartHeight / 2} stroke={theme.border} strokeDasharray="3,3" />
          <Line x1={padding} y1={chartHeight - padding} x2={chartWidth - padding} y2={chartHeight - padding} stroke={theme.border} />

          {activeTab === 'vibration' && (
            <>
              <Path d={generatePath(p => p.vibX, -15, 15)} fill="none" stroke="#38bdf8" strokeWidth="2.5" />
              <Path d={generatePath(p => p.vibY, -15, 15)} fill="none" stroke="#a855f7" strokeWidth="2.5" />
              <Path d={generatePath(p => p.vibZ, -15, 15)} fill="none" stroke="#f43f5e" strokeWidth="2.5" />
            </>
          )}

          {activeTab === 'temperature' && (
            <Path d={generatePath(p => p.temp, 20, 90)} fill="none" stroke={theme.tempColor} strokeWidth="3" />
          )}

          {activeTab === 'rpm' && (
            <Path d={generatePath(p => p.rpm, 0, 3500)} fill="none" stroke={theme.rpmColor} strokeWidth="3" />
          )}

          {activeTab === 'health' && (
            <Path d={generatePath(p => p.health, 0, 100)} fill="none" stroke={theme.success} strokeWidth="3" />
          )}
        </Svg>
      </View>

      {/* Legend Footer */}
      <View style={styles.legendRow}>
        {activeTab === 'vibration' ? (
          <View style={styles.legendGroup}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#38bdf8' }]} />
              <Text style={[styles.legendText, { color: theme.textSecondary }]}>X (m/s²)</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#a855f7' }]} />
              <Text style={[styles.legendText, { color: theme.textSecondary }]}>Y (m/s²)</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#f43f5e' }]} />
              <Text style={[styles.legendText, { color: theme.textSecondary }]}>Z (m/s²)</Text>
            </View>
          </View>
        ) : (
          <Text style={[styles.legendText, { color: theme.textMuted }]}>25 live samples</Text>
        )}

        <Text style={[styles.legendText, { color: theme.primaryLight, fontWeight: '700' }]}>
          ESP32 1000ms
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginVertical: 4
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8
  },
  title: {
    fontSize: 14,
    fontWeight: '800'
  },
  tabGroup: {
    flexDirection: 'row',
    gap: 4
  },
  tabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1
  },
  tabLabel: {
    fontSize: 10
  },
  chartWrapper: {
    alignItems: 'center',
    marginVertical: 4
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4
  },
  legendGroup: {
    flexDirection: 'row',
    gap: 8
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3
  },
  legendText: {
    fontSize: 10
  }
});

export default TelemetryCharts;
