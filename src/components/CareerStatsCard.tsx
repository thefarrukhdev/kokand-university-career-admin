import React from "react";

interface Props {
  title: string;
  value: string | number;
  change?: string;
  isPositive?: boolean;
  icon?: React.ReactNode;
}

export const CareerStatsCard: React.FC<Props> = ({
  title,
  value,
  change,
  isPositive = true,
  icon
}) => {
  return (
    <div className="p-5 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm">
      <div className="flex justify-between items-center mb-3">
        <span className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</span>
        {icon && <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-700/50 text-gray-600 dark:text-gray-300">{icon}</div>}
      </div>
      <div className="flex items-baseline justify-between">
        <span className="text-2xl font-bold tracking-tight text-gray-900 dark:text-gray-100">{value}</span>
        {change && (
          <span className={`text-xs font-semibold ${isPositive ? "text-emerald-600" : "text-rose-600"}`}>
            {isPositive ? "↑" : "↓"} {change}
          </span>
        )}
      </div>
    </div>
  );
};
