export const APP_NAME = import.meta.env.VITE_APP_NAME || 'IoT Monitor';
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
export const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA !== 'false';

export const STORAGE_KEYS = {
  AUTH_TOKEN: 'iot_monitor_auth_token',
  CURRENT_USER: 'iot_monitor_current_user',
};

export const ROUTES = {
  LOGIN: '/login',
  FORGOT_PASSWORD: '/forgot-password',
  DASHBOARD: '/dashboard',
  SENSORS: '/sensors',
  SENSOR_DETAILS: '/sensors/:id',
  ANALYTICS: '/analytics',
  ALERTS: '/alerts',
  REPORTS: '/reports',
  AUDIT_LOGS: '/audit-logs',
  USERS: '/users',
  SETTINGS: '/settings',
  PROFILE: '/profile',
};

export const SENSOR_STATUS = {
  ONLINE: 'online',
  WARNING: 'warning',
  OFFLINE: 'offline',
};

export const SENSOR_TYPES = ['Temperature', 'Pressure', 'Humidity', 'Vibration', 'Flow', 'Voltage', 'Power'];

export const SENSOR_LOCATIONS = [
  'Plant A',
  'Plant B',
  'Plant C',
  'Boiler Room',
  'Cooling Tower',
  'Assembly Line 1',
  'Warehouse 2',
];

export const ALERT_SEVERITY = {
  CRITICAL: 'critical',
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
};

export const ALERT_STATUS = {
  ACTIVE: 'active',
  ACKNOWLEDGED: 'acknowledged',
  RESOLVED: 'resolved',
};

export const USER_ROLES = ['Admin', 'Operations', 'Analyst', 'Monitoring', 'Viewer'];

export const CHART_COLORS = {
  actual: '#16A36A',
  rollingMean: '#22D3EE',
  upperThreshold: '#EF4444',
  lowerThreshold: '#3B82F6',
  anomaly: '#EF4444',
  warning: '#F5A623',
  grid: '#26364A',
  axisText: '#94A3B8',
};
