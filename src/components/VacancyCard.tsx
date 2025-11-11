import React from "react";

interface Props {
  title: string;
  company: string;
  location: string;
  deadline: string;
  positions: number;
}

export const VacancyCard: React.FC<Props> = ({
  title,
  company,
  location,
  deadline,
  positions
}) => {
  return (
    <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:border-blue-500 transition-colors">
      <div className="flex justify-between items-start">
        <div>
          <h4 className="font-semibold text-gray-900 dark:text-gray-100">{title}</h4>
          <p className="text-sm text-gray-500">{company} • {location}</p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 bg-blue-50 text-blue-600 rounded-full">
          {positions} openings
        </span>
      </div>
      <div className="mt-3 text-xs text-gray-400">
        Deadline: {deadline}
      </div>
    </div>
  );
};
