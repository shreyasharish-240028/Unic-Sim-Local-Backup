"use client";

// Displays tokens remaining and active subscription info.
 
export interface ActiveSubscription {
  active: boolean;
  start_round: number;
  duration_rounds: number;
  signals_per_round: number;
  remaining_rounds: number;
  signals_used_this_round: number;
}

interface LeftPanelTokensDisplayProps {
  tokensRemaining: number;
  isExperiment?: boolean;
  isSub?: boolean;
  activeSubscription?: ActiveSubscription | null;
}

export default function LeftPanelTokensDisplay({
  tokensRemaining,
  isExperiment = false,
  isSub = false,
  activeSubscription = null,
}: LeftPanelTokensDisplayProps) {
  const coveredSlots = activeSubscription
    ? activeSubscription.signals_per_round - activeSubscription.signals_used_this_round
    : 0;


  const displayedRemainingRounds = activeSubscription
    ? Math.max(0, activeSubscription.remaining_rounds - (coveredSlots === 0 ? 1 : 0))
    : 0;

  return (
    <div className="bg-gray-100 dark:bg-gray-800 mt-12 rounded-lg p-4 space-y-2">
      <div className="flex justify-between items-center">
        <span className="text-gray-700 dark:text-gray-300">Tokens Remaining:</span>
        <span className="font-semibold text-black dark:text-white">{tokensRemaining.toFixed(2)}</span>
      </div>

      {isExperiment && isSub && activeSubscription && (
        <div className="space-y-2 pt-2 border-t border-gray-200 dark:border-gray-700">
          <div className="flex justify-between items-center">
            <span className="text-gray-700 dark:text-gray-300 text-sm">Active subscription:</span>
            <span className="font-semibold text-black dark:text-white text-sm text-right">
              {activeSubscription.signals_per_round} signals/round x {activeSubscription.duration_rounds} rounds
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-700 dark:text-gray-300 text-sm">Remaining rounds:</span>
            <span className="font-semibold text-black dark:text-white">{displayedRemainingRounds}</span>
          </div>
          {activeSubscription.signals_per_round !== 2 && (
            <div className="flex justify-between items-center">
              <span className="text-gray-700 dark:text-gray-300 text-sm">Slots this round:</span>
              <span className="font-semibold text-black dark:text-white">{activeSubscription.signals_per_round}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}