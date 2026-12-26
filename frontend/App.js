import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { BLEProvider } from './src/context/BLEContext';
import { MachineProvider } from './src/context/MachineContext';
import { AlertProvider, useAlert } from './src/context/AlertContext';

import AppSplashScreen from './src/components/AppSplashScreen';
import Header from './src/components/Header';
import Sidebar from './src/components/Sidebar';
import RoleBottomBar from './src/components/RoleBottomBar';

import DashboardScreen from './src/screens/DashboardScreen';
import LiveMonitoringScreen from './src/screens/LiveMonitoringScreen';
import MachineManagementScreen from './src/screens/MachineManagementScreen';
import BluetoothScreen from './src/screens/BluetoothScreen';
import AIAnalysisScreen from './src/screens/AIAnalysisScreen';
import AlertsScreen from './src/screens/AlertsScreen';
import MaintenanceScreen from './src/screens/MaintenanceScreen';
import ReportsScreen from './src/screens/ReportsScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import LoginScreen from './src/screens/LoginScreen';

import { AlertTriangle } from 'lucide-react-native';

const MainLayout = () => {
  const { theme } = useTheme();
  const { isAuthenticated, user, roleConfig } = useAuth();
  const { activeToast } = useAlert();

  const [isLoading, setIsLoading] = useState(true);
  const [activeScreen, setActiveScreen] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Ensure active screen stays within the current role's allowed UI screens
  useEffect(() => {
    const allowed = roleConfig?.allowedScreens || ['dashboard'];
    if (!allowed.includes(activeScreen)) {
      setActiveScreen('dashboard');
    }
  }, [user?.role, roleConfig, activeScreen]);

  if (isLoading) {
    return <AppSplashScreen onFinish={() => setIsLoading(false)} />;
  }

  if (!isAuthenticated) {
    return (
      <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={[styles.container, { backgroundColor: theme.bg }]}>
        <StatusBar
          barStyle={theme.isDark ? 'light-content' : 'dark-content'}
          backgroundColor="transparent"
          translucent
        />
        <LoginScreen onLoginSuccess={() => setActiveScreen('dashboard')} />
      </SafeAreaView>
    );
  }

  const navigateIfAllowed = (screen) => {
    const allowed = roleConfig?.allowedScreens || ['dashboard'];
    setActiveScreen(allowed.includes(screen) ? screen : 'dashboard');
  };

  const renderActiveScreen = () => {
    switch (activeScreen) {
      case 'dashboard':
        return <DashboardScreen onNavigate={navigateIfAllowed} />;
      case 'live-monitoring':
        return <LiveMonitoringScreen />;
      case 'machine-management':
        return (
          <MachineManagementScreen
            onSelectMachine={() =>
              navigateIfAllowed(
                roleConfig.allowedScreens.includes('live-monitoring') ? 'live-monitoring' : 'ai-analysis'
              )
            }
          />
        );
      case 'bluetooth':
        return <BluetoothScreen />;
      case 'ai-analysis':
        return <AIAnalysisScreen />;
      case 'alerts':
        return <AlertsScreen />;
      case 'maintenance':
        return <MaintenanceScreen />;
      case 'reports':
        return <ReportsScreen />;
      case 'settings':
        return <SettingsScreen />;
      case 'profile':
        return <ProfileScreen onBack={() => navigateIfAllowed('dashboard')} />;
      default:
        return <DashboardScreen onNavigate={navigateIfAllowed} />;
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.container, { backgroundColor: theme.bg }]}>
      <StatusBar
        barStyle={theme.isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      {/* Emergency Alert Toast */}
      {activeToast && (
        <View style={[styles.toastBar, { backgroundColor: theme.danger }]}>
          <AlertTriangle size={14} color="#fff" />
          <Text style={styles.toastText} numberOfLines={1}>
            ⚠ {activeToast.machineId}: {activeToast.message}
          </Text>
        </View>
      )}

      {/* Role-Adaptive App Header */}
      <Header
        onToggleSidebar={() => setIsSidebarOpen(true)}
        onOpenProfile={() => navigateIfAllowed('profile')}
        onOpenBluetooth={() => navigateIfAllowed('bluetooth')}
        onOpenAlerts={() => navigateIfAllowed('alerts')}
        activeScreen={activeScreen}
      />

      {/* Role-Adaptive Navigation Drawer */}
      <Sidebar
        activeScreen={activeScreen}
        onSelectScreen={(screen) => {
          navigateIfAllowed(screen);
          setIsSidebarOpen(false);
        }}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Screen Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {renderActiveScreen()}
      </ScrollView>

      {/* Role-Adaptive Bottom Navigation Bar */}
      <RoleBottomBar activeScreen={activeScreen} onSelectScreen={navigateIfAllowed} />
    </SafeAreaView>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <MachineProvider>
            <BLEProvider>
              <AlertProvider>
                <MainLayout />
              </AlertProvider>
            </BLEProvider>
          </MachineProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  toastBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    zIndex: 100
  },
  toastText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
    flex: 1
  },
  scrollView: {
    flex: 1
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 20
  }
});
