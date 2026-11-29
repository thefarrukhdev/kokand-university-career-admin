import { describe, it, expect } from "vitest";
import {
  buildListSearchParams,
  clampPage,
  paginateItems,
  parsePageParam,
  parseSearchParam,
} from "./useListQueryParams";

describe("parseSearchParam", () => {
  it("returns empty string when missing or blank and preserves valid queries", () => {
    expect(parseSearchParam(new URLSearchParams())).toBe("");
    expect(parseSearchParam(new URLSearchParams("q="))).toBe("");
    expect(parseSearchParam(new URLSearchParams("q=%20%20"))).toBe("");
    expect(parseSearchParam(new URLSearchParams("q=dasturchi"))).toBe("dasturchi");
    expect(parseSearchParam(new URLSearchParams("q=web%20"))).toBe("web ");
    expect(parseSearchParam(new URLSearchParams("search=hello"), "search")).toBe(
      "hello"
    );
  });
});

describe("parsePageParam", () => {
  it("parses valid positive integer page values", () => {
    expect(parsePageParam("1")).toBe(1);
    expect(parsePageParam("4")).toBe(4);
    expect(parsePageParam(" 12 ")).toBe(12);
  });

  it("falls back to 1 for invalid, zero, negative, or non-integer values", () => {
    expect(parsePageParam(null)).toBe(1);
    expect(parsePageParam("")).toBe(1);
    expect(parsePageParam("0")).toBe(1);
    expect(parsePageParam("-3")).toBe(1);
    expect(parsePageParam("abc")).toBe(1);
    expect(parsePageParam("2.5")).toBe(1);
    expect(parsePageParam("999999999999999999999999")).toBe(1);
  });
});

describe("clampPage", () => {
  it("clamps page numbers safely within [1, totalPages]", () => {
    expect(clampPage(2, 5)).toBe(2);
    expect(clampPage(7, 3)).toBe(3);
    expect(clampPage(0, 3)).toBe(1);
    expect(clampPage(-2, 3)).toBe(1);
    expect(clampPage(3, 0)).toBe(1);
    expect(clampPage(Number.NaN, 4)).toBe(1);
  });
});

describe("buildListSearchParams", () => {
  it("omits q when empty/blank, omits page when 1, and resets page on search change", () => {
    const initial = new URLSearchParams("q=frontend&page=3&view=table");

    const updatedSearch = buildListSearchParams(initial, { q: "backend" });
    expect(updatedSearch.get("q")).toBe("backend");
    expect(updatedSearch.has("page")).toBe(false);
    expect(updatedSearch.get("view")).toBe("table");

    const clearedSearch = buildListSearchParams(initial, { q: "   " });
    expect(clearedSearch.has("q")).toBe(false);
    expect(clearedSearch.has("page")).toBe(false);
    expect(clearedSearch.get("view")).toBe("table");
  });

  it("updates page while preserving q and omitting page=1", () => {
    const initial = new URLSearchParams("q=muhandis&page=2");

    const page3 = buildListSearchParams(initial, { page: 3 });
    expect(page3.toString()).toBe("q=muhandis&page=3");

    const page1 = buildListSearchParams(page3, { page: 1 });
    expect(page1.toString()).toBe("q=muhandis");

    const invalidPage = buildListSearchParams(page3, { page: 0 });
    expect(invalidPage.toString()).toBe("q=muhandis");
  });

  it("supports custom param keys", () => {
    const next = buildListSearchParams(
      new URLSearchParams("p=4"),
      { q: "math", page: 2 },
      { searchKey: "query", pageKey: "p" }
    );
    expect(next.toString()).toBe("p=2&query=math");
  });
});

describe("paginateItems", () => {
  const items = Array.from({ length: 23 }, (_, i) => i + 1);

  it("returns correct slice, startIndex, and totalPages", () => {
    const page2 = paginateItems(items, 2, 10);
    expect(page2.page).toBe(2);
    expect(page2.totalItems).toBe(23);
    expect(page2.totalPages).toBe(3);
    expect(page2.startIndex).toBe(10);
    expect(page2.paginatedItems).toEqual([
      11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
    ]);
  });

  it("clamps safely when page exceeds totalPages after shrinking", () => {
    const shrunk = paginateItems(items.slice(0, 5), 4, 10);
    expect(shrunk.page).toBe(1);
    expect(shrunk.totalPages).toBe(1);
    expect(shrunk.startIndex).toBe(0);
    expect(shrunk.paginatedItems).toEqual([1, 2, 3, 4, 5]);
  });

  it("handles empty arrays gracefully", () => {
    const empty = paginateItems([], 3, 10);
    expect(empty.page).toBe(1);
    expect(empty.totalItems).toBe(0);
    expect(empty.totalPages).toBe(1);
    expect(empty.startIndex).toBe(0);
    expect(empty.paginatedItems).toEqual([]);
  });
});
