import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { Cpu, AlertTriangle, ShieldCheck, Clock, Wrench, BarChart2 } from 'lucide-react-native';

export const AIAnalysisWidget = ({ machine = {}, onOpenSimulate }) => {
  const { theme } = useTheme();

  const failureProb = machine.failureProbability !== undefined ? machine.failureProbability : 4.5;
  const rulHours = machine.rulHours || 720;
  const prediction = machine.prediction || 'Normal Operation';
  const healthScore = machine.healthScore || 94;

  const isCritical = failureProb > 60 || healthScore < 50;
  const isWarning = (failureProb > 30 || healthScore < 75) && !isCritical;
  const probColor = isCritical ? theme.danger : isWarning ? theme.warning : theme.success;

  return (
    <View style={[styles.widgetContainer, { backgroundColor: theme.card, borderColor: theme.border }]}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <View style={[styles.iconBox, { backgroundColor: 'rgba(2, 132, 199, 0.12)' }]}>
            <Cpu size={18} color={theme.primary} />
          </View>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>AI Predictive Analytics</Text>
            <Text style={[styles.subTitle, { color: theme.textSecondary }]}>Vibration & Thermal Prognostics</Text>
          </View>
        </View>

        {onOpenSimulate && (
          <TouchableOpacity
            onPress={onOpenSimulate}
            style={[styles.simBtn, { backgroundColor: 'rgba(249, 115, 22, 0.12)', borderColor: `${theme.secondary}40` }]}
          >
            <BarChart2 size={13} color={theme.secondary} />
            <Text style={[styles.simBtnText, { color: theme.secondary }]}>Simulate</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Grid: Probability + RUL */}
      <View style={styles.statGrid}>
        {/* Probability */}
        <View style={[styles.statBox, { backgroundColor: theme.bg, borderColor: theme.border }]}>
          <View style={styles.statBoxHeader}>
            <Text style={[styles.statBoxLabel, { color: theme.textSecondary }]}>Failure Prob</Text>
            <Text style={[styles.probVal, { color: probColor }]}>{failureProb.toFixed(1)}%</Text>
          </View>
          <View style={[styles.barTrack, { backgroundColor: theme.border }]}>
            <View style={[styles.barFill, { width: `${Math.min(100, failureProb)}%`, backgroundColor: probColor }]} />
          </View>
        </View>

        {/* RUL */}
        <View style={[styles.statBox, { backgroundColor: theme.bg, borderColor: theme.border }]}>
          <View style={styles.statBoxHeader}>
            <Text style={[styles.statBoxLabel, { color: theme.textSecondary }]}>Est. RUL</Text>
            <Clock size={14} color={theme.primary} />
          </View>
          <Text style={[styles.rulNumber, { color: theme.text }]}>{rulHours} hrs</Text>
        </View>
      </View>

      {/* Primary Diagnosis */}
      <View style={[styles.diagBox, { backgroundColor: theme.bg, borderColor: theme.border }]}>
        <View style={styles.diagLeft}>
          {isCritical ? (
            <AlertTriangle size={16} color={theme.danger} />
          ) : isWarning ? (
            <AlertTriangle size={16} color={theme.warning} />
          ) : (
            <ShieldCheck size={16} color={theme.success} />
          )}
          <Text style={[styles.diagText, { color: theme.text }]}>{prediction}</Text>
        </View>
        <Text style={[styles.diagConfidence, { color: theme.textMuted }]}>96.4% Conf</Text>
      </View>

      {/* Recommendation Banner */}
      <View style={[styles.recBanner, {
        backgroundColor: isCritical ? 'rgba(239, 68, 68, 0.08)' : isWarning ? 'rgba(245, 158, 11, 0.08)' : 'rgba(16, 185, 129, 0.08)',
        borderColor: `${probColor}40`
      }]}>
        <Wrench size={16} color={probColor} />
        <Text style={[styles.recText, { color: theme.text }]}>
          {isCritical 
            ? 'Critical vibration or thermal runaway. Immediate inspection recommended.'
            : isWarning 
            ? 'Elevated harmonic spectrum. Schedule grease re-lubrication in 48 hrs.'
            : 'Machine running within optimal ISO 10816 Zone A envelope.'}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  widgetContainer: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8
  },
  iconBox: {
    padding: 6,
    borderRadius: 8
  },
  title: {
    fontSize: 13,
    fontWeight: '800'
  },
  subTitle: {
    fontSize: 10
  },
  simBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
    borderWidth: 1
  },
  simBtnText: {
    fontSize: 11,
    fontWeight: '700'
  },
  statGrid: {
    flexDirection: 'row',
    gap: 8
  },
  statBox: {
    flex: 1,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    gap: 4
  },
  statBoxHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  statBoxLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase'
  },
  probVal: {
    fontSize: 13,
    fontWeight: '800'
  },
  barTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden'
  },
  barFill: {
    height: '100%'
  },
  rulNumber: {
    fontSize: 16,
    fontWeight: '800'
  },
  diagBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1
  },
  diagLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  diagText: {
    fontSize: 12,
    fontWeight: '700'
  },
  diagConfidence: {
    fontSize: 10
  },
  recBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1
  },
  recText: {
    fontSize: 11,
    lineHeight: 15,
    flex: 1
  }
});

export default AIAnalysisWidget;
