import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:8000',
  withCredentials: true,
});

export async function login(email, password) {
  const formData = new URLSearchParams();
  formData.append('username', email);
  formData.append('password', password);
  const res = await API.post('/login', formData, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });
  return res.data;
}

export async function register(email, password, name, idNo) {
  const res = await API.post('/register', {
    email,
    password,
    name,
    id_no: idNo,
  });
  return res.data;
}

export async function getMe() {
  const res = await API.get('/me');
  return res.data;
}

export default API;
