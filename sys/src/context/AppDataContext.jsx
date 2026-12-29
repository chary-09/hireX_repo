import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import * as sensorService from '../services/sensorService.js';
import * as alertService from '../services/alertService.js';

export const AppDataContext = createContext(null);

const defaultSettings = {
  siteName: 'IoT Monitor Plant Network',
  timezone: 'UTC+05:30 (IST)',
  dataRetentionDays: 90,
  refreshIntervalSec: 30,
  rollingWindowSize: 6,
  zScoreThreshold: 2.5,
  upperDeviation: 2.5,
  lowerDeviation: -2.5,
  enableAlerts: true,
  emailNotifications: true,
  smsNotifications: false,
  webhookAlerts: true,
  criticalOnlyOffHours: true,
  twoFactorAuth: true,
  sessionTimeoutMin: 60,
  autoAckLowSeverity: false,
};

export function AppDataProvider({ children }) {
  const { isAuthenticated } = useAuth();

  const [sensors, setSensors] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [users, setUsers] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [settings, setSettings] = useState(defaultSettings);
  const [dashboard, setDashboard] = useState(null);
  const [dataLoading, setDataLoading] = useState(false);

  const [toasts, setToasts] = useState([]);
  const [globalSearch, setGlobalSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const addToast = useCallback((message, type = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshAll = useCallback(async () => {
    if (!isAuthenticated) return;
    setDataLoading(true);
    try {
      const [s, a, u, l, cfg, d] = await Promise.all([
        sensorService.getSensors(),
        alertService.getAlerts(),
        alertService.getUsers(),
        alertService.getAuditLogs(),
        alertService.getSettings(),
        sensorService.getDashboard(),
      ]);
      setSensors(s);
      setAlerts(a);
      setUsers(u);
      setAuditLogs(l);
      setSettings(cfg);
      setDashboard(d);
    } catch (err) {
      addToast(err?.message || 'Failed to sync with backend API', 'error');
    } finally {
      setDataLoading(false);
    }
  }, [isAuthenticated, addToast]);

  useEffect(() => {
    if (isAuthenticated) {
      refreshAll();
    } else {
      setSensors([]);
      setAlerts([]);
      setUsers([]);
      setAuditLogs([]);
      setDashboard(null);
    }
  }, [isAuthenticated, refreshAll]);

  const refreshSummary = useCallback(async () => {
    if (!isAuthenticated) return;
    const [a, l, d] = await Promise.all([
      alertService.getAlerts(),
      alertService.getAuditLogs(),
      sensorService.getDashboard(),
    ]);
    setAlerts(a);
    setAuditLogs(l);
    setDashboard(d);
  }, [isAuthenticated]);

  const appendAudit = useCallback(() => {
    // Audit logs are recorded automatically by FastAPI on the backend.
  }, []);

  // Sensors CRUD + Readings
  const addSensor = useCallback(
    async (payload) => {
      const created = await sensorService.createSensor(payload);
      setSensors((prev) => [...prev, created].sort((a, b) => a.id.localeCompare(b.id)));
      await refreshSummary();
      addToast(`Sensor ${created.id} added`);
      return created;
    },
    [refreshSummary, addToast]
  );

  const updateSensor = useCallback(
    async (id, updates) => {
      const updated = await sensorService.updateSensor(id, updates);
      setSensors((prev) => prev.map((s) => (s.id === id ? updated : s)));
      await refreshSummary();
      addToast(`Sensor ${id} updated`);
      return updated;
    },
    [refreshSummary, addToast]
  );

  const deleteSensor = useCallback(
    async (id) => {
      await sensorService.deleteSensor(id);
      setSensors((prev) => prev.filter((s) => s.id !== id));
      await refreshSummary();
      addToast(`Sensor ${id} deleted`, 'info');
    },
    [refreshSummary, addToast]
  );

  const submitSensorReading = useCallback(
    async (sensorId, value, timestamp) => {
      const res = await sensorService.submitReading(sensorId, { value: Number(value), timestamp });
      const freshSensors = await sensorService.getSensors();
      setSensors(freshSensors);
      await refreshSummary();
      if (res?.reading?.isAnomaly) {
        addToast(`Anomaly detected on ${sensorId} (z = ${res.reading.zScore})`, 'error');
      } else {
        addToast(`Reading saved for ${sensorId}`);
      }
      return res;
    },
    [refreshSummary, addToast]
  );

  const uploadSensorCsv = useCallback(
    async (sensorId, file) => {
      const res = await sensorService.uploadReadingsCsv(sensorId, file);
      const freshSensors = await sensorService.getSensors();
      setSensors(freshSensors);
      await refreshSummary();
      addToast(`Uploaded ${res.inserted} readings (${res.newAlerts} new alerts)`);
      return res;
    },
    [refreshSummary, addToast]
  );

  const generateSensorSample = useCallback(
    async (sensorId, count = 24, injectAnomalies = 3) => {
      const res = await sensorService.generateSampleReadings(sensorId, { count, injectAnomalies });
      const freshSensors = await sensorService.getSensors();
      setSensors(freshSensors);
      await refreshSummary();
      addToast(`Generated ${res.generated} sample readings (${res.newAlerts} new alerts)`);
      return res;
    },
    [refreshSummary, addToast]
  );

  // Alerts Actions
  const updateAlertStatus = useCallback(
    async (id, status, notes) => {
      const updated =
        status === 'acknowledged'
          ? await alertService.acknowledgeAlert(id, notes)
          : await alertService.resolveAlert(id, notes);
      setAlerts((prev) => prev.map((a) => (a.id === id ? updated : a)));
      await refreshSummary();
      addToast(`Alert ${id} marked as ${status}`);
      return updated;
    },
    [refreshSummary, addToast]
  );

  const assignAlert = useCallback(
    async (id, assignedTo) => {
      const updated = await alertService.assignAlert(id, assignedTo);
      setAlerts((prev) => prev.map((a) => (a.id === id ? updated : a)));
      await refreshSummary();
      addToast(`Alert ${id} assigned to ${assignedTo}`);
      return updated;
    },
    [refreshSummary, addToast]
  );

  // Users CRUD
  const addUser = useCallback(
    async (payload) => {
      const created = await alertService.createUser(payload);
      setUsers((prev) => [...prev, created]);
      await refreshSummary();
      addToast(`User ${created.name} added`);
      return created;
    },
    [refreshSummary, addToast]
  );

  const updateUser = useCallback(
    async (id, updates) => {
      const updated = await alertService.updateUser(id, updates);
      setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
      await refreshSummary();
      addToast('User updated');
      return updated;
    },
    [refreshSummary, addToast]
  );

  const toggleUserStatus = useCallback(
    async (id) => {
      const updated = await alertService.toggleUserStatus(id);
      setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
      await refreshSummary();
      addToast(`User ${updated.status === 'active' ? 'activated' : 'deactivated'}`, 'info');
      return updated;
    },
    [refreshSummary, addToast]
  );

  const deleteUser = useCallback(
    async (id) => {
      await alertService.deleteUser(id);
      setUsers((prev) => prev.filter((u) => u.id !== id));
      await refreshSummary();
      addToast('User removed', 'info');
    },
    [refreshSummary, addToast]
  );

  const saveSettings = useCallback(
    async (updates) => {
      const saved = await alertService.updateSettings(updates);
      setSettings(saved);
      await refreshSummary();
      addToast('Settings saved & thresholds recomputed');
      return saved;
    },
    [refreshSummary, addToast]
  );

  const value = useMemo(
    () => ({
      sensors,
      alerts,
      users,
      auditLogs,
      settings,
      dashboard,
      dataLoading,
      toasts,
      globalSearch,
      setGlobalSearch,
      mobileMenuOpen,
      setMobileMenuOpen,
      refreshAll,
      addToast,
      dismissToast,
      appendAudit,
      addSensor,
      updateSensor,
      deleteSensor,
      submitSensorReading,
      uploadSensorCsv,
      generateSensorSample,
      updateAlertStatus,
      assignAlert,
      addUser,
      updateUser,
      toggleUserStatus,
      deleteUser,
      saveSettings,
    }),
    [
      sensors,
      alerts,
      users,
      auditLogs,
      settings,
      dashboard,
      dataLoading,
      toasts,
      globalSearch,
      mobileMenuOpen,
      refreshAll,
      addToast,
      dismissToast,
      appendAudit,
      addSensor,
      updateSensor,
      deleteSensor,
      submitSensorReading,
      uploadSensorCsv,
      generateSensorSample,
      updateAlertStatus,
      assignAlert,
      addUser,
      updateUser,
      toggleUserStatus,
      deleteUser,
      saveSettings,
    ]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}
