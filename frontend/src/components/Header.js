import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useBLE } from '../context/BLEContext';
import { useAlert } from '../context/AlertContext';
import { Menu, Sun, Moon, Bell } from 'lucide-react-native';

const Header = ({ onToggleSidebar, onOpenProfile, onOpenBluetooth, onOpenAlerts, activeScreen = 'dashboard' }) => {
  const { isDark, toggleTheme, theme } = useTheme();
  const { user, roleConfig } = useAuth();
  const { isConnected } = useBLE();
  const { activeAlertsCount } = useAlert();

  const screenLabel = roleConfig.navLabels?.[activeScreen] || 'Overview';

  return (
    <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
      <View style={styles.leftGroup}>
        <TouchableOpacity
          onPress={onToggleSidebar}
          style={[styles.menuBtn, { backgroundColor: theme.cardElevated }]}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Menu size={19} color={theme.text} />
        </TouchableOpacity>

        <View style={styles.titleWrap}>
          <Text style={[styles.screenTitle, { color: theme.text }]} numberOfLines={1}>
            {screenLabel}
          </Text>
          <Text style={[styles.subTitle, { color: theme.textMuted }]} numberOfLines={1}>
            MaintHub · {roleConfig.shortLabel}
          </Text>
        </View>
      </View>

      <View style={styles.rightGroup}>
        <TouchableOpacity
          onPress={onOpenBluetooth}
          activeOpacity={0.75}
          style={[
            styles.statusPill,
            {
              backgroundColor: theme.cardElevated,
              borderColor: theme.border
            }
          ]}
        >
          <View style={[styles.statusDot, { backgroundColor: isConnected ? theme.success : theme.textMuted }]} />
          <Text style={[styles.statusText, { color: isConnected ? theme.text : theme.textSecondary }]}>
            {isConnected ? 'Live' : 'BLE'}
          </Text>
        </TouchableOpacity>

        {activeAlertsCount > 0 && (
          <TouchableOpacity
            onPress={onOpenAlerts}
            activeOpacity={0.75}
            style={[styles.alertBtn, { backgroundColor: theme.dangerBg }]}
          >
            <Bell size={14} color={theme.danger} />
            <Text style={[styles.alertCount, { color: theme.danger }]}>{activeAlertsCount}</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={toggleTheme}
          style={[styles.iconBtn, { backgroundColor: theme.cardElevated }]}
          activeOpacity={0.7}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          {isDark ? <Sun size={16} color={theme.secondary} /> : <Moon size={16} color={theme.textSecondary} />}
        </TouchableOpacity>

        <TouchableOpacity onPress={onOpenProfile} activeOpacity={0.8}>
          {user?.avatar ? (
            <Image source={{ uri: user.avatar }} style={[styles.avatar, { borderColor: theme.border }]} />
          ) : (
            <View style={[styles.avatarFallback, { backgroundColor: roleConfig.accent }]}>
              <Text style={styles.avatarInitial}>
                {(user?.name || 'U').trim().charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 8
  },
  leftGroup: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 },
  menuBtn: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  titleWrap: { flex: 1, minWidth: 0 },
  screenTitle: { fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
  subTitle: { fontSize: 11, fontWeight: '500', marginTop: 1 },
  rightGroup: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 11, fontWeight: '600' },
  alertBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 999
  },
  alertCount: { fontSize: 11, fontWeight: '700' },
  iconBtn: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 32, height: 32, borderRadius: 16, borderWidth: 1 },
  avatarFallback: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { color: '#ffffff', fontSize: 13, fontWeight: '700' }
});

export default Header;
