import type { Subscription } from "@/services/subscriptionService";

/**
 * Resolves a human-readable vacancy title for a subscription, preferring
 * the embedded `sub.vacancy` relation and falling back to active and deleted
 * vacancy lookup maps.
 */
export function resolveVacancyTitle(
  sub: Subscription,
  vacanciesMap: Map<string, string>,
  deletedVacanciesMap: Map<string, string>
): string {
  const vacId = sub.vacansy_id || sub.vacancy_id || sub.vacancy?.id;
  const idKey = vacId ? String(vacId) : "";

  if (sub.vacancy?.title) {
    const isDeleted =
      sub.vacancy.is_deleted === true ||
      (idKey !== "" && !vacanciesMap.has(idKey) && deletedVacanciesMap.has(idKey));
    return isDeleted ? `${sub.vacancy.title} (O'chirilgan)` : sub.vacancy.title;
  }

  if (idKey) {
    const activeTitle = vacanciesMap.get(idKey);
    if (activeTitle) return activeTitle;

    const deletedTitle = deletedVacanciesMap.get(idKey);
    if (deletedTitle) return `${deletedTitle} (O'chirilgan)`;
  }

  return "Umumiy";
}
