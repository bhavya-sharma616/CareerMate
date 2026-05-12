import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 120000,
});

// ─────────────────────────────────────────────────────────────
// REQUEST INTERCEPTOR
// ─────────────────────────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ─────────────────────────────────────────────────────────────
// RESPONSE INTERCEPTOR
// ─────────────────────────────────────────────────────────────
api.interceptors.response.use(
  (response) => response,

  (error) => {
    const status = error.response?.status;
    const currentPath = window.location.pathname;

    // Ignore auth failures on login/register pages
    const isAuthPage =
      currentPath === '/login' ||
      currentPath === '/register';

    // Ignore auth endpoints themselves
    const isAuthRequest =
      error.config?.url?.includes('/auth/login') ||
      error.config?.url?.includes('/auth/register');

    if (
      status === 401 &&
      !isAuthPage &&
      !isAuthRequest
    ) {
      localStorage.removeItem('token');

      delete api.defaults.headers.common.Authorization;

      window.location.replace('/login');
    }

    return Promise.reject(error);
  }
);


export const changePassword =
  async (data, token) => {
    const response =
      await axios.put(
        '/api/users/change-password',
        data,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

    return response.data;
  };
  
export default api;