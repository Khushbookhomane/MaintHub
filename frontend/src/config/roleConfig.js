export const ROLE_CONFIGS = {
  Owner: {
    role: 'Owner',
    shortLabel: 'Owner',
    workspaceTitle: 'Executive Overview',
    accent: '#B45309',
    accentMuted: 'rgba(180, 83, 9, 0.10)',
    allowedScreens: ['dashboard', 'machine-management', 'ai-analysis', 'reports', 'alerts', 'settings', 'profile'],
    bottomTabs: ['dashboard', 'machine-management', 'ai-analysis', 'reports', 'alerts'],
    navLabels: {
      dashboard: 'Overview',
      'machine-management': 'Machines',
      'ai-analysis': 'Health AI',
      reports: 'Reports',
      alerts: 'Alerts',
      settings: 'Settings',
      profile: 'Profile'
    },
    permissions: ['machine:view', 'telemetry:view', 'ai:view', 'alert:view', 'report:generate', 'audit:view']
  },
  Administrator: {
    role: 'Administrator',
    shortLabel: 'Admin',
    workspaceTitle: 'System & Devices',
    accent: '#2563EB',
    accentMuted: 'rgba(37, 99, 235, 0.10)',
    allowedScreens: [
      'dashboard',
      'live-monitoring',
      'machine-management',
      'bluetooth',
      'ai-analysis',
      'alerts',
      'maintenance',
      'reports',
      'settings',
      'profile'
    ],
    bottomTabs: ['dashboard', 'machine-management', 'bluetooth', 'alerts', 'settings'],
    navLabels: {
      dashboard: 'Home',
      'live-monitoring': 'Live Data',
      'machine-management': 'Machines',
      bluetooth: 'Bluetooth',
      'ai-analysis': 'Diagnostics',
      alerts: 'Alerts',
      maintenance: 'Work Orders',
      reports: 'Reports',
      settings: 'Settings',
      profile: 'Profile'
    },
    permissions: ['*']
  },
  'Maintenance Manager': {
    role: 'Maintenance Manager',
    shortLabel: 'Manager',
    workspaceTitle: 'Maintenance & Planning',
    accent: '#6D28D9',
    accentMuted: 'rgba(109, 40, 217, 0.10)',
    allowedScreens: [
      'dashboard',
      'maintenance',
      'ai-analysis',
      'machine-management',
      'alerts',
      'reports',
      'live-monitoring',
      'settings',
      'profile'
    ],
    bottomTabs: ['dashboard', 'maintenance', 'ai-analysis', 'alerts', 'reports'],
    navLabels: {
      dashboard: 'Home',
      maintenance: 'Work Orders',
      'ai-analysis': 'Health AI',
      'machine-management': 'Machines',
      alerts: 'Alerts',
      reports: 'Reports',
      'live-monitoring': 'Live Data',
      settings: 'Settings',
      profile: 'Profile'
    },
    permissions: [
      'machine:view',
      'machine:write',
      'telemetry:view',
      'maintenance:create',
      'maintenance:update',
      'alert:view',
      'alert:manage',
      'alert:ack',
      'ai:view',
      'report:generate'
    ]
  },
  Technician: {
    role: 'Technician',
    shortLabel: 'Tech',
    workspaceTitle: 'Field Repairs',
    accent: '#C2410C',
    accentMuted: 'rgba(194, 65, 12, 0.10)',
    allowedScreens: [
      'dashboard',
      'maintenance',
      'live-monitoring',
      'bluetooth',
      'ai-analysis',
      'alerts',
      'settings',
      'profile'
    ],
    bottomTabs: ['dashboard', 'maintenance', 'live-monitoring', 'bluetooth', 'alerts'],
    navLabels: {
      dashboard: 'Home',
      maintenance: 'My Tasks',
      'live-monitoring': 'Sensors',
      bluetooth: 'Bluetooth',
      'ai-analysis': 'Diagnostics',
      alerts: 'Alerts',
      settings: 'Settings',
      profile: 'Profile'
    },
    permissions: [
      'machine:view',
      'telemetry:view',
      'maintenance:update',
      'alert:view',
      'alert:ack',
      'alert:manage',
      'ai:view'
    ]
  },
  'Machine Operator': {
    role: 'Machine Operator',
    shortLabel: 'OPERATOR',
    workspaceTitle: 'Operator Station',
    accent: '#10b981',
    accentMuted: 'rgba(16, 185, 129, 0.14)',
    allowedScreens: ['dashboard', 'live-monitoring', 'bluetooth', 'alerts', 'settings', 'profile'],
    bottomTabs: ['dashboard', 'live-monitoring', 'bluetooth', 'alerts'],
    navLabels: {
      dashboard: 'My Station',
      'live-monitoring': 'Live Gauges',
      bluetooth: 'ESP32 Sensor',
      alerts: 'Station Alarms',
      settings: 'Settings',
      profile: 'Edit Profile'
    },
    permissions: ['machine:view', 'telemetry:view', 'alert:view', 'alert:report', 'alert:ack']
  }
};

export const getRoleConfig = (role) => ROLE_CONFIGS[role] || ROLE_CONFIGS.Administrator;
