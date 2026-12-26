import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useAlert } from '../context/AlertContext';
import {
  LayoutDashboard,
  Activity,
  Server,
  Bluetooth,
  Cpu,
  AlertTriangle,
  Wrench,
  FileBarChart,
  Settings
} from 'lucide-react-native';

const TAB_ICONS = {
  dashboard: LayoutDashboard,
  'live-monitoring': Activity,
  'machine-management': Server,
  bluetooth: Bluetooth,
  'ai-analysis': Cpu,
  alerts: AlertTriangle,
  maintenance: Wrench,
  reports: FileBarChart,
  settings: Settings
};

const RoleBottomBar = ({ activeScreen, onSelectScreen }) => {
  const { theme } = useTheme();
  const { roleConfig } = useAuth();
  const { activeAlertsCount } = useAlert();
  const insets = useSafeAreaInsets();

  const tabs = roleConfig.bottomTabs || ['dashboard', 'live-monitoring', 'bluetooth', 'alerts'];

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: theme.card,
          borderTopColor: theme.border,
          paddingBottom: Math.max(8, insets.bottom)
        }
      ]}
    >
      {tabs.map((screenId) => {
        const Icon = TAB_ICONS[screenId] || LayoutDashboard;
        const isActive = activeScreen === screenId;
        const label = roleConfig.navLabels?.[screenId] || screenId;
        const showAlertBadge = screenId === 'alerts' && activeAlertsCount > 0;
        const activeColor = roleConfig.accent || theme.primary;

        return (
          <TouchableOpacity
            key={screenId}
            onPress={() => onSelectScreen(screenId)}
            activeOpacity={0.75}
            style={styles.tabBtn}
          >
            <View style={[styles.activeIndicator, isActive && { backgroundColor: activeColor }]} />
            <View style={styles.iconWrap}>
              <Icon
                size={20}
                strokeWidth={isActive ? 2.2 : 1.8}
                color={isActive ? activeColor : theme.textMuted}
              />
              {showAlertBadge && (
                <View style={[styles.badge, { backgroundColor: theme.danger }]}>
                  <Text style={styles.badgeText}>
                    {activeAlertsCount > 9 ? '9+' : activeAlertsCount}
                  </Text>
                </View>
              )}
            </View>
            <Text
              numberOfLines={1}
              style={[
                styles.label,
                {
                  color: isActive ? activeColor : theme.textMuted,
                  fontWeight: isActive ? '700' : '500'
                }
              ]}
            >
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    paddingTop: 2,
    paddingHorizontal: 4
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 2,
    gap: 3
  },
  activeIndicator: {
    width: 20,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: 'transparent',
    marginBottom: 2
  },
  iconWrap: {
    position: 'relative'
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '700'
  },
  label: {
    fontSize: 11
  }
});

export default RoleBottomBar;
