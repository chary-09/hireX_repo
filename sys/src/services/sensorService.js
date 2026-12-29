import api from './api.js';

export async function getDashboard() {
  return api.get('/dashboard');
}

export async function getSensors(params) {
  return api.get('/sensors', { params });
}

export async function getSensorById(id) {
  return api.get(`/sensors/${id}`);
}

export async function createSensor(payload) {
  return api.post('/sensors', payload);
}

export async function updateSensor(id, payload) {
  return api.put(`/sensors/${id}`, payload);
}

export async function deleteSensor(id) {
  return api.delete(`/sensors/${id}`);
}

export async function getSensorReadings(sensorId, limit = 100) {
  return api.get(`/sensors/${sensorId}/readings`, { params: { limit } });
}

export async function submitReading(sensorId, payload) {
  return api.post(`/sensors/${sensorId}/readings`, payload);
}

export async function uploadReadingsCsv(sensorId, file) {
  const formData = new FormData();
  formData.append('file', file);
  return api.post(`/sensors/${sensorId}/upload-csv`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}

export async function generateSampleReadings(sensorId, payload = { count: 24, injectAnomalies: 3 }) {
  return api.post(`/sensors/${sensorId}/generate-sample`, payload);
}

export async function getSensorAnalytics(sensorId, params) {
  return api.get(`/analytics/${sensorId}`, { params });
}

export async function getReport(params) {
  return api.get('/reports', { params });
}

export async function downloadReportCsv(sensorId = 'all') {
  const data = await api.get('/reports/export', {
    params: { sensorId },
    responseType: 'blob',
  });
  const blob = data instanceof Blob ? data : new Blob([data], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `iot-report-${sensorId}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
