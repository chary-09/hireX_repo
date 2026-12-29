import api from './api.js';

export async function getAlerts(params) {
  return api.get('/alerts', { params });
}

export async function getAlertById(id) {
  return api.get(`/alerts/${id}`);
}

export async function acknowledgeAlert(id, notes) {
  return api.patch(`/alerts/${id}/acknowledge`, notes ? { notes } : {});
}

export async function resolveAlert(id, notes) {
  return api.patch(`/alerts/${id}/resolve`, notes ? { notes } : {});
}

export async function assignAlert(id, assignedTo) {
  return api.patch(`/alerts/${id}/assign`, { assignedTo });
}

export async function getUsers() {
  return api.get('/users');
}

export async function createUser(payload) {
  return api.post('/users', payload);
}

export async function updateUser(id, payload) {
  return api.put(`/users/${id}`, payload);
}

export async function toggleUserStatus(id) {
  return api.patch(`/users/${id}/toggle-status`);
}

export async function deleteUser(id) {
  return api.delete(`/users/${id}`);
}

export async function getAuditLogs(params) {
  return api.get('/audit-logs', { params });
}

export async function getSettings() {
  return api.get('/settings');
}

export async function updateSettings(payload) {
  return api.put('/settings', payload);
}
