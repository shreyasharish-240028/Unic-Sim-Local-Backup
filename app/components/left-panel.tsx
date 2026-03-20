'use client';

import { Button } from '@/components/ui/button';
import SubscriptionPlan from './subscription-plan';
import EquityPlan from './equity-plan';
import LeftPanelTokensDisplay, { type ActiveSubscription } from './left-panel-tokens-display';
import LeftPanelSignalHistory, { type SignalHistoryItem } from './left-panel-signal-history';
import { useState, useEffect } from 'react';
import React from 'react';
import axios from 'axios';
import { useRouter } from 'next/navigation';

const MARKETS_EXPERIMENT = ['Market 1'];
const SIGNALS_EXPERIMENT = ['Feature 1', 'Feature 2'];
const MARKETS_SANDBOX = ['Market A', 'Market B'];
const SIGNALS_SANDBOX = ['Price Signal', 'Quality Signal', 'Demand Signal'];

export type { ActiveSubscription };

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
//Updated code for One Signal per round plan & Purchase Signal to Get Signal button
  const isOneSignalPlan =
    isExperiment &&
    isSub &&
    activeSubscription?.signals_per_round === 1;
// UPDATED: detect TWO-signal plan
  const isTwoSignalPlan =
    isExperiment &&
    isSub &&
    activeSubscription?.signals_per_round === 2; // UPDATED: Two-signal plan detection


  const coveredSlots = activeSubscription ? activeSubscription.signals_per_round - activeSubscription.signals_used_this_round : 0;

  const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://157.173.204.144:5001/api';

  const getSignalKey = (market: string, signal: string) => `${market}|||${signal}`;

  const handleSignalToggle = (market: string, signal: string) => {
    // UPDATED: disable manual selection for TWO-signal plan
    if (isTwoSignalPlan) return; // UPDATED: auto-receive signals — no selection allowed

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

      <LeftPanelTokensDisplay
        tokensRemaining={tokensRemaining}
        isExperiment={isExperiment}
        isSub={isSub}
        activeSubscription={activeSubscription}
      />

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
              //canSelect - whether the user is allowed to select this signal
              const canSelect = !(disabled || 
                //Once 1 signal is selected, block selecting any other signal
                (isOneSignalPlan && !isSelected && selectionOrder.length >= 1) ||
                //Existing Experiment + Subscription logic
                (isExperiment && isSub && activeSubscription && !isSelected && selectionOrder.length >= coveredSlots && tokensRemaining < 1) || 
                //Existing sandbox + subscription logic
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
            disabled={
              disabled || 
              totalCost > totalAvailableTokens || 
              isPurchasedThisRound ||
            (isOneSignalPlan && selectionOrder.length !== 1) ||
            isTwoSignalPlan
          } 
            className="w-full font-semibold text-white bg-black hover:bg-gray-700"
          >
            {isPurchasedThisRound
              ? 'Purchased'
              : totalCost > totalAvailableTokens
                ? 'Insufficient tokens'
                : isOneSignalPlan
                 ? 'Get Signal'
                : totalCost > 0
                  ? `Purchase Signals ($${totalCost.toFixed(2)})`
                  : 'Purchase Signals'
            }
          </Button>
          {/*//Remove the “Skip (No Signal)” button, and participants should not be able to skip the round without selecting one signal. */}
          {!isOneSignalPlan && !isTwoSignalPlan && (
          <Button
            onClick={onSkipSignals}
            disabled={disabled || isPurchasedThisRound}
            className="w-full font-semibold text-white bg-black hover:bg-gray-700">
            Skip (No Signal)
          </Button>
          )}
          

          <LeftPanelSignalHistory
            show={showSignalHistory}
            loading={loadingHistory}
            signalHistory={signalHistory}
            onToggle={handleToggleSignalHistory}
            disabled={disabled}
          />
        </div>
      </div>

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