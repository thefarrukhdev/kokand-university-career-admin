import React from "react";
import { ApplicationStatus } from "../types/career";

interface Props {
  status: ApplicationStatus;
  className?: string;
}

export const InterviewStatusBadge: React.FC<Props> = ({ status, className = "" }) => {
  const styles: Record<ApplicationStatus, { label: string; bg: string; dot: string }> = {
    applied: { label: "Applied", bg: "bg-blue-50 text-blue-700 border-blue-200", dot: "bg-blue-500" },
    screening: { label: "In Review", bg: "bg-amber-50 text-amber-700 border-amber-200", dot: "bg-amber-500" },
    interview: { label: "Interview", bg: "bg-purple-50 text-purple-700 border-purple-200", dot: "bg-purple-500" },
    offer: { label: "Offer Received", bg: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" },
    rejected: { label: "Declined", bg: "bg-rose-50 text-rose-700 border-rose-200", dot: "bg-rose-500" }
  };

  const item = styles[status] || styles.applied;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${item.bg} ${className}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${item.dot}`} />
      {item.label}
    </span>
  );
};
