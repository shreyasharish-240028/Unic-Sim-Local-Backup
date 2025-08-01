"use client";

import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useRouter } from "next/navigation";
import React from "react";
import DiagramWithCaption from "@/app/components/AdvisorySignalDiagram"; 

interface Signal {
  signal_type: string;
  market: string;
  signal_value: number;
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
  onNextRound: () => Promise<void>;
  canProceed: boolean;
  hasLaunched: boolean;
  summaryRoute?: string;
  disabled?: boolean;
  totalRevenue: number;
  launchOrSkipClicked?: boolean;
  bothMarketsLaunched?: boolean;
}


function getDisplaySignalName(signalTypeKey: string) {
  if (signalTypeKey.startsWith('price')) return 'Price';
  if (signalTypeKey.startsWith('quality')) return 'Quality';
  if (signalTypeKey.startsWith('demand')) return 'Demand';
  return signalTypeKey;
}

export default function RightPanel({
  userId,
  tokensRemaining,
  subscriptionTokens,
  currentRound,
  totalRounds,
  signals,
  onNextRound,
  canProceed,
  summaryRoute = "/sandbox-summary",
  disabled = false,
  totalRevenue,
  launchOrSkipClicked = false,
  bothMarketsLaunched = false,
}: RightPanelProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isNextRoundLoading, setIsNextRoundLoading] = useState(false);
  const router = useRouter();
  
  const isFinalRound = currentRound === totalRounds;
  const isEvenUserId = userId % 2 === 0;

  const handleFinishSimulation = React.useCallback(async () => {
    setIsLoading(true);
    try {
      
      router.push(summaryRoute);
    } catch (error) {
      console.error('Error navigating to summary:', error);
    } finally {
      setIsLoading(false);
    }
  }, [summaryRoute, router]);

  // Auto-redirect to finish simulation when tokens reach 0
  React.useEffect(() => {
    if (tokensRemaining <= 0 && !isFinalRound) {
      handleFinishSimulation();
    }
  }, [tokensRemaining, isFinalRound, handleFinishSimulation]);



  return (
    <div className="relative p-6 w-full h-full bg-gray-50 dark:bg-gray-800">
      {disabled && (
        <div className="absolute inset-0 bg-gray-200 bg-opacity-60 z-10 flex items-center justify-center">
          <span className="text-lg font-semibold text-gray-500">Complete signal selection to continue</span>
        </div>
      )}
      <h2 className="text-2xl font-bold mb-6 text-gray-800 dark:text-white">Round {currentRound} Summary</h2>

      <div className="mb-6 space-y-2 text-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-900 p-4 rounded-lg shadow-sm">
        <p><strong>Tokens Remaining:</strong> {tokensRemaining.toFixed(2)}</p>
        {isEvenUserId && (
          <p><strong>Subscription Tokens:</strong> {subscriptionTokens.toFixed(2)}</p>
        )}
        <p><strong>Rounds:</strong> {currentRound} / {totalRounds}</p>
        <p><strong>Revenue:</strong> {totalRevenue.toFixed(2)}</p>
      </div>

      <div className="mb-6">
        <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-white">Signals Purchased</h3>
        {signals.length > 0 ? (
          <div className="overflow-x-auto bg-white dark:bg-gray-900 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-gray-100 dark:bg-gray-800">
                  <th className="border-b border-gray-200 dark:border-gray-700 px-2 py-2 text-left font-semibold text-gray-700 dark:text-gray-300">Market</th>
                  <th className="border-b border-gray-200 dark:border-gray-700 px-2 py-2 text-left font-semibold text-gray-700 dark:text-gray-300">Signal Type</th>
                  <th className="border-b border-gray-200 dark:border-gray-700 px-2 py-2 text-left font-semibold text-gray-700 dark:text-gray-300">Value</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  // Get latest signal for each type in a market
                  const getLatestSignalsByType = (signals: Signal[]) => {
                    const latestByType: { [type: string]: Signal } = {};
                    // Iterate in reverse to get the latest occurrence
                    for (let i = signals.length - 1; i >= 0; i--) {
                      const s = signals[i];
                      if (!latestByType[s.signal_type]) {
                        latestByType[s.signal_type] = s;
                      }
                    }
                    // Sort by type: price, quality, demand
                    const typeOrder = { 'price': 1, 'quality': 2, 'demand': 3 };
                    return Object.values(latestByType).sort((a, b) => {
                      const aOrder = typeOrder[a.signal_type as keyof typeof typeOrder] || 4;
                      const bOrder = typeOrder[b.signal_type as keyof typeof typeOrder] || 4;
                      return aOrder - bOrder;
                    });
                  };

                  const marketASignals = getLatestSignalsByType(signals.filter(s => s.market === "Market A"));
                  const marketBSignals = getLatestSignalsByType(signals.filter(s => s.market === "Market B"));

                  const rows: React.JSX.Element[] = [];

                  // Add Market A signals
                  marketASignals.forEach((signal) => {
                    rows.push(
                      <tr key={`marketA-${signal.signal_type}`} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                        <td className="border-b border-gray-100 dark:border-gray-700 px-2 py-1 font-medium text-gray-900 dark:text-white">Market A</td>
                        <td className="border-b border-gray-100 dark:border-gray-700 px-2 py-1 capitalize text-gray-700 dark:text-gray-300">{getDisplaySignalName(signal.signal_type)}</td>
                        <td className="border-b border-gray-100 dark:border-gray-700 px-2 py-1 text-gray-700 dark:text-gray-300">
                          {signal.signal_value !== undefined ? signal.signal_value.toFixed(2) : 'N/A'}
                        </td>
                      </tr>
                    );
                  });

                  // Add Market B signals
                  marketBSignals.forEach((signal) => {
                    rows.push(
                      <tr key={`marketB-${signal.signal_type}`} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                        <td className="border-b border-gray-100 dark:border-gray-700 px-2 py-1 font-medium text-gray-900 dark:text-white">Market B</td>
                        <td className="border-b border-gray-100 dark:border-gray-700 px-2 py-1 capitalize text-gray-700 dark:text-gray-300">{getDisplaySignalName(signal.signal_type)}</td>
                        <td className="border-b border-gray-100 dark:border-gray-700 px-2 py-1 text-gray-700 dark:text-gray-300">
                          {signal.signal_value !== undefined ? signal.signal_value.toFixed(2) : 'N/A'}
                        </td>
                      </tr>
                    );
                  });

                  return rows;
                })()}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-gray-500 italic bg-white dark:bg-gray-900 p-4 rounded-lg border border-gray-200 dark:border-gray-700">No signals purchased this round.</p>
        )}
      </div>
{/* -----------------------------------------------------
      <div className="mb-6">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white">Actions Taken</h3>
          {hasMoreHistory && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFullHistory(!showFullHistory)}
              className="text-xs px-3 py-1 h-auto border-gray-300 dark:border-gray-600"
            >
              {showFullHistory ? 'Show Recent' : 'Show All History'}
            </Button>
          )}
        </div>
        <div className="bg-white dark:bg-gray-900 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <ul className="list-disc list-inside text-sm text-gray-700 dark:text-gray-300 space-y-1">
            {visibleActions.length > 0 ? (
              visibleActions.map((action, idx) => (
                <li key={idx} className="py-1">{action}</li>
              ))
            ) : (
              <li>No actions taken this round.</li>
            )}
          </ul>
          {!showFullHistory && hasMoreHistory && (
            <p className="text-xs text-gray-500 mt-3 italic border-t border-gray-100 dark:border-gray-700 pt-2">
              Showing recent actions only. Click &quot;Show All History&quot; to see all rounds.
            </p>
          )}
        </div>
      </div>
----------------------------------------------- */}
      {/* <div className="flex justify-center mb-6">
        <img
          src= "/images/SandboxPicture1.png"
          alt= "Color Code for Signal Ranges"
          fill
          className= "object-contain rounded-md shadow-md"
        />
      </div> */}

      <DiagramWithCaption
        src="/images/SandboxPicture1.png"
        alt="Color Code for Signal Ranges"
        containerClassName="mb-6"
      />
      
      <div>
        {isFinalRound || bothMarketsLaunched ? (
          <Button
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold shadow-lg transition-colors duration-200 disabled:opacity-50"
            disabled={isLoading || disabled}
            onClick={handleFinishSimulation}
          >
            {isLoading ? "Loading..." : "Finish Simulation"}
          </Button>
        ) : (
          <Button
            className="bg-black hover:bg-gray-700 text-white px-6 py-3 font-semibold shadow-lg transition-colors duration-200 disabled:opacity-50"
            disabled={!canProceed || disabled || !launchOrSkipClicked || isNextRoundLoading || tokensRemaining <= 0}
            onClick={async () => {
              setIsNextRoundLoading(true);
              try {
                await onNextRound();
              } catch (error) {
                console.error('Error advancing to next round:', error);
              } finally {
                setIsNextRoundLoading(false);
              }
            }}
          >
            {isNextRoundLoading ? "Advancing..." : tokensRemaining <= 0 ? "Insufficient Tokens" : "Next Round"}
          </Button>
        )}
      </div>
    </div>
  );
}
