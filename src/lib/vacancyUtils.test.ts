import { describe, it, expect } from "vitest";
import { resolveVacancyTitle } from "./vacancyUtils";

describe("resolveVacancyTitle", () => {
  const activeMap = new Map([["v1", "Backend Engineer"]]);
  const deletedMap = new Map([["v2", "Legacy Designer"]]);

  it("prefers embedded relation and marks deleted vacancies", () => {
    expect(
      resolveVacancyTitle(
        {
          fullName: "Ali",
          phone: "+998901234567",
          vacancy: { id: "v1", title: "Backend Engineer", is_deleted: false },
        },
        activeMap,
        deletedMap
      )
    ).toBe("Backend Engineer");

    expect(
      resolveVacancyTitle(
        {
          fullName: "Vali",
          phone: "+998901234567",
          vacancy: { id: "v2", title: "Legacy Designer", is_deleted: true },
        },
        activeMap,
        deletedMap
      )
    ).toBe("Legacy Designer (O'chirilgan)");
  });

  it("falls back to active/deleted maps using vacansy_id or Umumiy", () => {
    expect(
      resolveVacancyTitle(
        { fullName: "A", phone: "1", vacansy_id: "v1" },
        activeMap,
        deletedMap
      )
    ).toBe("Backend Engineer");

    expect(
      resolveVacancyTitle(
        { fullName: "B", phone: "2", vacancy_id: "v2" },
        activeMap,
        deletedMap
      )
    ).toBe("Legacy Designer (O'chirilgan)");

    expect(
      resolveVacancyTitle({ fullName: "C", phone: "3" }, activeMap, deletedMap)
    ).toBe("Umumiy");
  });
});
