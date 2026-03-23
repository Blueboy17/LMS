import API from './auth';

export async function getMyLeaves() {
  const res = await API.get('/api/leaves/my-leaves');
  return res.data;
}

export async function getLeaveDetails(id) {
  const res = await API.get(`/api/leaves/${id}/details`);
  return res.data;
}

export async function downloadLeavePDF(id) {
  const res = await API.get(`/api/leaves/${id}/pdf`, {
    responseType: 'blob',
  });
  const url = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `leave_approval_${id}.pdf`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export async function applyLeave(data) {
  const res = await API.post('/leave-requests', data);
  return res.data;
}
