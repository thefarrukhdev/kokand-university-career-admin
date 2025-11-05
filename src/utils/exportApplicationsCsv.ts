import { StudentApplication } from "../types/career";

export function exportApplicationsCsv(applications: StudentApplication[]): void {
  const headers = ["ID", "Full Name", "Faculty", "Graduation Year", "Company", "Position", "Status", "Applied Date"];
  const rows = applications.map((app) => [
    app.id,
    `"${app.fullName.replace(/"/g, '""')}"`,
    `"${app.faculty.replace(/"/g, '""')}"`,
    app.graduationYear,
    `"${app.companyName.replace(/"/g, '""')}"`,
    `"${app.position.replace(/"/g, '""')}"`,
    app.status,
    app.appliedDate
  ]);

  const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `ku_career_applications_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
}
