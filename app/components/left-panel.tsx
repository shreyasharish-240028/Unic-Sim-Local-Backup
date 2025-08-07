'use client';

import { Button } from '@/components/ui/button';
import SubscriptionPlan from './subscription-plan';
import EquityPlan from './equity-plan';
import { useState } from 'react';

const markets = ['Market A', 'Market B'];
const signals = ['Price Signal', 'Quality Signal', 'Demand Signal'];

interface LeftPanelProps {
  userId: number;
  selectedSignals: { [market: string]: Set<string> };
  onSignalToggle: (market: string, signal: string) => void;
  signalPrices: { [market: string]: { [signal: string]: number } };
  onConfirmSignals: () => void;
  onSkipSignals: () => void;
  disabled?: boolean;
  hint: string | null;
  onEquityPlanSubmit?: (data: { tokensReceived: number; tokensDeducted: number }) => void;
  onSubscriptionBought?: () => void;
  tokensRemaining: number;
  subscriptionTokens: number;
  round?: number;
  equityPlanSubmitted?: boolean;
  endpoint?: string; // specify the endpoint
}

export default function LeftPanel({
  userId,
  selectedSignals,
  onSignalToggle,
  onConfirmSignals,
  onSkipSignals,
  disabled = false,
  onEquityPlanSubmit,
  onSubscriptionBought,
  tokensRemaining,
  subscriptionTokens,
  round,
  equityPlanSubmitted = false,
  endpoint = 'sandbox' // Default to sandbox
}: LeftPanelProps) {

  const [selectedAction, setSelectedAction] = useState<"purchased" | "skipped" | null>(null);

  const handleConfirmSignals = () => {
    setSelectedAction("purchased");
    onConfirmSignals();
  };

  const handleSkipSignals = () => {
    setSelectedAction("skipped");
    onSkipSignals();
  };

  const isEvenUserId = userId % 2 === 0;
  const [selectionOrder, setSelectionOrder] = useState<string[]>([]);

  const getSignalKey = (market: string, signal: string) => `${market}|||${signal}`;

  const handleSignalToggle = (market: string, signal: string) => {
    const key = getSignalKey(market, signal);
    const isSelected = selectedSignals[market]?.has(signal);
    if (isSelected) {
      setSelectionOrder(order => order.filter(k => k !== key));
    } else {
      setSelectionOrder(order => [...order, key]);
    }
    onSignalToggle(market, signal);
  };

  const totalCost = selectionOrder.reduce((sum, _key, idx) => {
    if (idx < subscriptionTokens) return sum + 1;
    const n = idx - subscriptionTokens + 1;
    return sum + (0.1 * n * n + 0.9 * n);
  }, 0);

  const totalAvailableTokens = subscriptionTokens + tokensRemaining;

  const selectedSignalCostMap: Record<string, number> = {};
  selectionOrder.forEach((key, idx) => {
    if (idx < subscriptionTokens) {
      selectedSignalCostMap[key] = 1;
    } else {
      const n = idx - subscriptionTokens + 1;
      selectedSignalCostMap[key] = 0.1 * n * n + 0.9 * n;
    }
  });

  return (
    <div className={`p-4 md:p-6 space-y-6 w-full max-w-xl mx-auto ${disabled ? 'opacity-50 pointer-events-none' : ''}`}>
      <div className="mb-2 flex flex-col items-center w-full">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Signal Selection</h2>
        {round !== undefined && (
          <span className="text-sm text-gray-600 dark:text-gray-300 mt-1">Round {round}</span>
        )}
      </div>

      <div className="bg-gray-100 mt-12 dark:bg-gray-800 rounded-lg p-4 space-y-2">
        <div className="flex justify-between items-center">
          <span className="font-medium">Tokens Remaining:</span>
          <span className="text-lg font-bold text-green-600 dark:text-green-400">{tokensRemaining.toFixed(2)}</span>
        </div>
        {isEvenUserId && (
          <div className="flex justify-between items-center">
            <span className="font-medium">Subscription Tokens:</span>
            <span className="text-lg font-bold text-purple-600 dark:text-purple-400">{subscriptionTokens.toFixed(2)}</span>
          </div>
        )}
      </div>

      {!equityPlanSubmitted && (
        <div className="border-b pb-4">
          {isEvenUserId ? (
            <SubscriptionPlan onBuy={onSubscriptionBought} endpoint={endpoint} />
          ) : (
            <EquityPlan onSubmit={onEquityPlanSubmit} endpoint={endpoint} />
          )}
        </div>
      )}
      
      {equityPlanSubmitted && !isEvenUserId && (
        <div className="border-b pb-4">
          <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <h3 className="text-lg font-semibold text-green-800 dark:text-green-200 mb-2">Equity Plan Submitted</h3>
            <p className="text-green-700 dark:text-green-300 text-sm">
              You have already received additional tokens.
            </p>
          </div>
        </div>
      )}

      <div className="space-y-4 mt-12">
        <div className="grid grid-cols-4 gap-4 font-semibold">
          <div></div>
          {signals.map(signal => (
            <div key={signal}>{signal}</div>
          ))}
        </div>

        {markets.map(market => (
          <div key={market} className="grid grid-cols-4 gap-4 items-center">
            <div className="font-medium">{market}</div>
            {signals.map(signal => {
              const key = getSignalKey(market, signal);
              const isSelected = selectedSignals[market]?.has(signal);
              return (
                <button
                  key={key}
                  className={`w-full min-w-[80px] border rounded px-2 py-1 ${isSelected ? 'bg-blue-500 text-white' : 'bg-white text-black'} border-gray-300 hover:bg-gray-100 hover:text-black dark:bg-black dark:text-white dark:border-gray-700 dark:hover:bg-gray-800`}
                  type="button"
                  onClick={() => handleSignalToggle(market, signal)}
                  disabled={disabled}
                >
                  {isSelected ? 'Selected' : 'Select'}
                  <div className="text-xs mt-1">
                    {(() => {
                      if (isSelected) {
                        return `$${(selectedSignalCostMap[key] ?? 1).toFixed(2)}`;
                      } else {
                        const idx = selectionOrder.length;
                        const cost = idx < subscriptionTokens
                          ? 1
                          : 0.1 * (idx - subscriptionTokens + 1) ** 2 + 0.9 * (idx - subscriptionTokens + 1);
                        return `$${cost.toFixed(2)}`;
                      }
                    })()}
                  </div>
                </button>
              );
            })}
          </div>
        ))}

        <div className="flex flex-col space-y-2 mt-8">
          <Button 
            onClick={handleConfirmSignals} 
            disabled={disabled || totalCost > totalAvailableTokens} 
            className={`w-full font-semibold text-white transition-colors ${
              selectedAction === "purchased"
                ? "bg-blue-700 hover:bg-blue-800"
                : "bg-black hover:bg-gray-700"
            }`}
          >
            {totalCost > 0 ? `Purchase Signals ($${totalCost.toFixed(2)})` : 'Purchase Signals'}
          </Button>

          <Button
            onClick={handleSkipSignals}
            disabled={disabled}
            className={`w-full font-semibold text-white transition-colors ${
              selectedAction === "skipped"
                ? "bg-blue-700 hover:bg-blue-800"
                : "bg-black hover:bg-gray-700"
            }`}>
            Skip (No Signal)
          </Button>
        </div>
      </div>
    </div>
  );
}
