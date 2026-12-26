import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { Thermometer, Droplets, Gauge, Activity } from 'lucide-react-native';

const { width } = Dimensions.get('window');
const CARD_W = (width - 52) / 2;

const GaugeCard = ({ title, value, unit, percent, color, icon: Icon, iconBg, subtitle, theme }) => (
  <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border, width: CARD_W }]}>
    <View style={styles.cardTop}>
      <Text style={[styles.cardTitle, { color: theme.textSecondary }]}>{title}</Text>
      <View style={[styles.iconCircle, { backgroundColor: iconBg }]}>
        <Icon size={14} color={color} />
      </View>
    </View>
    <View style={styles.valueRow}>
      <Text style={[styles.valueNum, { color: theme.text }]}>{value}</Text>
      <Text style={[styles.valueUnit, { color: theme.textMuted }]}>{unit}</Text>
    </View>
    <View style={[styles.bar, { backgroundColor: theme.cardElevated }]}>
      <View style={[styles.barFill, { width: `${Math.min(100, Math.max(0, percent))}%`, backgroundColor: color }]} />
    </View>
    <Text style={[styles.sub, { color: theme.textMuted }]}>{subtitle}</Text>
  </View>
);

const LiveGauges = ({ reading = {}, specs = {} }) => {
  const { theme } = useTheme();

  const temp = reading.temperature ?? 33.5;
  const humidity = reading.humidity ?? 48;
  const rpm = reading.rpm ?? 1480;
  const vibRms = reading.vibrationRms ?? reading.vibration_rms ?? 0.15;
  const maxRpm = specs.maxRpm || 3000;

  const tempPct = (temp / 100) * 100;
  const tempColor = temp > 70 ? theme.danger : temp > 55 ? theme.warning : theme.tempColor;
  const vibColor = vibRms > 4.5 ? theme.danger : vibRms > 2.8 ? theme.warning : theme.success;

  return (
    <View style={styles.grid}>
      <GaugeCard
        title="Temperature" value={temp.toFixed(1)} unit="°C"
        percent={tempPct} color={tempColor}
        icon={Thermometer} iconBg={theme.secondaryMuted}
        subtitle="Limit: 75°C" theme={theme}
      />
      <GaugeCard
        title="Spindle RPM" value={rpm.toString()} unit="RPM"
        percent={(rpm / maxRpm) * 100} color={theme.rpmColor}
        icon={Gauge} iconBg="rgba(99, 102, 241, 0.10)"
        subtitle={`Rated: ${maxRpm}`} theme={theme}
      />
      <GaugeCard
        title="Vibration RMS" value={vibRms.toFixed(2)} unit="mm/s"
        percent={(vibRms / 8) * 100} color={vibColor}
        icon={Activity} iconBg="rgba(236, 72, 153, 0.10)"
        subtitle="ISO Limit: 2.8" theme={theme}
      />
      <GaugeCard
        title="Humidity" value={humidity.toFixed(0)} unit="%RH"
        percent={humidity} color={theme.humidityColor}
        icon={Droplets} iconBg="rgba(6, 182, 212, 0.10)"
        subtitle="Optimal: 40–60%" theme={theme}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' },
  card: { borderRadius: 14, padding: 14, borderWidth: 1, gap: 6 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  iconCircle: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 3 },
  valueNum: { fontSize: 22, fontWeight: '800' },
  valueUnit: { fontSize: 11, fontWeight: '600' },
  bar: { height: 4, borderRadius: 2, overflow: 'hidden', marginTop: 2 },
  barFill: { height: '100%', borderRadius: 2 },
  sub: { fontSize: 10 }
});

export default LiveGauges;
