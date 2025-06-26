"use client";

import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useRouter } from "next/navigation";

interface Signal {
  signal_type: string;
  low: number;
  high: number;
  cost: number;
}

interface Launch {
  market: string;
  price: number;
  quality: number;
  revenue: number;
  cost: number;
  profit: number;
  market_share: number;
  timestamp: string;
}

interface RightPanelProps {
  userId: number;
  tokensRemaining: number;
  subscriptionTokens: number;
  currentRound: number;
  totalRounds: number;
  signals: Signal[];
  launch?: Launch | null;
  onNextRound: () => void;
  canProceed: boolean;
  hasLaunched: boolean;
  actionsTaken: string[];
  summaryRoute?: string;
}

export default function RightPanel({
  userId,
  tokensRemaining,
  subscriptionTokens,
  currentRound,
  totalRounds,
  signals,
  launch,
  onNextRound,
  canProceed,
  hasLaunched,
  actionsTaken,
  summaryRoute = "/sandbox-summary",
}: RightPanelProps) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  
  const isFinalRound = currentRound === totalRounds;
  const isEvenUserId = userId % 2 === 0;

  const handleFinishSimulation = async () => {
    setIsLoading(true);
    try {
      // Navigate to the summary page
      router.push(summaryRoute);
    } catch (error) {
      console.error('Error navigating to summary:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="p-4 w-full md:w-1/3">
      <h2 className="text-xl font-semibold mb-4">Round {currentRound} Summary</h2>

      <div className="mb-4 space-y-1 text-sm text-gray-700 dark:text-white">
        <p><strong>Tokens Remaining:</strong> {tokensRemaining}</p>
        {isEvenUserId && (
          <p><strong>Subscription Tokens:</strong> {subscriptionTokens}</p>
        )}
        <p><strong>Rounds:</strong> {currentRound} / {totalRounds}</p>
      </div>

      {/* <div className="mb-6">
        <h3 className="text-sm font-medium mb-2">Launch Summary</h3>
        {launch ? (
          <div className="text-sm text-gray-700 space-y-1">
            <p><strong>Market:</strong> {launch.market}</p>
            <p><strong>Price:</strong> {launch.price}</p>
            <p><strong>Quality:</strong> {launch.quality}</p>
            <p><strong>Revenue:</strong> {launch.revenue.toFixed(2)}</p>
            <p><strong>Cost:</strong> {launch.cost.toFixed(2)}</p>
            <p><strong>Profit:</strong> {launch.profit.toFixed(2)}</p>
            <p><strong>Market Share:</strong> {(launch.market_share * 100).toFixed(1)}%</p>
          </div>
        ) : (
          <p className="text-sm text-orange-600">No product launched this round.</p>
        )}
      </div> */}

      <div className="mb-6">
        <h3 className="text-sm font-medium mb-2">Actions Taken</h3>
        <ul className="list-disc list-inside text-sm text-gray-600 dark:text-white">
          {actionsTaken.length > 0 ? (
            actionsTaken.map((action, idx) => (
              <li key={idx}>{action}</li>
            ))
          ) : (
            <li>No actions taken this round.</li>
          )}
        </ul>
      </div>

      <div>
        {isFinalRound ? (
          <Button
            className="bg-black text-white px-4 py-2 rounded disabled:opacity-50"
            disabled={isLoading}
            onClick={handleFinishSimulation}
          >
            {isLoading ? "Loading..." : "Finish Simulation"}
          </Button>
        ) : (
          <Button
            className="bg-black text-white px-4 py-2 rounded dark:border border-white dark:hover:bg-gray-900 disabled:opacity-50"
            disabled={!canProceed}
            onClick={onNextRound}
          >
            Next Round
          </Button>
        )}
      </div>
    </div>
  );
}
