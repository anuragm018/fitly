import api from './axios';

export const register = (payload) =>
  api.post('/auth/register', payload).then((r) => r.data);

export const login = (payload) =>
  api.post('/auth/login', payload).then((r) => {
    localStorage.setItem('accessToken', r.data.accessToken);
    return r.data;
  });

export const logout = () =>
  api.post('/auth/logout').finally(() => {
    localStorage.removeItem('accessToken');
  });

export const getMe = () => api.get('/auth/me').then((r) => r.data.user);