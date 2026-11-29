import { describe, it, expect } from "vitest";
import { formatDateUz, UZ_SHORT_MONTHS } from "./date";

describe("formatDateUz", () => {
  it("returns em-dash for null, undefined, empty, whitespace, or invalid dates", () => {
    expect(formatDateUz()).toBe("—");
    expect(formatDateUz(null)).toBe("—");
    expect(formatDateUz(undefined)).toBe("—");
    expect(formatDateUz("")).toBe("—");
    expect(formatDateUz("   ")).toBe("—");
    expect(formatDateUz("not-a-date")).toBe("—");
    expect(formatDateUz(new Date("invalid"))).toBe("—");
  });

  it("formats Date instances and ISO strings as DD.MM.YYYY in local time by default", () => {
    expect(formatDateUz(new Date(2026, 10, 29, 14, 30))).toBe("29.11.2026");
    expect(formatDateUz(new Date(2026, 0, 5, 8, 4))).toBe("05.01.2026");

    const localDate = new Date(2026, 2, 7, 12, 15);
    expect(formatDateUz(localDate.toISOString())).toBe("07.03.2026");
  });

  it("formats with local time as DD.MM.YYYY HH:mm when withTime is true", () => {
    expect(formatDateUz(new Date(2026, 0, 5, 9, 7), { withTime: true })).toBe(
      "05.01.2026 09:07"
    );
    expect(formatDateUz(new Date(2026, 11, 31, 0, 0), { withTime: true })).toBe(
      "31.12.2026 00:00"
    );
    expect(formatDateUz(new Date(2026, 10, 29, 23, 59), { withTime: true })).toBe(
      "29.11.2026 23:59"
    );
  });

  it("formats all 12 months with Uzbek Latin short month names when shortMonth is true", () => {
    const expectedMonths = [
      "Yan",
      "Fev",
      "Mar",
      "Apr",
      "May",
      "Iyun",
      "Iyul",
      "Avg",
      "Sen",
      "Okt",
      "Noy",
      "Dek",
    ];

    expect(UZ_SHORT_MONTHS).toEqual(expectedMonths);

    expectedMonths.forEach((monthName, monthIndex) => {
      const date = new Date(2026, monthIndex, 4, 10, 20);
      expect(formatDateUz(date, { shortMonth: true })).toBe(`04 ${monthName}`);
    });
  });

  it("supports combining shortMonth and withTime", () => {
    expect(
      formatDateUz(new Date(2026, 5, 15, 7, 5), {
        shortMonth: true,
        withTime: true,
      })
    ).toBe("15 Iyun 07:05");
  });
});
