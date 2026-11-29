import { describe, it, expect } from "vitest";
import { AxiosError, AxiosHeaders } from "axios";
import { getApiErrorMessage } from "./error";

function makeAxiosError(
  status?: number,
  data?: unknown,
  code?: string,
  message = "Request failed"
): AxiosError {
  const headers = new AxiosHeaders();
  const config = { headers };
  const err = new AxiosError(message, code, config);
  if (status !== undefined) {
    err.response = {
      status,
      statusText: String(status),
      headers,
      config,
      data,
    };
  }
  return err;
}

describe("getApiErrorMessage", () => {
  it("translates 502/503/504 wake-up errors into Uzbek and surfaces backend Uzbek 503 messages", () => {
    const html502 = makeAxiosError(502, "<html>502 Bad Gateway</html>");
    expect(getApiErrorMessage(html502, "Fallback")).toContain("uyg'onmoqda");

    const raw503 = makeAxiosError(503, { message: "Service Unavailable" });
    expect(getApiErrorMessage(raw503, "Fallback")).toContain("uyg'onmoqda");

    const uz503 = makeAxiosError(503, {
      message: "Ma'lumotlar bazasi uyg'onmoqda, biroz kuting.",
    });
    expect(getApiErrorMessage(uz503, "Fallback")).toBe(
      "Ma'lumotlar bazasi uyg'onmoqda, biroz kuting."
    );
  });

  it("masks raw English 'Internal server error' on 500 with friendly Uzbek message", () => {
    const raw500 = makeAxiosError(500, { message: "Internal server error" });
    const msg = getApiErrorMessage(raw500, "Fallback");
    expect(msg).not.toContain("Internal server error");
    expect(msg).toContain("Serverda vaqtinchalik nosozlik");
  });

  it("handles timeout (ECONNABORTED), network loss, 401, 403, 404, 409, and 429 cleanly", () => {
    const timeoutErr = makeAxiosError(undefined, undefined, "ECONNABORTED", "timeout of 20000ms exceeded");
    expect(getApiErrorMessage(timeoutErr, "Fallback")).toContain("So'rov vaqti tugadi");

    const netErr = makeAxiosError(undefined, undefined, "ERR_NETWORK", "Network Error");
    expect(getApiErrorMessage(netErr, "Fallback")).toContain("bog'lanib bo'lmadi");

    expect(
      getApiErrorMessage(makeAxiosError(401, { message: "Invalid credentials" }), "Fallback", {
        unauthorizedMessage: "Elektron pochta yoki parol noto'g'ri.",
      })
    ).toBe("Elektron pochta yoki parol noto'g'ri.");

    expect(getApiErrorMessage(makeAxiosError(403), "Fallback")).toContain("ruxsat yo'q");

    expect(
      getApiErrorMessage(makeAxiosError(404), "Fallback", {
        notFoundMessage: "Topilmadi (404)",
      })
    ).toBe("Topilmadi (404)");

    expect(
      getApiErrorMessage(makeAxiosError(404, { message: "Admin not found" }), "Fallback")
    ).toBe("Admin topilmadi.");

    expect(
      getApiErrorMessage(
        makeAxiosError(404, { message: "Admin not found" }),
        "Fallback",
        { notFoundMessage: "Maxsus 404 xabari" }
      )
    ).toBe("Maxsus 404 xabari");

    expect(
      getApiErrorMessage(makeAxiosError(409, { message: "Resource already exists" }), "Fallback")
    ).toBe("Bunday ma'lumot allaqachon mavjud.");

    expect(
      getApiErrorMessage(makeAxiosError(409, { message: "Email already exists" }), "Fallback")
    ).toBe("Bunday elektron pochta allaqachon mavjud.");

    expect(
      getApiErrorMessage(makeAxiosError(409, { message: "email already exists." }), "Fallback")
    ).toBe("Bunday elektron pochta allaqachon mavjud.");

    expect(getApiErrorMessage(makeAxiosError(429), "Fallback")).toContain("Juda ko'p urinish");
  });

  it("joins validation array messages on 400 and masks generic Error('Internal server error')", () => {
    const validationErr = makeAxiosError(400, {
      message: ["Email noto'g'ri", "Parol kamida 6 ta belgi"],
    });
    expect(getApiErrorMessage(validationErr, "Fallback")).toBe(
      "Email noto'g'ri, Parol kamida 6 ta belgi"
    );

    expect(getApiErrorMessage(new Error("Internal server error"), "Fallback")).toContain(
      "Serverda vaqtinchalik nosozlik"
    );
  });
});
