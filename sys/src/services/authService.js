import api from './api.js';

export async function login(credentials) {
  return api.post('/auth/login', credentials);
}

export async function register(payload) {
  return api.post('/auth/register', payload);
}

export async function logout() {
  try {
    return await api.post('/auth/logout');
  } catch {
    return null;
  }
}

export async function forgotPassword(email) {
  return api.post('/auth/forgot-password', { email });
}

export async function getCurrentUser() {
  return api.get('/auth/me');
}

export async function updateProfile(payload) {
  return api.put('/auth/me', payload);
}

export async function changePassword(payload) {
  return api.post('/auth/change-password', payload);
}
