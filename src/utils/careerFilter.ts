import { StudentApplication, ApplicationStatus } from "../types/career";

export interface FilterCriteria {
  searchQuery?: string;
  faculty?: string;
  status?: ApplicationStatus;
  graduationYear?: number;
}

export function filterApplications(
  applications: StudentApplication[],
  criteria: FilterCriteria
): StudentApplication[] {
  return applications.filter((app) => {
    if (criteria.searchQuery) {
      const q = criteria.searchQuery.toLowerCase();
      const matchesName = app.fullName.toLowerCase().includes(q);
      const matchesCompany = app.companyName.toLowerCase().includes(q);
      const matchesPosition = app.position.toLowerCase().includes(q);
      if (!matchesName && !matchesCompany && !matchesPosition) return false;
    }

    if (criteria.faculty && app.faculty !== criteria.faculty) {
      return false;
    }

    if (criteria.status && app.status !== criteria.status) {
      return false;
    }

    if (criteria.graduationYear && app.graduationYear !== criteria.graduationYear) {
      return false;
    }

    return true;
  });
}
