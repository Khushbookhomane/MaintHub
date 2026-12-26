import React from 'react';
import { View, Text, TouchableOpacity, Modal, ScrollView, StyleSheet, Dimensions, Image } from 'react-native';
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
  Settings,
  X,
  LogOut,
  ChevronRight
} from 'lucide-react-native';

const { width } = Dimensions.get('window');

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard, section: 'Main' },
  { id: 'live-monitoring', label: 'Live Sensors', icon: Activity, section: 'Main' },
  { id: 'machine-management', label: 'Machines', icon: Server, section: 'Equipment' },
  { id: 'bluetooth', label: 'ESP32 Bluetooth', icon: Bluetooth, section: 'Equipment' },
  { id: 'ai-analysis', label: 'Health Diagnostics', icon: Cpu, section: 'Insights' },
  { id: 'alerts', label: 'Alerts', icon: AlertTriangle, section: 'Insights' },
  { id: 'maintenance', label: 'Work Orders', icon: Wrench, section: 'Operations' },
  { id: 'reports', label: 'Reports', icon: FileBarChart, section: 'Operations' },
  { id: 'settings', label: 'Settings', icon: Settings, section: 'Account' }
];

const ROLE_SHORT_LABELS = {
  Owner: 'Owner',
  Administrator: 'Admin',
  'Maintenance Manager': 'Manager',
  Technician: 'Tech',
  'Machine Operator': 'Operator'
};

