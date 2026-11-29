import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { AxiosHeaders, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import axiosInstance, {
  isColdStartRetryableMethod,
  shouldRetryColdStartRequest,
  type RetryableAxiosRequestConfig,
} from "./axiosInstance";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe("axiosInstance cold-start retry & auth behavior", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", createMemoryStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("allows retries for GET/HEAD/OPTIONS and POST /auth/login/admin only", () => {
    expect(
      isColdStartRetryableMethod({ method: "get", url: "/vacancies", headers: new AxiosHeaders() })
    ).toBe(true);
    expect(
      isColdStartRetryableMethod({
        method: "post",
        url: "/auth/login/admin",
        headers: new AxiosHeaders(),
      })
    ).toBe(true);
    expect(
      isColdStartRetryableMethod({
        method: "post",
        url: "auth/login/admin",
        headers: new AxiosHeaders(),
      })
    ).toBe(true);
    expect(
      isColdStartRetryableMethod({ method: "post", url: "/vacancies", headers: new AxiosHeaders() })
    ).toBe(false);
    expect(
      isColdStartRetryableMethod({
        method: "delete",
        url: "/vacancies/123",
        headers: new AxiosHeaders(),
      })
    ).toBe(false);
  });

  it("retries POST /auth/login/admin transparently on 503 wake-up and resolves when backend recovers", async () => {
    let attempts = 0;
    const originalAdapter = axiosInstance.defaults.adapter;

    axiosInstance.defaults.adapter = async (
      config: InternalAxiosRequestConfig
    ): Promise<AxiosResponse> => {
      attempts += 1;
      if (attempts === 1) {
        const err = Object.assign(new Error("Service Unavailable"), {
          isAxiosError: true,
          config,
          response: {
            status: 503,
            statusText: "Service Unavailable",
            headers: new AxiosHeaders(),
            config,
            data: { statusCode: 503, message: "Ma'lumotlar bazasi uyg'onmoqda" },
          },
        });
        throw err;
      }

      return {
        status: 200,
        statusText: "OK",
        headers: new AxiosHeaders(),
        config,
        data: { access_token: "jwt.token.here", user: { email: "admin@kokand.uz", role: "admin" } },
      };
    };

    try {
      const cfg: Partial<RetryableAxiosRequestConfig> = {
        _retryDelaysMs: [0, 0],
      };
      const res = await axiosInstance.post(
        "/auth/login/admin",
        { email: "admin@kokand.uz", password: "Password123" },
        cfg
      );
      expect(res.status).toBe(200);
      expect(res.data.access_token).toBe("jwt.token.here");
      expect(attempts).toBe(2);
    } finally {
      axiosInstance.defaults.adapter = originalAdapter;
    }
  });

  it("does not retry 401 Unauthorized or non-idempotent POST /vacancies", async () => {
    let loginAttempts = 0;
    let createVacancyAttempts = 0;
    const originalAdapter = axiosInstance.defaults.adapter;

    axiosInstance.defaults.adapter = async (
      config: InternalAxiosRequestConfig
    ): Promise<AxiosResponse> => {
      if (config.url === "/auth/login/admin") {
        loginAttempts += 1;
        throw Object.assign(new Error("Unauthorized"), {
          isAxiosError: true,
          config,
          response: {
            status: 401,
            statusText: "Unauthorized",
            headers: new AxiosHeaders(),
            config,
            data: { message: "Invalid credentials" },
          },
        });
      }

      createVacancyAttempts += 1;
      throw Object.assign(new Error("Bad Gateway"), {
        isAxiosError: true,
        config,
        response: {
          status: 502,
          statusText: "Bad Gateway",
          headers: new AxiosHeaders(),
          config,
          data: {},
        },
      });
    };

    try {
      await expect(
        axiosInstance.post(
          "/auth/login/admin",
          { email: "admin@kokand.uz", password: "Wrong" },
          { _retryDelaysMs: [0, 0] } as Partial<RetryableAxiosRequestConfig>
        )
      ).rejects.toThrow();
      expect(loginAttempts).toBe(1);

      await expect(
        axiosInstance.post(
          "/vacancies",
          { title: "Dev", description: "Desc" },
          { _retryDelaysMs: [0, 0] } as Partial<RetryableAxiosRequestConfig>
        )
      ).rejects.toThrow();
      expect(createVacancyAttempts).toBe(1);
    } finally {
      axiosInstance.defaults.adapter = originalAdapter;
    }
  });

  it("stops retrying once retry budget is exhausted", () => {
    const config: RetryableAxiosRequestConfig = {
      method: "get",
      url: "/vacancies",
      headers: new AxiosHeaders(),
      _retryCount: 2,
      _retryDelaysMs: [10, 20],
    };
    const err = Object.assign(new Error("503"), {
      isAxiosError: true,
      config,
      response: { status: 503, statusText: "503", headers: new AxiosHeaders(), config, data: {} },
    });

    expect(shouldRetryColdStartRequest(err)).toBe(false);
  });

  it("does not retry ERR_CANCELED requests and does not trigger auth:logout on relative auth/login/admin 401", async () => {
    const config: RetryableAxiosRequestConfig = {
      method: "get",
      url: "/vacancies",
      headers: new AxiosHeaders(),
      _retryCount: 0,
      _retryDelaysMs: [10, 20],
    };
    const canceledErr = Object.assign(new Error("canceled"), {
      isAxiosError: true,
      code: "ERR_CANCELED",
      config,
    });
    expect(shouldRetryColdStartRequest(canceledErr)).toBe(false);

    const logoutListener = vi.fn();
    vi.stubGlobal("window", { dispatchEvent: logoutListener });
    const originalAdapter = axiosInstance.defaults.adapter;
    axiosInstance.defaults.adapter = async (reqConfig: InternalAxiosRequestConfig) => {
      throw Object.assign(new Error("Unauthorized"), {
        isAxiosError: true,
        config: reqConfig,
        response: {
          status: 401,
          statusText: "Unauthorized",
          headers: new AxiosHeaders(),
          config: reqConfig,
          data: { message: "Invalid credentials" },
        },
      });
    };

    try {
      await expect(
        axiosInstance.post("auth/login/admin", { email: "a@b.uz", password: "wrong" })
      ).rejects.toThrow();
      expect(logoutListener).not.toHaveBeenCalled();
    } finally {
      axiosInstance.defaults.adapter = originalAdapter;
    }
  });
});
