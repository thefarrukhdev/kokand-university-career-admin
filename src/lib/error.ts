import axios from "axios";

interface ApiErrorOptions {
  unauthorizedMessage?: string;
  notFoundMessage?: string;
}

const GENERIC_ENGLISH_5XX_RE =
  /^(?:internal server error|bad gateway|service unavailable|gateway timeout|error)$/i;

const WAKE_UP_MESSAGE =
  "Server yoki ma'lumotlar bazasi uyqu holatidan uyg'onmoqda. Bir necha soniyadan so'ng qayta urinib ko'ring.";

const SERVER_5XX_FALLBACK_MESSAGE =
  "Serverda vaqtinchalik nosozlik yuz berdi. Birozdan so'ng qayta urinib ko'ring.";

function extractBackendMessage(data: unknown): string | null {
  if (!data || typeof data !== "object" || data instanceof Blob) {
    return null;
  }

  const rawMessage = (data as { message?: unknown }).message;
  if (Array.isArray(rawMessage)) {
    const joined = rawMessage
      .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      .join(", ");
    return joined || null;
  }

  if (typeof rawMessage === "string" && rawMessage.trim().length > 0) {
    return rawMessage.trim();
  }

  return null;
}

/**
 * Extracts a user-friendly Uzbek error message from Axios / unknown errors.
 */
export function getApiErrorMessage(
  error: unknown,
  fallbackMessage: string,
  options?: ApiErrorOptions
): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      if (error.code === "ECONNABORTED" || /timeout/i.test(error.message)) {
        return "So'rov vaqti tugadi. Server uyg'onayotgan bo'lishi mumkin, qayta urinib ko'ring.";
      }
      return "Server bilan bog'lanib bo'lmadi. Internet aloqasini yoki server holatini tekshiring.";
    }

    const { status, data } = error.response;

    if (status === 429) {
      return "Juda ko'p urinish amalga oshirildi. Biroz kutib, qayta urinib ko'ring.";
    }

    if (status === 401) {
      return (
        options?.unauthorizedMessage ||
        "Sessiya muddati tugagan yoki kirish ma'lumotlari noto'g'ri."
      );
    }

    if (status === 403) {
      return "Sizda ushbu amalni bajarish uchun yetarli ruxsat yo'q.";
    }

    if (status === 404 && options?.notFoundMessage) {
      return options.notFoundMessage;
    }

    const backendMessage = extractBackendMessage(data);

    if (status === 404 && backendMessage && /^admin not found\.?$/i.test(backendMessage)) {
      return "Admin topilmadi.";
    }

    if (status === 409) {
      if (!backendMessage || /^resource already exists\.?$/i.test(backendMessage)) {
        return "Bunday ma'lumot allaqachon mavjud.";
      }
      if (/^email already exists\.?$/i.test(backendMessage)) {
        return "Bunday elektron pochta allaqachon mavjud.";
      }
      return backendMessage;
    }

    if (status === 502 || status === 503 || status === 504) {
      if (backendMessage && !GENERIC_ENGLISH_5XX_RE.test(backendMessage)) {
        return backendMessage;
      }
      return WAKE_UP_MESSAGE;
    }

    if (status >= 500) {
      if (backendMessage && !GENERIC_ENGLISH_5XX_RE.test(backendMessage)) {
        return backendMessage;
      }
      return SERVER_5XX_FALLBACK_MESSAGE;
    }

    if (backendMessage) {
      return backendMessage;
    }

    return fallbackMessage;
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    if (GENERIC_ENGLISH_5XX_RE.test(error.message.trim())) {
      return SERVER_5XX_FALLBACK_MESSAGE;
    }
    return error.message;
  }

  return fallbackMessage;
}
