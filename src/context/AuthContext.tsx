import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import axios from "axios";
import { API_BASE_URL } from "@/services/axiosInstance";

export type UserRole = "admin" | "super_admin";

export interface AuthUser {
  id?: string;
  email: string;
  name?: string;
  role: UserRole;
}

interface AuthContextType {
  token: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = "admin_token";
const USER_KEY = "admin_user";

function clearAuthStorage(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function decodeJwt(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3 || !parts[1]) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const jsonPayload = decodeURIComponent(
      atob(padded)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    const parsed: unknown = JSON.parse(jsonPayload);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

function parseRole(value: unknown): UserRole | null {
  if (value === "super_admin" || value === "admin") {
    return value;
  }
  return null;
}

function isJwtUnexpired(jwt: Record<string, unknown> | null): jwt is Record<string, unknown> {
  return jwt !== null && typeof jwt.exp === "number" && jwt.exp * 1000 > Date.now();
}

function readOptionalName(raw: unknown): string | undefined {
  return typeof raw === "string" && raw.trim().length > 0 ? raw.trim() : undefined;
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(() => {
    clearAuthStorage();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const storedToken = localStorage.getItem(TOKEN_KEY);
    const storedUserRaw = localStorage.getItem(USER_KEY);

    if (!storedToken) {
      clearAuthStorage();
      setIsLoading(false);
    } else {
      const jwt = decodeJwt(storedToken);
      const validJwt = isJwtUnexpired(jwt);
      const jwtRole = parseRole(jwt?.role);
      const jwtEmail = typeof jwt?.email === "string" ? jwt.email.trim() : "";

      if (!validJwt || !jwtRole || !jwtEmail) {
        clearAuthStorage();
        setToken(null);
        setUser(null);
      } else {
        let storedName: string | undefined;
        if (storedUserRaw) {
          try {
            const parsedStored = JSON.parse(storedUserRaw) as Record<string, unknown>;
            storedName = readOptionalName(parsedStored?.name);
          } catch {
            storedName = undefined;
          }
        }

        const resolvedUser: AuthUser = {
          id: typeof jwt.id === "string" ? jwt.id : undefined,
          email: jwtEmail,
          name:
            storedName ||
            readOptionalName(jwt.name) ||
            readOptionalName(jwt.fullname) ||
            jwtEmail.split("@")[0],
          role: jwtRole,
        };

        localStorage.setItem(USER_KEY, JSON.stringify(resolvedUser));
        setToken(storedToken);
        setUser(resolvedUser);
      }
      setIsLoading(false);
    }

    const handleForceLogout = () => {
      logout();
    };

    window.addEventListener("auth:logout", handleForceLogout);
    return () => {
      window.removeEventListener("auth:logout", handleForceLogout);
    };
  }, [logout]);

  const login = async (email: string, password: string) => {
    const response = await axios.post(`${API_BASE_URL}/auth/login/admin`, {
      email: email.trim(),
      password,
    });
    const { access_token, user: resUser } = (response.data ?? {}) as {
      access_token?: unknown;
      user?: Record<string, unknown>;
    };

    if (typeof access_token !== "string" || access_token.length === 0) {
      throw new Error("Kirish tokeni olinmadi.");
    }

    const jwt = decodeJwt(access_token);
    if (!isJwtUnexpired(jwt)) {
      throw new Error("Olingan token yaroqsiz yoki muddati o'tgan.");
    }

    const resolvedRole = parseRole(resUser?.role) ?? parseRole(jwt.role);
    const resolvedEmail =
      (typeof resUser?.email === "string" && resUser.email.trim()) ||
      (typeof jwt.email === "string" && jwt.email.trim()) ||
      "";

    if (!resolvedRole || !resolvedEmail) {
      throw new Error("Foydalanuvchi roli yoki emaili aniqlanmadi.");
    }

    const resolvedId =
      (typeof resUser?.id === "string" && resUser.id) ||
      (typeof jwt.id === "string" && jwt.id) ||
      undefined;

    const resolvedName =
      readOptionalName(resUser?.name) ||
      readOptionalName(resUser?.fullname) ||
      readOptionalName(jwt.name) ||
      readOptionalName(jwt.fullname) ||
      resolvedEmail.split("@")[0];

    const resolvedUser: AuthUser = {
      id: resolvedId,
      email: resolvedEmail,
      name: resolvedName,
      role: resolvedRole,
    };

    localStorage.setItem(TOKEN_KEY, access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(resolvedUser));
    setToken(access_token);
    setUser(resolvedUser);
  };

  const isSuperAdmin = user?.role === "super_admin";

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: !!token && !!user,
        isSuperAdmin,
        login,
        logout,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
