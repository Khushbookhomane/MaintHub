import React, { createContext, useContext, useState } from 'react';
import apiClient, { setAuthToken } from '../api/client';
import { getRoleConfig } from '../config/roleConfig';

const AuthContext = createContext();

const DEMO_USERS = [
  {
    id: 'usr_001',
    name: 'Ananya Sharma',
    email: 'owner@mainthub.com',
    role: 'Owner',
    department: 'Executive Management',
    phone: '+91 98201 45610',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150'
  },
  {
    id: 'usr_002',
    name: 'Aarav Mehta',
    email: 'admin@mainthub.com',
    role: 'Administrator',
    department: 'Plant Operations',
    phone: '+91 98765 43210',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
  },
  {
    id: 'usr_003',
    name: 'Vikram Kulkarni',
    email: 'manager@mainthub.com',
    role: 'Maintenance Manager',
    department: 'Reliability Engineering',
    phone: '+91 98112 34567',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'
  },
  {
    id: 'usr_004',
    name: 'Priya Nair',
    email: 'tech@mainthub.com',
    role: 'Technician',
    department: 'Mechanical Maintenance',
    phone: '+91 98450 67890',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150'
  },
  {
    id: 'usr_005',
    name: 'Rajesh Patel',
    email: 'operator@mainthub.com',
    role: 'Machine Operator',
    department: 'CNC Machining Bay A',
    phone: '+91 98250 11223',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150'
  }
];

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(false);

  const login = async (email, password, role) => {
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/login', { email, password, role });
      if (res.data.success) {
        setUser(res.data.user);
        setToken(res.data.token);
        setAuthToken(res.data.token);
        setIsAuthenticated(true);
        return { success: true };
      }
      return { success: false, message: res.data.message || 'Sign in failed' };
    } catch (err) {
      // Surface real backend validation / invalid credential responses
      if (err.response?.data?.message) {
        return { success: false, message: err.response.data.message };
      }
      // Offline fallback ONLY for built-in demo accounts when backend is unreachable
      const matched = DEMO_USERS.find(
        (u) => u.email.toLowerCase() === (email || '').trim().toLowerCase()
      );
      if (matched) {
        setUser(matched);
        setIsAuthenticated(true);
        return { success: true };
      }
      return {
        success: false,
        message: 'Unable to reach backend server. Connect to backend or select a Quick Demo profile.'
      };
    } finally {
      setLoading(false);
    }
  };

  const register = async ({ name, email, password, role, department }) => {
    setLoading(true);
    try {
      const res = await apiClient.post('/auth/register', {
        name,
        email,
        password,
        role,
        department
      });
      if (res.data.success) {
        setUser(res.data.user);
        setToken(res.data.token);
        setAuthToken(res.data.token);
        setIsAuthenticated(true);
        return { success: true };
      }
      return { success: false, message: res.data.message || 'Account creation failed' };
    } catch (err) {
      if (err.response?.data?.message) {
        return { success: false, message: err.response.data.message };
      }
      // Offline local fallback so account creation works in standalone testing too
      const localUser = {
        id: `usr_${Date.now()}`,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        role: role || 'Machine Operator',
        department: (department || '').trim() || 'Operations',
        phone: '',
        avatar: ''
      };
      setUser(localUser);
      setIsAuthenticated(true);
      return { success: true, offline: true };
    } finally {
      setLoading(false);
    }
  };

  const updateProfile = async ({ name, department, phone, avatar, newPassword }) => {
    setLoading(true);
    try {
      const res = await apiClient.put('/auth/profile', {
        name,
        department,
        phone,
        avatar,
        newPassword
      });
      if (res.data.success) {
        setUser(res.data.user);
        if (res.data.token) {
          setToken(res.data.token);
          setAuthToken(res.data.token);
        }
        return { success: true, user: res.data.user };
      }
      return { success: false, message: res.data.message || 'Profile update failed' };
    } catch (err) {
      if (err.response?.data?.message) {
        return { success: false, message: err.response.data.message };
      }
      // Offline fallback updates local session state cleanly
      const updated = {
        ...user,
        name: (name || '').trim() || user?.name,
        department: department !== undefined ? department.trim() : user?.department,
        phone: phone !== undefined ? phone.trim() : user?.phone,
        avatar: avatar !== undefined ? avatar.trim() : user?.avatar
      };
      setUser(updated);
      return { success: true, user: updated, offline: true };
    } finally {
      setLoading(false);
    }
  };

  const switchRole = (newRole) => {
    const matched = DEMO_USERS.find((u) => u.role === newRole) || DEMO_USERS[0];
    setUser(matched);
    setIsAuthenticated(true);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setAuthToken(null);
    setIsAuthenticated(false);
  };

  const hasPermission = (requiredPermission) => {
    if (!user) return false;
    const cfg = getRoleConfig(user.role);
    if (cfg.permissions.includes('*')) return true;
    return cfg.permissions.includes(requiredPermission);
  };

  const roleConfig = getRoleConfig(user?.role);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        loading,
        login,
        register,
        updateProfile,
        switchRole,
        logout,
        hasPermission,
        roleConfig,
        demoUsers: DEMO_USERS
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
