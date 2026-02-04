"use client";

import { Button } from "@/components/ui/button";

//Displays the list of actions taken with toggle between current round and full history.
 
interface CenterPanelActionsTakenProps {
  actionsTaken: string[];
  filteredActions: string[];
  showFullHistory: boolean;
  onToggleHistory: () => void;
}

export default function CenterPanelActionsTaken({
  actionsTaken,
  filteredActions,
  showFullHistory,
  onToggleHistory,
}: CenterPanelActionsTakenProps) {
  if (actionsTaken.length === 0) return null;

  return (
    <div className="mb-6 w-full max-w-none">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white">Actions Taken</h3>
        <Button
          variant="outline"
          size="sm"
          onClick={onToggleHistory}
          className="text-xs px-3 py-1 h-auto border-gray-300 dark:border-gray-600"
        >
          {showFullHistory ? "Show Current Round" : "Show All History"}
        </Button>
      </div>
      <div className="bg-white dark:bg-gray-900 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 w-full max-w-none">
        <ul className="list-disc list-outside pl-[1.0rem] text-sm text-gray-700 dark:text-gray-300 space-y-1">
          {filteredActions.map((action, idx) => (
            <li
              key={idx}
              className="text-indent-[-1.0rem] pl-[1.0rem] py-1"
              style={{ whiteSpace: "pre-line" }}
            >
              {action}
            </li>
          ))}
        </ul>
        {!showFullHistory && actionsTaken.length > 0 && (
          <p className="text-xs text-gray-500 mt-3 italic border-t border-gray-100 dark:border-gray-700 pt-2">
            Showing current round actions only. Click &quot;Show All History&quot; to see all rounds.
          </p>
        )}
      </div>
    </div>
  );
}
