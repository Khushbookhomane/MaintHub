import React, { createContext, useContext, useState, useEffect } from 'react';
import apiClient from '../api/client';
import { getSocket, onSocketInstanceChange } from '../api/socket';

const MachineContext = createContext();

export const MachineProvider = ({ children }) => {
  const [machines, setMachines] = useState([]);
  const [selectedMachineId, setSelectedMachineId] = useState('LATHE_001');
  const [stats, setStats] = useState({
    totalMachines: 6,
    activeMachines: 4,
    warningMachines: 2,
    criticalMachines: 1,
    offlineMachines: 0,
    machinesRequiringMaintenance: 3,
    activeAlerts: 4,
    pendingMaintenance: 2,
    averageHealthScore: 81
  });
  const [loading, setLoading] = useState(false);
  const [historyBuffer, setHistoryBuffer] = useState({});

  // Fetch machines and stats
  const fetchMachines = async () => {
    try {
      setLoading(true);
      const [mRes, sRes] = await Promise.all([
        apiClient.get('/machines'),
        apiClient.get('/machines/stats')
      ]);

      if (mRes.data.success) {
        setMachines(mRes.data.machines);
      }
      if (sRes.data.success) {
        setStats(sRes.data.stats);
      }
      setLoading(false);
    } catch (e) {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMachines();

    const handleTelemetryStream = ({ machineId, reading, aiResult }) => {
      setMachines(prev => {
        const updated = prev.map(m => {
          if (m.machineId === machineId) {
            return {
              ...m,
              healthScore: aiResult.healthScore,
              status: aiResult.status,
              rulHours: aiResult.rulHours,
              prediction: aiResult.predictionType,
              failureProbability: aiResult.failureProbability,
              lastReading: {
                temperature: reading.temperature,
                humidity: reading.humidity,
                rpm: reading.rpm,
                vibration_x: reading.vibration_x,
                vibration_y: reading.vibration_y,
                vibration_z: reading.vibration_z,
                vibrationRms: reading.vibration_rms,
                hall_value: reading.hall_value,
                magnet_detected: reading.magnet_detected,
                timestamp: reading.timestamp
              }
            };
          }
          return m;
        });

        // Recompute fleet KPIs so Dashboard reflects live hardware health immediately
        const total = updated.length;
        if (total > 0) {
          const active = updated.filter(m => m.status === 'Operational').length;
          const warning = updated.filter(m => m.status === 'Warning').length;
          const critical = updated.filter(m => m.status === 'Critical').length;
          const offline = updated.filter(m => m.status === 'Offline').length;
          const avg = Math.round(updated.reduce((acc, m) => acc + (m.healthScore || 0), 0) / total);
          setStats(s => ({
            ...s,
            totalMachines: total,
            activeMachines: active,
            warningMachines: warning,
            criticalMachines: critical,
            offlineMachines: offline,
            machinesRequiringMaintenance: warning + critical,
            averageHealthScore: avg
          }));
        }
        return updated;
      });

      // Update history buffer for real-time charts
      setHistoryBuffer(prev => {
        const currentArr = prev[machineId] || [];
        const newPoint = {
          time: new Date(reading.timestamp).toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' }),
          temp: reading.temperature,
          humidity: reading.humidity,
          rpm: reading.rpm,
          vibX: reading.vibration_x,
          vibY: reading.vibration_y,
          vibZ: reading.vibration_z,
          vibRms: reading.vibration_rms,
          health: aiResult.healthScore
        };
        return {
          ...prev,
          [machineId]: [...currentArr.slice(-25), newPoint]
        };
      });
    };

    let activeSocket = getSocket();
    activeSocket.on('telemetry:stream', handleTelemetryStream);

    const unsubscribeSocketChange = onSocketInstanceChange((nextSocket) => {
      activeSocket = nextSocket;
      activeSocket.on('telemetry:stream', handleTelemetryStream);
      fetchMachines();
    });

    return () => {
      unsubscribeSocketChange();
      activeSocket.off('telemetry:stream', handleTelemetryStream);
    };
  }, []);

  const selectedMachine = machines.find(m => m.machineId === selectedMachineId) || machines[0] || {
    machineId: 'LATHE_001',
    name: 'High-Precision CNC Lathe #1',
    type: 'CNC Lathe',
    department: 'CNC Bay A',
    status: 'Operational',
    healthScore: 94,
    rulHours: 720,
    prediction: 'Normal Operation',
    failureProbability: 4.2,
    lastReading: { temperature: 33.5, humidity: 48, rpm: 1480, vibration_x: 0.12, vibration_y: 0.03, vibration_z: 0.08, vibrationRms: 0.15 }
  };

  const addMachine = async (machineData) => {
    try {
      const res = await apiClient.post('/machines', machineData);
      if (res.data.success) {
        setMachines(prev => [...prev, res.data.machine]);
        fetchMachines();
        return { success: true };
      }
    } catch (e) {
      return { success: false, message: e.response?.data?.message || e.message };
    }
  };

  const updateMachine = async (id, machineData) => {
    try {
      const res = await apiClient.put(`/machines/${id}`, machineData);
      if (res.data.success) {
        setMachines(prev => prev.map(m => m.machineId === id ? res.data.machine : m));
        return { success: true };
      }
    } catch (e) {
      return { success: false, message: e.response?.data?.message || e.message };
    }
  };

  const deleteMachine = async (id) => {
    try {
      const res = await apiClient.delete(`/machines/${id}`);
      if (res.data.success) {
        setMachines(prev => prev.filter(m => m.machineId !== id));
        fetchMachines();
        return { success: true };
      }
    } catch (e) {
      return { success: false, message: e.response?.data?.message || e.message };
    }
  };

  return (
    <MachineContext.Provider value={{
      machines,
      selectedMachine,
      selectedMachineId,
      setSelectedMachineId,
      stats,
      loading,
      historyBuffer,
      fetchMachines,
      addMachine,
      updateMachine,
      deleteMachine
    }}>
      {children}
    </MachineContext.Provider>
  );
};

export const useMachine = () => useContext(MachineContext);
