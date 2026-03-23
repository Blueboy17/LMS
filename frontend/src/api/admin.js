import API from './auth';

export async function getAdminUsers() {
  const res = await API.get('/api/admin/users');
  return res.data;
}

export async function changeUserRole(userId, role) {
  const res = await API.put(`/api/admin/users/${userId}/role`, { role });
  return res.data;
}

export async function deleteUser(userId) {
  const res = await API.delete(`/api/admin/users/${userId}`);
  return res.data;
}

export async function getAdminLeaves() {
  const res = await API.get('/api/admin/leaves');
  return res.data;
}

export async function getSettings() {
  const res = await API.get('/api/settings');
  return res.data;
}

export async function updateSettings(payload) {
  const res = await API.put('/api/admin/settings', payload);
  return res.data;
}

export async function uploadSignature(key, file) {
  const formData = new FormData();
  formData.append('key', key);
  formData.append('file', file);
  const res = await API.post('/api/admin/settings/signature', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}
