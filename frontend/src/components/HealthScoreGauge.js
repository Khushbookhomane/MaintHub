import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';

const HealthScoreGauge = ({ score = 94, size = 160, label = 'Health Score' }) => {
  const { theme } = useTheme();

  const safeScore = Math.min(100, Math.max(0, score || 0));
  const radius = (size / 2) - 14;
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * 0.75;
  const progress = (safeScore / 100) * arcLength;

  let color = theme.success;
  let status = 'Excellent';
  let zone = 'Zone A';

  if (safeScore < 50) { color = theme.danger; status = 'Critical'; zone = 'Zone D'; }
  else if (safeScore < 70) { color = theme.warning; status = 'Warning'; zone = 'Zone C'; }
  else if (safeScore < 85) { color = theme.primaryLight; status = 'Good'; zone = 'Zone B'; }

  return (
    <View style={styles.wrapper}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} style={{ transform: [{ rotate: '135deg' }] }}>
          <Circle
            cx={size / 2} cy={size / 2} r={radius}
            stroke={theme.border} strokeWidth={10} fill="none"
            strokeDasharray={circumference} strokeDashoffset={circumference - arcLength}
            strokeLinecap="round"
          />
          <Circle
            cx={size / 2} cy={size / 2} r={radius}
            stroke={color} strokeWidth={10} fill="none"
            strokeDasharray={circumference} strokeDashoffset={circumference - progress}
            strokeLinecap="round"
          />
        </Svg>
        <View style={[styles.center, { width: size, height: size }]}>
          <Text style={[styles.score, { color: theme.text, fontSize: size * 0.2 }]}>{safeScore}</Text>
          <Text style={[styles.status, { color }]}>{status}</Text>
          <Text style={[styles.zone, { color: theme.textMuted }]}>ISO {zone}</Text>
        </View>
      </View>
      {label ? <Text style={[styles.label, { color: theme.textSecondary }]}>{label}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', marginVertical: 4 },
  center: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  score: { fontWeight: '800' },
  status: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  zone: { fontSize: 10, marginTop: 2 },
  label: { fontSize: 11, fontWeight: '600', marginTop: 6 }
});

export default HealthScoreGauge;
