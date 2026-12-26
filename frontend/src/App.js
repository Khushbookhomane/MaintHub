import React, { useState } from 'react';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { BLEProvider, useBLE } from './context/BLEContext';
import { MachineProvider } from './context/MachineContext';
import { AlertProvider, useAlert } from './context/AlertContext';

// Components
import Header from './components/Header';
import Sidebar from './components/Sidebar';

// Screens
import DashboardScreen from './screens/DashboardScreen';
import LiveMonitoringScreen from './screens/LiveMonitoringScreen';
import MachineManagementScreen from './screens/MachineManagementScreen';
import BluetoothScreen from './screens/BluetoothScreen';
import AIAnalysisScreen from './screens/AIAnalysisScreen';
import AlertsScreen from './screens/AlertsScreen';
import MaintenanceScreen from './screens/MaintenanceScreen';
import ReportsScreen from './screens/ReportsScreen';
import SettingsScreen from './screens/SettingsScreen';
import LoginScreen from './screens/LoginScreen';

import { AlertTriangle, X } from 'lucide-react';

const MainLayout = () => {
  const { theme } = useTheme();
  const { isAuthenticated } = useAuth();
  const { activeToast } = useAlert();

  const [activeScreen, setActiveScreen] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  if (!isAuthenticated) {
    return <LoginScreen onLoginSuccess={() => setActiveScreen('dashboard')} />;
  }

  const renderActiveScreen = () => {
    switch (activeScreen) {
      case 'dashboard':
        return <DashboardScreen onNavigate={(screen) => setActiveScreen(screen)} />;
      case 'live-monitoring':
        return <LiveMonitoringScreen />;
      case 'machine-management':
        return <MachineManagementScreen onSelectMachine={() => setActiveScreen('live-monitoring')} />;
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
      default:
        return <DashboardScreen onNavigate={(screen) => setActiveScreen(screen)} />;
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: theme.bg, color: theme.text, display: 'flex', flexDirection: 'column' }}>
      {/* Real-time Emergency Toast Alert Banner */}
      {activeToast && (
        <div style={{
          backgroundColor: '#dc2626',
          color: '#ffffff',
          padding: '10px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 13,
          fontWeight: 700,
          boxShadow: '0 4px 12px rgba(220, 38, 38, 0.5)',
          zIndex: 9999
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertTriangle size={18} />
            <span>CRITICAL ALERT ON {activeToast.machineId}: {activeToast.message}</span>
          </div>
          <button
            onClick={() => {}}
            style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>
      )}

      <Header
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        activeScreen={activeScreen}
      />

      {/* Main Body */}
      <div style={{ display: 'flex', flex: 1, position: 'relative' }}>
        {/* Navigation Sidebar */}
        <Sidebar
          activeScreen={activeScreen}
          onSelectScreen={(screen) => setActiveScreen(screen)}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
        />

        {/* Content Container */}
        <main style={{
          flex: 1,
          padding: '24px 20px',
          maxWidth: 1400,
          margin: '0 auto',
          width: '100%',
          boxSizing: 'border-box'
        }}>
          {renderActiveScreen()}
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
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
  );
}
