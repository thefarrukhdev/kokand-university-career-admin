import React from "react";

interface Props {
  onReset: () => void;
}

export const EmptyFilterState: React.FC<Props> = ({ onReset }) => {
  return (
    <div className="text-center py-12 px-4">
      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-2xl">
        🔍
      </div>
      <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">No applications match your criteria</h3>
      <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">
        Try adjusting your filters, searching for a different keyword, or resetting criteria.
      </p>
      <button
        onClick={onReset}
        className="mt-4 px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
      >
        Reset Filters
      </button>
    </div>
  );
};
