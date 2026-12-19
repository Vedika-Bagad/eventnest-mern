import axios from 'axios';

// One axios instance for every API call
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });

// Attach the saved login token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;