export type ApplicationStatus =
  | "applied"
  | "screening"
  | "interview"
  | "offer"
  | "rejected";

export interface StudentApplication {
  id: string;
  studentId: string;
  fullName: string;
  faculty: string;
  graduationYear: number;
  companyName: string;
  position: string;
  status: ApplicationStatus;
  appliedDate: string;
  interviewDate?: string;
}

export interface CareerMetrics {
  totalStudents: number;
  activeApplications: number;
  offersReceived: number;
  placementRate: number;
}
