'use client';

import { Button } from '@/components/ui/button';
import SubscriptionPlan from './subscription-plan';
import EquityPlan from './equity-plan';
import { useState, useEffect } from 'react';
import React from 'react';
import axios from 'axios';


const markets = ['Market A', 'Market B'];
const signals = ['Price Signal', 'Quality Signal', 'Demand Signal'];

interface SignalHistoryItem {
  round: number;
  market: string;
  signal_type: string;
  signal_value: number;
}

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
  // Plan assignment based on user_id modulo 3
  const planType = userId % 3; // 0 = Subscription, 1 = Equity, 2 = Pay-per-signal
  const [selectionOrder, setSelectionOrder] = useState<string[]>([]);
  const [showSignalHistory, setShowSignalHistory] = useState(false);
  const [signalHistory, setSignalHistory] = useState<SignalHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://157.173.204.144:5001/api';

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

  
  useEffect(() => {
    const newSelectionOrder: string[] = [];
    markets.forEach(market => {
      selectedSignals[market]?.forEach(signal => {
        newSelectionOrder.push(getSignalKey(market, signal));
      });
    });
    setSelectionOrder(newSelectionOrder);
  }, [selectedSignals]);

  const fetchSignalHistory = async () => {
    setLoadingHistory(true);
    try {
      const response = await axios.get(`${serverUrl}/${endpoint}/signal-history`, {
        withCredentials: true,
      });
      setSignalHistory(response.data.signal_history || []);
    } catch (error) {
      console.error('Error fetching signal history:', error);
      setSignalHistory([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleToggleSignalHistory = () => {
    if (!showSignalHistory) {
      fetchSignalHistory();
    }
    setShowSignalHistory(!showSignalHistory);
  };

  // Cost calculation based on plan type
  const totalCost = selectionOrder.reduce((sum, _key, idx) => {
    if (planType === 0) {
      // Subscription plan users can only use subscription tokens
      if (idx < subscriptionTokens) return sum + 1;
      return sum; // Cannot buy more signals than subscription tokens
    } else {
      // Equity and pay-per-signal users only use regular tokens (no subscription tokens)
      const n = idx + 1;
      return sum + (0.1 * n * n + 0.9 * n);
    }
  }, 0);

  
  const totalAvailableTokens = planType === 0 
    ? subscriptionTokens 
    : tokensRemaining; 

  const selectedSignalCostMap: Record<string, number> = {};
  selectionOrder.forEach((key, idx) => {
    if (planType === 0) {
      
      if (idx < subscriptionTokens) {
        selectedSignalCostMap[key] = 1;
      } else {
        selectedSignalCostMap[key] = 0; 
      }
    } else {
      
      const n = idx + 1;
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
        {planType === 0 && (
          <div className="flex justify-between items-center">
            <span className="font-medium">Subscription Tokens:</span>
            <span className="text-lg font-bold text-purple-600 dark:text-purple-400">{subscriptionTokens.toFixed(2)}</span>
          </div>
        )}
      </div>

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
                  disabled={disabled || (planType === 0 && !isSelected && selectionOrder.length >= subscriptionTokens)}
                >
                  {isSelected ? 'Selected' : 'Select'}
                  <div className="text-xs mt-1">
                    {(() => {
                      if (isSelected) {
                        return `$${(selectedSignalCostMap[key] ?? 1).toFixed(2)}`;
                                              } else {
                          const idx = selectionOrder.length;
                          if (planType === 0) { 
                            const cost = idx < subscriptionTokens ? 1 : 0;
                            return idx < subscriptionTokens ? `$${cost.toFixed(2)}` : 'Not Available';
                          } else {
                            const cost = 0.1 * (idx + 1) ** 2 + 0.9 * (idx + 1);
                            return `$${cost.toFixed(2)}`;
                          }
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
            {planType === 0 && totalCost > subscriptionTokens ? 
              'Insufficient Subscription Tokens' : 
              totalCost > 0 ? `Purchase Signals ($${totalCost.toFixed(2)})` : 'Purchase Signals'
            }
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
          <Button 
            onClick={handleToggleSignalHistory} 
            disabled={disabled} 
            className={`w-full ${showSignalHistory ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'} text-white`}
          >
            {showSignalHistory ? 'Hide Signal History' : 'Show Signal History'}
          </Button>
        </div>
      </div>

      {/* Signal History Table */}
      {showSignalHistory && (
        <div className="mt-6 space-y-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Signal History</h3>
          
          {loadingHistory ? (
            <div className="text-center py-8">
              <div className="text-gray-600 dark:text-gray-300">Loading signal history...</div>
            </div>
          ) : signalHistory.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-gray-600 dark:text-gray-300">No signal history found.</div>
            </div>
          ) : (
            <div className="overflow-x-auto bg-white dark:bg-gray-900 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-gray-100 dark:bg-gray-800">
                    <th className="border-b border-gray-200 dark:border-gray-700 px-2 py-2 text-left font-semibold text-gray-700 dark:text-gray-300">Round</th>
                    <th className="border-b border-gray-200 dark:border-gray-700 px-2 py-2 text-left font-semibold text-gray-700 dark:text-gray-300">Market</th>
                    <th className="border-b border-gray-200 dark:border-gray-700 px-2 py-2 text-left font-semibold text-gray-700 dark:text-gray-300">Signal Type</th>
                    <th className="border-b border-gray-200 dark:border-gray-700 px-2 py-2 text-left font-semibold text-gray-700 dark:text-gray-300">Signal Value</th>
                  </tr>
                </thead>
                <tbody>
                  {signalHistory.map((item, index) => (
                    <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                      <td className="border-b border-gray-100 dark:border-gray-700 px-2 py-1 text-gray-700 dark:text-gray-300">{item.round}</td>
                      <td className="border-b border-gray-100 dark:border-gray-700 px-2 py-1 font-medium text-gray-900 dark:text-white">{item.market}</td>
                      <td className="border-b border-gray-100 dark:border-gray-700 px-2 py-1 capitalize text-gray-700 dark:text-gray-300">{item.signal_type}</td>
                      <td className="border-b border-gray-100 dark:border-gray-700 px-2 py-1 text-gray-700 dark:text-gray-300">{item.signal_value?.toFixed(2) || 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {planType === 0 && !equityPlanSubmitted && (
        <div>
          <SubscriptionPlan onBuy={onSubscriptionBought} endpoint={endpoint} currentRound={round || 1} />
        </div>
      )}
      
      {planType === 1 && !equityPlanSubmitted && (
        <div>
          <EquityPlan onSubmit={onEquityPlanSubmit} endpoint={endpoint} />
        </div>
      )}
      

      
      {equityPlanSubmitted && planType === 1 && (
        <div>
          <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <h3 className="text-lg font-semibold text-green-800 dark:text-green-200 mb-2">Equity Plan Submitted</h3>
            <p className="text-green-700 dark:text-green-300 text-sm">
              You have already received additional tokens.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
