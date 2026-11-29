export const UZ_SHORT_MONTHS = [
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
] as const;

export interface FormatDateUzOptions {
  withTime?: boolean;
  shortMonth?: boolean;
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Formats a date deterministically in local time using Uzbek Latin conventions
 * without relying on inconsistent browser `Intl` / ICU `"uz-UZ"` builds.
 */
export function formatDateUz(
  value?: string | Date | null,
  options?: FormatDateUzOptions
): string {
  if (value === null || value === undefined) {
    return "—";
  }

  if (typeof value === "string" && value.trim().length === 0) {
    return "—";
  }

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  const day = pad2(date.getDate());
  const monthIndex = date.getMonth();
  const year = String(date.getFullYear()).padStart(4, "0");

  const baseDate = options?.shortMonth
    ? `${day} ${UZ_SHORT_MONTHS[monthIndex]}`
    : `${day}.${pad2(monthIndex + 1)}.${year}`;

  if (options?.withTime) {
    return `${baseDate} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  }

  return baseDate;
}
