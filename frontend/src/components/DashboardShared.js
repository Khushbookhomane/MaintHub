import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { useTheme } from '../context/ThemeContext';

/**
 * Clean, typographic page heading placed directly on the screen canvas.
 * Replaces heavy boxed icon-card headers for a natural mobile feel.
 */
export const PageHeading = ({ title, subtitle, actionLabel, actionIcon: ActionIcon, onAction, actionColor }) => {
  const { theme } = useTheme();
  const btnBg = actionColor || theme.primary;

  return (
    <View style={styles.pageHeading}>
      <View style={styles.pageHeadingText}>
        <Text style={[styles.pageTitle, { color: theme.text }]} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.pageSub, { color: theme.textSecondary }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {actionLabel && onAction ? (
        <TouchableOpacity
          onPress={onAction}
          activeOpacity={0.8}
          style={[styles.pageActionBtn, { backgroundColor: btnBg }]}
        >
          {ActionIcon ? <ActionIcon size={15} color="#ffffff" /> : null}
          <Text style={styles.pageActionText}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

export const RoleBanner = ({
  roleTitle,
  roleSubtitle,
  accentColor,
  userName,
  userDepartment,
  isConnected
}) => {
  const { theme } = useTheme();
  const color = accentColor || theme.primary;

  return (
    <View style={styles.greetingWrap}>
      <View style={styles.greetingLeft}>
        <Text style={[styles.greetingName, { color: theme.text }]} numberOfLines={1}>
          {userName ? `Hi, ${userName.split(' ')[0]}` : 'MaintHub Overview'}
        </Text>
        <Text style={[styles.greetingSub, { color: theme.textSecondary }]} numberOfLines={1}>
          {roleTitle}
          {userDepartment ? ` · ${userDepartment}` : roleSubtitle ? ` · ${roleSubtitle}` : ''}
        </Text>
      </View>

      <View
        style={[
          styles.connChip,
          {
            backgroundColor: theme.card,
            borderColor: theme.border
          }
        ]}
      >
        <View style={[styles.connDot, { backgroundColor: isConnected ? theme.success : theme.textMuted }]} />
        <Text style={[styles.connText, { color: isConnected ? theme.text : theme.textSecondary }]}>
          {isConnected ? 'ESP32 Live' : 'Offline'}
        </Text>
      </View>
    </View>
  );
};

export const KpiCard = ({ icon: Icon, iconColor, value, valueColor, label, sub, subColor }) => {
  const { theme } = useTheme();
  const { width } = useWindowDimensions();
  const cardWidth = Math.max(140, Math.floor((width - 42) / 2));

  return (
    <View style={[styles.kpiCard, { backgroundColor: theme.card, borderColor: theme.border, width: cardWidth }]}>
      <View style={styles.kpiTopRow}>
        <Text style={[styles.kpiLabel, { color: theme.textSecondary }]} numberOfLines={1}>
          {label}
        </Text>
        {Icon ? <Icon size={15} color={iconColor || theme.textMuted} /> : null}
      </View>
      <Text style={[styles.kpiValue, { color: valueColor || theme.text }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {sub ? (
        <Text style={[styles.kpiSub, { color: subColor || theme.textMuted }]} numberOfLines={1}>
          {sub}
        </Text>
      ) : null}
    </View>
  );
};

export const FleetDistributionCard = ({ machines }) => {
  const { theme } = useTheme();
  const operational = machines.filter((m) => m.status === 'Operational').length;
  const warning = machines.filter((m) => m.status === 'Warning').length;
  const critical = machines.filter((m) => m.status === 'Critical').length;
  const total = machines.length;

  return (
    <View style={[styles.distCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <View style={styles.distHeader}>
        <Text style={[styles.distTitle, { color: theme.text }]}>Machine Status</Text>
        <Text style={[styles.distCount, { color: theme.textMuted }]}>{total} total</Text>
      </View>

      <View style={[styles.distBar, { backgroundColor: theme.cardHover }]}>
        {operational > 0 && (
          <View
            style={[
              styles.distSegment,
              { flex: operational, backgroundColor: theme.success }
            ]}
          />
        )}
        {warning > 0 && <View style={[styles.distSegment, { flex: warning, backgroundColor: theme.warning }]} />}
        {critical > 0 && (
          <View
            style={[
              styles.distSegment,
              { flex: critical, backgroundColor: theme.danger }
            ]}
          />
        )}
      </View>

      <View style={styles.distLegend}>
        <View style={styles.distLegendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.success }]} />
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>Healthy ({operational})</Text>
        </View>
        <View style={styles.distLegendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.warning }]} />
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>Attention ({warning})</Text>
        </View>
        <View style={styles.distLegendItem}>
          <View style={[styles.legendDot, { backgroundColor: theme.danger }]} />
          <Text style={[styles.legendText, { color: theme.textSecondary }]}>Critical ({critical})</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  pageHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 2,
    marginBottom: 2
  },
  pageHeadingText: {
    flex: 1,
    gap: 2
  },
  pageTitle: {
    fontSize: 21,
    fontWeight: '700',
    letterSpacing: -0.3
  },
  pageSub: {
    fontSize: 13,
    lineHeight: 18
  },
  pageActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    minHeight: 38,
    borderRadius: 10
  },
  pageActionText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600'
  },
  greetingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 2,
    paddingVertical: 2
  },
  greetingLeft: {
    flex: 1,
    gap: 2
  },
  greetingName: {
    fontSize: 21,
    fontWeight: '700',
    letterSpacing: -0.3
  },
  greetingSub: {
    fontSize: 13
  },
  connChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1
  },
  connDot: {
    width: 7,
    height: 7,
    borderRadius: 4
  },
  connText: {
    fontSize: 12,
    fontWeight: '600'
  },
  kpiCard: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6
  },
  kpiTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1
  },
  kpiValue: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.5
  },
  kpiSub: {
    fontSize: 12
  },
  distCard: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10
  },
  distHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  distTitle: {
    fontSize: 14,
    fontWeight: '600'
  },
  distCount: {
    fontSize: 12
  },
  distBar: {
    flexDirection: 'row',
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    gap: 2
  },
  distSegment: {
    height: 8
  },
  distLegend: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8
  },
  distLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4
  },
  legendText: {
    fontSize: 12
  }
});
