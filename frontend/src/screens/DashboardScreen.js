import React from 'react';
import { useAuth } from '../context/AuthContext';
import OwnerDashboard from './dashboards/OwnerDashboard';
import AdminDashboard from './dashboards/AdminDashboard';
import ManagerDashboard from './dashboards/ManagerDashboard';
import TechnicianDashboard from './dashboards/TechnicianDashboard';
import OperatorDashboard from './dashboards/OperatorDashboard';

const ROLE_DASHBOARDS = {
  Owner: OwnerDashboard,
  Administrator: AdminDashboard,
  'Maintenance Manager': ManagerDashboard,
  Technician: TechnicianDashboard,
  'Machine Operator': OperatorDashboard
};

const DashboardScreen = ({ onNavigate }) => {
  const { user } = useAuth();
  const ActiveRoleDashboard = ROLE_DASHBOARDS[user?.role] || AdminDashboard;

  return <ActiveRoleDashboard onNavigate={onNavigate} />;
};

export default DashboardScreen;
