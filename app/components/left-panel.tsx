'use client';

import { Button } from '@/components/ui/button';
import SubscriptionPlan from './subscription-plan';
import EquityPlan from './equity-plan';
import { useState, useEffect } from 'react';
import React from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation'; 

const MARKETS_EXPERIMENT = ['Market 1'];
const SIGNALS_EXPERIMENT = ['Feature 1', 'Feature 2'];
const MARKETS_SANDBOX = ['Market A', 'Market B'];
const SIGNALS_SANDBOX = ['Price Signal', 'Quality Signal', 'Demand Signal'];

interface SignalHistoryItem {
  round: number;
  market: string;
  signal_type: string;
  signal_value: number;
}

export interface ActiveSubscription {
  active: boolean;
  start_round: number;
  duration_rounds: number;
  signals_per_round: number;
  remaining_rounds: number;
  signals_used_this_round: number;
}

interface LeftPanelProps {
  userId: number;
  planType?: number; 
  selectedSignals: { [market: string]: Set<string> };
  onSignalToggle: (market: string, signal: string) => void;
  signalPrices?: { [market: string]: { [signal: string]: number } };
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
  endpoint?: string;
  activeSubscription?: ActiveSubscription | null;
  markets?: string[];
  signals?: string[];
}

export default function LeftPanel({
  userId,
  planType: planTypeProp,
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
  endpoint = 'sandbox',
  activeSubscription = null,
  markets: marketsProp,
  signals: signalsProp,
}: LeftPanelProps) {
  const router = useRouter(); 
  const [selectionOrder, setSelectionOrder] = useState<string[]>([]);
  const [showSignalHistory, setShowSignalHistory] = useState(false);
  const [signalHistory, setSignalHistory] = useState<SignalHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [isPurchasedThisRound, setIsPurchasedThisRound] = useState(false);

  const isExperiment = endpoint === 'experiment';
  const markets = marketsProp ?? (isExperiment ? MARKETS_EXPERIMENT : MARKETS_SANDBOX);
  const signals = signalsProp ?? (isExperiment ? SIGNALS_EXPERIMENT : SIGNALS_SANDBOX);
  const planType = planTypeProp ?? (userId % 3);
  const isSub = planType === 0;
  const coveredSlots = activeSubscription ? activeSubscription.signals_per_round - activeSubscription.signals_used_this_round : 0;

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
  }, [selectedSignals, markets]);

  useEffect(() => {
    setIsPurchasedThisRound(false);
  }, [round]);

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

  
  const handleConfirmClick = async () => {
    if (isPurchasedThisRound) return; 
    setIsPurchasedThisRound(true);
    
    try {
      await onConfirmSignals();
      router.refresh(); // To fetch the new signals array and tokens
    } catch (err) {
      console.error("Error confirming signals:", err);
      setIsPurchasedThisRound(false);
    }
  };

  // Cost Logic
  const totalCost = selectionOrder.reduce((sum, _key, idx) => {
    if (isExperiment && isSub && activeSubscription && idx < coveredSlots) return sum;
    if (isExperiment) return sum + 1;
    if (isSub) return sum + (idx < subscriptionTokens ? 1 : 0);
    return sum + 1;
  }, 0);

  const totalAvailableTokens = isExperiment
    ? (isSub && activeSubscription ? coveredSlots + Math.max(0, tokensRemaining) : tokensRemaining)
    : (isSub ? subscriptionTokens : tokensRemaining);

  const selectedSignalCostMap: Record<string, number> = {};
  selectionOrder.forEach((key, idx) => {
    if (isExperiment) {
      selectedSignalCostMap[key] = (isSub && activeSubscription && idx < coveredSlots) ? 0 : 1;
    } else if (isSub) {
      selectedSignalCostMap[key] = idx < subscriptionTokens ? 1 : 0;
    } else {
      selectedSignalCostMap[key] = 1 + 0.4 * idx;
    }
  });

  return (
    <div className={`p-4 md:p-6 space-y-6 w-full max-w-xl mx-auto ${disabled ? 'opacity-50 pointer-events-none' : ''}`}>
      <div className="mb-2 flex flex-col items-center w-full text-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Signal Selection</h2>
        {round !== undefined && (
          <span className="text-sm text-gray-600 dark:text-gray-300 mt-1">Round {round}</span>
        )}
      </div>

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
                {activeSubscription.signals_per_round} signals/round × {activeSubscription.duration_rounds} rounds
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-700 dark:text-gray-300 text-sm">Remaining rounds:</span>
              <span className="font-semibold text-black dark:text-white">{activeSubscription.remaining_rounds}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-700 dark:text-gray-300 text-sm">Slots this round:</span>
              <span className="font-semibold text-black dark:text-white">{Math.max(0, coveredSlots)}</span>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-4 mt-12">
        {/* Signal Header Row */}
        <div className="grid grid-cols-4 gap-4 font-semibold text-center text-sm">
          <div></div>
          {signals.map(signal => (
            <div key={signal}>{signal}</div>
          ))}
        </div>

        {/* Market Rows */}
        {markets.map(market => (
          <div key={market} className="grid grid-cols-4 gap-4 items-center">
            <div className="font-medium text-sm">{market}</div>
            {signals.map(signal => {
              const key = getSignalKey(market, signal);
              const isSelected = selectedSignals[market]?.has(signal);
              const canSelect = !(disabled || 
                (isExperiment && isSub && activeSubscription && !isSelected && selectionOrder.length >= coveredSlots && tokensRemaining < 1) || 
                (!isExperiment && isSub && !isSelected && selectionOrder.length >= subscriptionTokens));
              
              return (
                <button
                  key={key}
                  className={`w-full min-w-[80px] rounded-lg border px-2 py-2 text-center transition-all
                    ${isSelected 
                      ? 'border-green-500 bg-green-50 text-green-900' 
                      : 'border-gray-300 bg-white hover:border-gray-400'
                    }
                    ${!canSelect ? 'opacity-50 cursor-not-allowed' : ''}`}
                  type="button"
                  onClick={() => handleSignalToggle(market, signal)}
                  disabled={!canSelect}
                >
                  <div className="flex flex-col items-center">
                    <span className="text-xs font-bold">{isSelected ? 'Selected' : 'Select'}</span>
                    <span className="text-[10px] mt-0.5 opacity-70">
                      {isSelected
                        ? (selectedSignalCostMap[key] === 0 ? 'Covered' : `$${(selectedSignalCostMap[key] ?? 1).toFixed(2)}`)
                        : (isExperiment && isSub && activeSubscription && selectionOrder.length < coveredSlots)
                          ? 'Covered'
                          : (isExperiment ? `$1.00` : (isSub ? (selectionOrder.length < subscriptionTokens ? `$1.00` : 'N/A') : `$${(1 + 0.4 * selectionOrder.length).toFixed(2)}`))}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ))}

        <div className="flex flex-col space-y-2 mt-8">
          <Button 
            onClick={handleConfirmClick} 
            disabled={disabled || totalCost > totalAvailableTokens || isPurchasedThisRound} 
            className="w-full font-semibold text-white bg-black hover:bg-gray-700"
          >
            {isPurchasedThisRound
              ? 'Purchased'
              : totalCost > totalAvailableTokens
                ? 'Insufficient tokens'
                : totalCost > 0
                  ? `Purchase Signals ($${totalCost.toFixed(2)})`
                  : 'Purchase Signals'
            }
          </Button>

          <Button
            onClick={onSkipSignals}
            disabled={disabled || isPurchasedThisRound}
            className="w-full font-semibold text-white bg-black hover:bg-gray-700">
            Skip (No Signal)
          </Button>
          
          <Button 
            onClick={handleToggleSignalHistory} 
            disabled={disabled} 
            variant="outline"
            className={`w-full border ${showSignalHistory ? 'border-red-600 text-red-600' : 'border-black text-black'}`}
          >
            {showSignalHistory ? 'Hide Signal History' : 'Show Signal History'}
          </Button>
        </div>
      </div>

      {/* History Table */}
      {showSignalHistory && (
        <div className="mt-6 space-y-4">
          <h3 className="text-lg font-semibold">Signal History</h3>
          {loadingHistory ? (
            <div className="text-center py-4 text-gray-500">Loading history...</div>
          ) : (
            <div className="overflow-x-auto bg-white dark:bg-gray-900 rounded-lg border">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 border-b font-semibold">Round</th>
                    <th className="px-3 py-2 border-b font-semibold">Type</th>
                    <th className="px-3 py-2 border-b font-semibold">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {signalHistory.map((item, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-3 py-2 border-b">{item.round}</td>
                      <td className="px-3 py-2 border-b capitalize">{item.signal_type}</td>
                      <td className="px-3 py-2 border-b">{item.signal_value?.toFixed(2) || 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Subscription Plans */}
      {isSub && !activeSubscription && (
        <SubscriptionPlan onBuy={onSubscriptionBought} endpoint={endpoint} currentRound={round || 1} />
      )}
      {!isExperiment && planType === 1 && !equityPlanSubmitted && onEquityPlanSubmit && (
        <EquityPlan onSubmit={onEquityPlanSubmit} endpoint={endpoint} />
      )}
      {equityPlanSubmitted && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
          <p className="text-green-800 text-sm font-semibold">Equity Plan Submitted</p>
        </div>
      )}
    </div>
  );
}