const Sidebar = ({ activeScreen, onSelectScreen, isOpen, onClose }) => {
  const { theme } = useTheme();
  const { user, logout, roleConfig, demoUsers, switchRole } = useAuth();
  const { activeAlertsCount } = useAlert();
  const insets = useSafeAreaInsets();

  const sections = ['Main', 'Equipment', 'Insights', 'Operations', 'Account'];
  const allowed = roleConfig.allowedScreens || [];

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={onClose} />

        <View
          style={[
            styles.drawer,
            {
              backgroundColor: theme.card,
              paddingTop: insets.top,
              paddingBottom: insets.bottom
            }
          ]}
        >
          {/* Brand Header */}
          <View style={[styles.brandHeader, { borderBottomColor: theme.border }]}>
            <View style={styles.brandRow}>
              <Image source={require('../../assets/logo.jpeg')} style={styles.drawerLogo} resizeMode="contain" />
              <View>
                <Text style={[styles.drawerBrandName, { color: theme.text }]}>MaintHub</Text>
                <Text style={[styles.drawerBrandSub, { color: theme.textSecondary }]}>
                  {roleConfig.workspaceTitle}
                </Text>
              </View>
            </View>

            <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { backgroundColor: theme.cardElevated }]}>
              <X size={18} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Profile Link */}
          <TouchableOpacity
            onPress={() => {
              onSelectScreen('profile');
              onClose();
            }}
            activeOpacity={0.8}
            style={[styles.profileCard, { borderBottomColor: theme.border }]}
          >
            {user?.avatar ? (
              <Image source={{ uri: user.avatar }} style={[styles.profileAvatar, { borderColor: theme.border }]} />
            ) : (
              <View style={[styles.profileAvatarFallback, { backgroundColor: roleConfig.accent }]}>
                <Text style={styles.profileInitial}>
                  {(user?.name || 'U').trim().charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={styles.profileInfo}>
              <Text style={[styles.profileName, { color: theme.text }]} numberOfLines={1}>
                {user?.name || 'Operator'}
              </Text>
              <Text style={[styles.profileRole, { color: theme.textSecondary }]} numberOfLines={1}>
                {user?.role || 'Administrator'}
                {user?.department ? ` · ${user.department}` : ''}
              </Text>
            </View>
            <ChevronRight size={16} color={theme.textMuted} />
          </TouchableOpacity>

          {/* Navigation Sections */}
          <ScrollView style={styles.navScroll} contentContainerStyle={styles.navContent} showsVerticalScrollIndicator={false}>
            {sections.map((section) => {
              const sectionItems = NAV_ITEMS.filter(
                (n) => n.section === section && allowed.includes(n.id)
              );
              if (sectionItems.length === 0) return null;

              return (
                <View key={section} style={styles.sectionBlock}>
                  <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                    {section}
                  </Text>

                  {sectionItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeScreen === item.id;
                    const alertCount = item.id === 'alerts' ? activeAlertsCount : 0;
                    const itemLabel = roleConfig.navLabels?.[item.id] || item.label;

                    return (
                      <TouchableOpacity
                        key={item.id}
                        onPress={() => {
                          onSelectScreen(item.id);
                          onClose();
                        }}
                        activeOpacity={0.7}
                        style={[
                          styles.navItem,
                          isActive && { backgroundColor: theme.cardHover }
                        ]}
                      >
                        <View style={styles.navItemLeft}>
                          <Icon
                            size={18}
                            strokeWidth={isActive ? 2.2 : 1.8}
                            color={isActive ? roleConfig.accent : theme.textSecondary}
                          />
                          <Text
                            style={[
                              styles.navLabel,
                              {
                                color: isActive ? theme.text : theme.textSecondary,
                                fontWeight: isActive ? '700' : '500'
                              }
                            ]}
                          >
                            {itemLabel}
                          </Text>
                        </View>

                        {alertCount > 0 && (
                          <View style={[styles.countBadge, { backgroundColor: theme.danger }]}>
                            <Text style={styles.countText}>{alertCount}</Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              );
            })}

            {/* Role Preview Switcher */}
            <View style={[styles.switchWrap, { borderTopColor: theme.border }]}>
              <Text style={[styles.switchLabel, { color: theme.textMuted }]}>Switch demo role</Text>
              <View style={styles.switchRow}>
                {demoUsers.map((u) => {
                  const active = user?.role === u.role;
                  return (
                    <TouchableOpacity
                      key={u.id}
                      onPress={() => switchRole(u.role)}
                      style={[
                        styles.switchChip,
                        {
                          backgroundColor: active ? roleConfig.accent : theme.cardElevated,
                          borderColor: active ? roleConfig.accent : theme.border
                        }
                      ]}
                    >
                      <Text style={[styles.switchText, { color: active ? '#ffffff' : theme.textSecondary }]}>
                        {ROLE_SHORT_LABELS[u.role] || u.role}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </ScrollView>

          {/* Footer: Logout */}
          <View style={[styles.footer, { borderTopColor: theme.border }]}>
            <TouchableOpacity
              onPress={() => {
                logout();
                onClose();
              }}
              style={[styles.logoutBtn, { borderColor: theme.border }]}
              activeOpacity={0.7}
            >
              <LogOut size={15} color={theme.danger} />
              <Text style={[styles.logoutText, { color: theme.danger }]}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, flexDirection: 'row' },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.45)'
  },
  drawer: {
    width: Math.min(296, width * 0.82),
    height: '100%',
    elevation: 16,
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 12
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  drawerLogo: { width: 32, height: 32, borderRadius: 8 },
  drawerBrandName: { fontSize: 16, fontWeight: '700' },
  drawerBrandSub: { fontSize: 12, marginTop: 1 },
  closeBtn: { width: 34, height: 34, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
    borderBottomWidth: 1
  },
  profileAvatar: { width: 38, height: 38, borderRadius: 19, borderWidth: 1 },
  profileAvatarFallback: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  profileInitial: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 14, fontWeight: '600' },
  profileRole: { fontSize: 12, marginTop: 1 },
  navScroll: { flex: 1 },
  navContent: { paddingVertical: 8, paddingHorizontal: 10 },
  sectionBlock: { marginBottom: 8 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginVertical: 1
  },
  navItemLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  navLabel: { fontSize: 14 },
  countBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6
  },
  countText: { color: '#ffffff', fontSize: 11, fontWeight: '700' },
  switchWrap: { marginTop: 8, paddingTop: 12, paddingHorizontal: 8, borderTopWidth: 1, gap: 8 },
  switchLabel: { fontSize: 12, fontWeight: '600' },
  switchRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  switchChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1 },
  switchText: { fontSize: 12, fontWeight: '600' },
  footer: { borderTopWidth: 1, padding: 14 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1
  },
  logoutText: { fontSize: 14, fontWeight: '600' }
});

export default Sidebar;
