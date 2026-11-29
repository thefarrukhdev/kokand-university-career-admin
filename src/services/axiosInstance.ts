import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://univer-production.up.railway.app';

const COLD_START_TIMEOUT_MS = 20000;
const COLD_START_RETRY_DELAYS_MS = [1500, 3000] as const;
const RETRYABLE_HTTP_STATUSES = new Set([502, 503, 504]);
const IDEMPOTENT_METHODS = new Set(['get', 'head', 'options']);

export interface RetryableAxiosRequestConfig extends InternalAxiosRequestConfig {
  _retryCount?: number;
  _retryDelaysMs?: readonly number[];
}

function isLoginEndpoint(url?: string): boolean {
  if (!url) return false;
  return /(?:^|\/)auth\/login\/admin(?:$|[?#])/.test(url);
}

export function isColdStartRetryableMethod(config?: RetryableAxiosRequestConfig): boolean {
  if (!config) return false;
  const method = (config.method || 'get').toLowerCase();
  if (IDEMPOTENT_METHODS.has(method)) {
    return true;
  }
  return method === 'post' && isLoginEndpoint(config.url);
}

export function isColdStartRetryableError(error: unknown): boolean {
  if (axios.isCancel(error) || !axios.isAxiosError(error)) {
    return false;
  }
  if (error.code === 'ERR_CANCELED') {
    return false;
  }
  if (!error.response) {
    return true;
  }
  return RETRYABLE_HTTP_STATUSES.has(error.response.status);
}

export function shouldRetryColdStartRequest(
  error: unknown
): error is AxiosError & { config: RetryableAxiosRequestConfig } {
  if (!axios.isAxiosError(error) || !error.config) {
    return false;
  }
  const config = error.config as RetryableAxiosRequestConfig;
  const retryDelays = config._retryDelaysMs ?? COLD_START_RETRY_DELAYS_MS;
  const retryCount = config._retryCount ?? 0;

  if (retryCount >= retryDelays.length) {
    return false;
  }

  return isColdStartRetryableMethod(config) && isColdStartRetryableError(error);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: COLD_START_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('admin_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (shouldRetryColdStartRequest(error)) {
      const config = error.config;
      const retryDelays = config._retryDelaysMs ?? COLD_START_RETRY_DELAYS_MS;
      const retryCount = config._retryCount ?? 0;
      const delayMs = retryDelays[retryCount] ?? 1500;
      config._retryCount = retryCount + 1;

      if (delayMs > 0) {
        await sleep(delayMs);
      }

      return axiosInstance.request(config);
    }

    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      !isLoginEndpoint(error.config?.url)
    ) {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_user');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('auth:logout'));
      }
    }

    return Promise.reject(error);
  }
);

export default axiosInstance;
