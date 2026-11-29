import { useCallback, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

const DEFAULT_SEARCH_KEY = "q";
const DEFAULT_PAGE_KEY = "page";

export interface UseListQueryParamsOptions {
  searchKey?: string;
  pageKey?: string;
}

export interface ListSearchParamKeys {
  searchKey?: string;
  pageKey?: string;
}

export interface PaginatedResult<T> {
  page: number;
  totalItems: number;
  totalPages: number;
  startIndex: number;
  paginatedItems: T[];
}

function normalizePage(page: number | undefined): number {
  if (typeof page !== "number" || !Number.isFinite(page)) {
    return 1;
  }
  const floored = Math.floor(page);
  return floored >= 1 && Number.isSafeInteger(floored) ? floored : 1;
}

/**
 * Parses the search term from URLSearchParams, treating blank values as empty.
 */
export function parseSearchParam(
  searchParams: URLSearchParams,
  searchKey = DEFAULT_SEARCH_KEY
): string {
  const raw = searchParams.get(searchKey);
  if (!raw || raw.trim().length === 0) {
    return "";
  }
  return raw;
}

/**
 * Parses a 1-based positive integer page parameter from the URL.
 * Invalid, zero, negative, or non-integer values safely fall back to 1.
 */
export function parsePageParam(value: string | null): number {
  if (!value) return 1;
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return 1;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return 1;
  }
  return parsed;
}

/**
 * Clamps a 1-based page number to `[1, Math.max(1, totalPages)]`.
 */
export function clampPage(page: number, totalPages: number): number {
  const safeTotal =
    Number.isFinite(totalPages) && totalPages >= 1 ? Math.floor(totalPages) : 1;
  const safePage = normalizePage(page);
  return Math.min(safePage, safeTotal);
}

/**
 * Produces an updated `URLSearchParams` copy while preserving unrelated parameters,
 * omitting `q` when blank, omitting `page` when `1`, and resetting `page` to `1`
 * whenever `q` is updated without an explicit `page` override.
 */
export function buildListSearchParams(
  current: URLSearchParams,
  updates: { q?: string; page?: number },
  keys?: ListSearchParamKeys
): URLSearchParams {
  const searchKey = keys?.searchKey ?? DEFAULT_SEARCH_KEY;
  const pageKey = keys?.pageKey ?? DEFAULT_PAGE_KEY;
  const next = new URLSearchParams(current);

  if ("q" in updates) {
    const value = updates.q ?? "";
    if (value.trim().length === 0) {
      next.delete(searchKey);
    } else {
      next.set(searchKey, value);
    }

    if (!("page" in updates)) {
      next.delete(pageKey);
    }
  }

  if ("page" in updates) {
    const normalized = normalizePage(updates.page);
    if (normalized <= 1) {
      next.delete(pageKey);
    } else {
      next.set(pageKey, String(normalized));
    }
  }

  return next;
}

/**
 * Slices an item list for a 1-based page and safely clamps out-of-range pages.
 */
export function paginateItems<T>(
  items: readonly T[],
  page: number,
  pageSize: number
): PaginatedResult<T> {
  const safePageSize =
    Number.isFinite(pageSize) && pageSize >= 1 ? Math.floor(pageSize) : 1;
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const currentPage = clampPage(page, totalPages);
  const startIndex = (currentPage - 1) * safePageSize;
  const paginatedItems = items.slice(startIndex, startIndex + safePageSize);

  return {
    page: currentPage,
    totalItems,
    totalPages,
    startIndex,
    paginatedItems,
  };
}

/**
 * Syncs list search term (`q`) and 1-based pagination (`page`) with URL query parameters.
 */
export function useListQueryParams(options?: UseListQueryParamsOptions) {
  const searchKey = options?.searchKey ?? DEFAULT_SEARCH_KEY;
  const pageKey = options?.pageKey ?? DEFAULT_PAGE_KEY;
  const [searchParams, setSearchParams] = useSearchParams();

  const search = parseSearchParam(searchParams, searchKey);
  const page = parsePageParam(searchParams.get(pageKey));

  const setSearch = useCallback(
    (nextSearch: string) => {
      setSearchParams(
        (prev) => {
          const next = buildListSearchParams(
            prev,
            { q: nextSearch, page: 1 },
            { searchKey, pageKey }
          );
          return next.toString() === prev.toString() ? prev : next;
        },
        { replace: true }
      );
    },
    [setSearchParams, searchKey, pageKey]
  );

  const setPage = useCallback(
    (
      nextPage: number | ((prevPage: number) => number),
      navOptions?: { replace?: boolean }
    ) => {
      setSearchParams(
        (prev) => {
          const current = parsePageParam(prev.get(pageKey));
          const resolved =
            typeof nextPage === "function" ? nextPage(current) : nextPage;
          const next = buildListSearchParams(
            prev,
            { page: resolved },
            { searchKey, pageKey }
          );
          return next.toString() === prev.toString() ? prev : next;
        },
        { replace: navOptions?.replace ?? false }
      );
    },
    [setSearchParams, searchKey, pageKey]
  );

  return {
    search,
    page,
    setSearch,
    setPage,
  };
}

/**
 * Paginates items and syncs clamped page bounds back to URL state once data is ready.
 */
export function useClampedPagination<T>(
  items: readonly T[],
  options: {
    page: number;
    pageSize: number;
    setPage: (nextPage: number, navOptions?: { replace?: boolean }) => void;
    ready?: boolean;
  }
): PaginatedResult<T> {
  const { page, pageSize, setPage, ready = true } = options;

  const result = useMemo(
    () => paginateItems(items, page, pageSize),
    [items, page, pageSize]
  );

  useEffect(() => {
    if (ready && page > result.totalPages) {
      setPage(result.totalPages, { replace: true });
    }
  }, [ready, page, result.totalPages, setPage]);

  return result;
}
