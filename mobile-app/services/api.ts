import axios from 'axios';
import { Platform } from 'react-native';
import { MobileSecureStorage } from './secureStore';

// For Android emulator 10.0.2.2, for physical device / iOS localhost or LAN IP
const DEFAULT_API = Platform.OS === 'android' ? 'http://10.0.2.2:8000/api/v1' : 'http://127.0.0.1:8000/api/v1';

export const mobileApiClient = axios.create({
  baseURL: DEFAULT_API,
  headers: {
    'Content-Type': 'application/json',
  },
});

mobileApiClient.interceptors.request.use(async (config) => {
  const token = await MobileSecureStorage.getAccessToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

mobileApiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = await MobileSecureStorage.getRefreshToken();
      if (refreshToken) {
        try {
          const res = await axios.post(`${DEFAULT_API}/auth/token/refresh/`, {
            refresh: refreshToken,
          });
          const newAccess = res.data.access;
          await MobileSecureStorage.saveTokens(newAccess, res.data.refresh || refreshToken);
          originalRequest.headers.Authorization = `Bearer ${newAccess}`;
          return mobileApiClient(originalRequest);
        } catch (e) {
          await MobileSecureStorage.clearTokens();
        }
      }
    }
    return Promise.reject(error);
  }
);

