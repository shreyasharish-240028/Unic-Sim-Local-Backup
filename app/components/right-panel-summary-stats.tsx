"use client";

 // Displays tokens remaining, subscription info, rounds, and revenue.
 
interface ActiveSubscription {
  active: boolean;
  start_round: number;
  duration_rounds: number;
  signals_per_round: number;
  remaining_rounds: number;
  signals_used_this_round: number;
}

interface RightPanelSummaryStatsProps {
  tokensRemaining: number;
  subscriptionTokens: number;
  currentRound: number;
  totalRounds: number;
  totalRevenue: number;
  planType: number;
  activeSubscription?: ActiveSubscription | null;
}

export default function RightPanelSummaryStats({
  tokensRemaining,
  subscriptionTokens,
  currentRound,
  totalRounds,
  totalRevenue,
  planType,
  activeSubscription,
}: RightPanelSummaryStatsProps) {

  const coveredSlots = activeSubscription
    ? activeSubscription.signals_per_round - activeSubscription.signals_used_this_round
    : 0;
  const displayedRemainingRounds = activeSubscription
    ? Math.max(0, activeSubscription.remaining_rounds - (coveredSlots === 0 ? 1 : 0))
    : 0;

  return (
    <div className="mb-6 space-y-2 text-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-900 p-4 rounded-lg shadow-sm">
      <p>
        <strong>Tokens remaining:</strong> {tokensRemaining.toFixed(2)}
      </p>
      {planType === 0 && activeSubscription && (
        <>
          <p>
            <strong>Active subscription:</strong> {activeSubscription.signals_per_round} signals/round x{" "}
            {activeSubscription.duration_rounds} rounds
          </p>
          <p>
            <strong>Remaining covered rounds:</strong> {displayedRemainingRounds}
          </p>
        </>
      )}
      {planType === 0 && !activeSubscription && (
        <p>
          <strong>Subscription Tokens:</strong> {subscriptionTokens.toFixed(2)}
        </p>
      )}
      <p>
        <strong>Rounds:</strong> {currentRound} / {totalRounds}
      </p>
      <p>
        <strong>Revenue:</strong> {totalRevenue.toFixed(2)}
      </p>
    </div>
  );
}