import React, { createContext, useContext, useState, useEffect } from 'react';
import apiClient from '../api/client';
import { getSocket, onSocketInstanceChange } from '../api/socket';

const AlertContext = createContext();

export const AlertProvider = ({ children }) => {
  const [alerts, setAlerts] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeToast, setActiveToast] = useState(null);

  const fetchAlerts = async () => {
    try {
      const res = await apiClient.get('/alerts');
      if (res.data.success) {
        setAlerts(res.data.alerts);
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchAlerts();

    const handleNewAlert = (newAlert) => {
      setAlerts(prev => [newAlert, ...prev]);
      setActiveToast(newAlert);
      setTimeout(() => setActiveToast(null), 5000);
    };

    let activeSocket = getSocket();
    activeSocket.on('alert:new', handleNewAlert);

    const unsubscribeSocketChange = onSocketInstanceChange((nextSocket) => {
      activeSocket = nextSocket;
      activeSocket.on('alert:new', handleNewAlert);
      fetchAlerts();
    });

    return () => {
      unsubscribeSocketChange();
      activeSocket.off('alert:new', handleNewAlert);
    };
  }, []);

  const acknowledgeAlert = async (id) => {
    try {
      const res = await apiClient.put(`/alerts/${id}/acknowledge`);
      if (res.data.success) {
        setAlerts(prev => prev.map(a => a.id === id ? res.data.alert : a));
      }
    } catch (e) {
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, acknowledged: true } : a));
    }
  };

  const resolveAlert = async (id) => {
    try {
      const res = await apiClient.put(`/alerts/${id}/resolve`);
      if (res.data.success) {
        setAlerts(prev => prev.map(a => a.id === id ? res.data.alert : a));
      }
    } catch (e) {
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, resolved: true } : a));
    }
  };

  const activeAlertsCount = alerts.filter(a => !a.resolved).length;
  const criticalAlertsCount = alerts.filter(a => !a.resolved && (a.severity === 'Critical' || a.severity === 'Emergency')).length;

  return (
    <AlertContext.Provider value={{
      alerts,
      activeAlertsCount,
      criticalAlertsCount,
      activeToast,
      soundEnabled,
      setSoundEnabled,
      acknowledgeAlert,
      resolveAlert,
      fetchAlerts
    }}>
      {children}
    </AlertContext.Provider>
  );
};

export const useAlert = () => useContext(AlertContext);
