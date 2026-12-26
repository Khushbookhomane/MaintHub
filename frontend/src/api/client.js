import axios from 'axios';
import { Platform, NativeModules } from 'react-native';

let Constants = null;
try {
  Constants = require('expo-constants').default || require('expo-constants');
} catch (_) {}

const normalizeApiBaseUrl = (rawUrl) => {
  let trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return null;
  if (!/^https?:\/\//i.test(trimmed)) {
    trimmed = `http://${trimmed}`;
  }
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
};

const getDevHostApiUrl = () => {
  try {
    const expoHostUri =
      Constants?.expoConfig?.hostUri ||
      Constants?.manifest2?.extra?.expoClient?.hostUri ||
      Constants?.manifest?.debuggerHost;
    if (expoHostUri) {
      const host = String(expoHostUri).split(':')[0];
      if (host && host !== 'localhost' && host !== '127.0.0.1') {
        return `http://${host}:5000/api`;
      }
    }

    const sourceCode = NativeModules?.SourceCode;
    const scriptURL =
      (typeof sourceCode?.getConstants === 'function' ? sourceCode.getConstants()?.scriptURL : null) ||
      sourceCode?.scriptURL;
    if (scriptURL) {
      const match = scriptURL.match(/^https?:\/\/([^:/?#]+)(?::\d+)?/i);
      const host = match ? match[1] : null;
      if (host && host !== 'localhost' && host !== '127.0.0.1') {
        return `http://${host}:5000/api`;
      }
    }
  } catch (_) {}
  return null;
};

const ENV_API_URL = normalizeApiBaseUrl(process.env.EXPO_PUBLIC_API_URL);
const DEV_HOST_API_URL = getDevHostApiUrl();

// Prefer live Metro LAN host in dev so IP changes don't break physical devices;
// fallback to EXPO_PUBLIC_API_URL (frontend/.env) or Android emulator / localhost.
const DEFAULT_API_BASE_URL =
  DEV_HOST_API_URL ||
  ENV_API_URL ||
  (Platform.OS === 'android'
    ? 'http://10.0.2.2:5000/api'
    : 'http://localhost:5000/api');

let currentApiBaseUrl = DEFAULT_API_BASE_URL;
let authToken = null;

export const setAuthToken = (token) => {
  authToken = token || null;
};

export const getBackendBaseUrl = () => currentApiBaseUrl;

export const getBackendOrigin = () => currentApiBaseUrl.replace(/\/api\/?$/, '');

export const setBackendBaseUrl = (url) => {
  const normalized = normalizeApiBaseUrl(url);
  if (!normalized) return currentApiBaseUrl;
  currentApiBaseUrl = normalized;
  apiClient.defaults.baseURL = normalized;
  return currentApiBaseUrl;
};

const apiClient = axios.create({
  baseURL: currentApiBaseUrl,
  timeout: 6000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Interceptor to attach JWT token when present
apiClient.interceptors.request.use(
  (config) => {
    config.baseURL = currentApiBaseUrl;
    if (authToken) {
      config.headers.Authorization = `Bearer ${authToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default apiClient;
