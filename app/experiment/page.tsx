"use client";

import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import LeftPanel from "../components/left-panel";
import CenterPanel from "../components/center-panel";
import RightPanel from "../components/right-panel";
import ExperimentSignalSelectionAccordion from "../components/experiment-advisory-signal-accordion";
import type { StatusResponse, SignalHistoryItem, HistoryItem } from "@/lib/experiment-types";
import { formatHistoryForDisplay } from "@/lib/experiment-history-format";

const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || "http://157.173.204.144:5001/api";

const markets = ["Market 1"];
const signals = ["Feature 1", "Feature 2"];

export default function ExperimentPage() {
  const [price, setPrice] = useState<number | "">("");
  const [quality, setQuality] = useState<number | "">("");
  const [selectedMarket, setSelectedMarket] = useState<string>("Market 1");

  const [feedbackMessage, setFeedbackMessage] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [hasLaunched, setHasLaunched] = useState<boolean>(false);
  const [launchOrSkipClicked, setLaunchOrSkipClicked] = useState<boolean>(false);
  const [signalHistory, setSignalHistory] = useState<SignalHistoryItem[]>([]);

  const [hint, setHint] = useState<string | null>(null);
  const router = useRouter();

  // NEW CHANGE: derive max allowed signals from subscription
  const maxSignals = status?.active_subscription?.signals_per_round ?? 1;

  // Get persisted state from localStorage
  const getPersistedState = () => {
    if (typeof window === 'undefined') return { round: 1, stage: 'signal-selection' as const };
    
    const persistedRound = localStorage.getItem('experiment-current-round');
    const persistedStage = localStorage.getItem('experiment-current-stage');
    
    return {
      round: persistedRound ? parseInt(persistedRound) : 1,
      stage: (persistedStage === 'signal-selection' || persistedStage === 'product-launch') 
        ? persistedStage as 'signal-selection' | 'product-launch'
        : 'signal-selection' as const
    };
  };

  const [stage, setStage] = useState<'signal-selection' | 'product-launch'>(() => {
    return getPersistedState().stage;
  });
  
  const [selectedSignals, setSelectedSignals] = useState<{ [market: string]: Set<string> }>(
    () => Object.fromEntries(markets.map(m => [m, new Set()]))
  );

  const [signalPrices] = useState<{ [market: string]: { [signal: string]: number } }>(
    () => Object.fromEntries(markets.map(m => [m, Object.fromEntries(signals.map(s => [s, 1]))]))
  );

  const [signalSelectionComplete, setSignalSelectionComplete] = useState(() => {
    return getPersistedState().stage === 'product-launch';
  });

  // Fetch signal history
  const fetchSignalHistory = useCallback(async () => {
    try {
      const response = await axios.get(`${serverUrl}/experiment/signal-history`, {
        withCredentials: true,
      });
      setSignalHistory(response.data.signal_history || []);
    } catch (error) {
      console.error('Error fetching signal history:', error);
      setSignalHistory([]);
    }
  }, []);

  useEffect(() => {
    fetchSignalHistory();
  }, [fetchSignalHistory]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('experiment-current-stage', stage);
    }
  }, [stage]);

  useEffect(() => {
    if (status && typeof window !== 'undefined') {
      localStorage.setItem('experiment-current-round', status.round.toString());
    }
  }, [status]);

  useEffect(() => {
    const checkCompletion = async () => {
      try {
        const response = await axios.get(`${serverUrl}/experiment/check-completion`, {
          withCredentials: true,
        });
        
        if (response.data.completed) {
          if (typeof window !== 'undefined') {
            localStorage.removeItem('experiment-current-round');
            localStorage.removeItem('experiment-current-stage');
          }
          router.push('/experiment-summary');
        }
      } catch (error) {
        console.error("Error checking completion status:", error);
      }
    };

    checkCompletion();
  }, [router, status]);

  useEffect(() => {
    const persistedState = getPersistedState();
    axios
      .get(`${serverUrl}/experiment/status?round=${persistedState.round}`, { withCredentials: true })
      .then((res) => {
        setStatus(res.data);
        setHasLaunched(!!res.data.launch);
        setFeedbackMessage(undefined);
      })
      .catch((err) => {
        console.error("Initial status error:", err);
      });
  }, []);

  // UPDATED: now enforces maxSignals
  const handleSignalToggle = (market: string, signal: string) => {
    setSelectedSignals(prev => {
      const newSelected = { ...prev };
      const set = new Set(newSelected[market]);

      if (set.has(signal)) {
        set.delete(signal);
      } else {
        // NEW CHANGE: restrict selection
        if (set.size >= maxSignals) {
          setFeedbackMessage(`You can only select ${maxSignals} signal(s)`);
          return prev;
        }
        set.add(signal);
      }

      newSelected[market] = set;
      return newSelected;
    });
  };

  // UPDATED: validation added before confirming
  const handleConfirmSignals = async () => {
    if (!status) return;

    // NEW CHANGE: enforce exact selection count
    const selectedCount = Object.values(selectedSignals)
      .reduce((sum, set) => sum + set.size, 0);

    if (selectedCount !== maxSignals) {
      setFeedbackMessage(`Please select exactly ${maxSignals} signal(s)`);
      return;
    }

    const newSignals: SignalHistoryItem[] = [];
    
    for (const market of markets) {
      for (const signal of selectedSignals[market] || []) {
        try {
          const response = await axios.post(
            `${serverUrl}/experiment/buy-signal`,
            {
              round: status.round,
              market,
              signal_type: signal,
              plan_type: status.plan_type,
            },
            { withCredentials: true }
          );

          newSignals.push({
            round: status.round,
            market,
            signal_type: signal,
            signal_value: response.data.signal_value
          });

        } catch (error) {
          console.error('Signal purchase error:', error);
        }
      }
    }

    setSignalHistory(prev => [...prev, ...newSignals]);

    setStage('product-launch');
    setSignalSelectionComplete(true);

    await fetchStatus();
  };

  const handleSkipSignals = () => {
    setStage('product-launch');
    setSignalSelectionComplete(true);
  };

  const fetchStatus = useCallback(async () => {
    try {
      const currentRound = status?.round || getPersistedState().round;
      const response = await axios.get(`${serverUrl}/experiment/status?round=${currentRound}`, { withCredentials: true });
      setStatus(response.data);
      setHasLaunched(!!response.data.launch);
      setFeedbackMessage(undefined);
    } catch (error) {
      console.error("Error fetching experiment status:", error);
    }
  }, [status?.round]);

  if (!status) return <div className="p-4">Loading...</div>;

  if (!signalSelectionComplete) {
    return (
      <div className="flex flex-col min-h-screen">
        <main className="flex flex-col lg:flex-row flex-1 p-4 lg:p-8 space-y-6 lg:space-y-0 lg:space-x-6">
          <div className="w-full lg:w-1/2">
            <LeftPanel
              userId={status.user_id}
              planType={status.plan_type}
              onSignalToggle={handleSignalToggle}
              selectedSignals={selectedSignals}
              signalPrices={signalPrices}
              onConfirmSignals={handleConfirmSignals}
              onSkipSignals={handleSkipSignals}
              disabled={false}
              hint={hint}
              onSubscriptionBought={fetchStatus}
              tokensRemaining={status.tokens_remaining}
              subscriptionTokens={status.subscription_tokens}
              round={status.round}
              endpoint="experiment"
              activeSubscription={status.active_subscription}
            />
          </div>
          <ExperimentSignalSelectionAccordion />
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <main className="flex flex-grow flex-col md:flex-row">
        <div className="flex-1 flex justify-center p-4 border-r border-gray-200 dark:border-gray-700">
          <CenterPanel
            price={price}
            quality={quality}
            setPrice={setPrice}
            setQuality={setQuality}
            selectedMarket={selectedMarket}
            setSelectedMarket={setSelectedMarket}
            onLaunch={() => {}}
            hasLaunched={hasLaunched}
            feedbackMessage={feedbackMessage}
            tokensRemaining={status.tokens_remaining}
            disabled={stage !== 'product-launch'}
            totalRevenue={0}
            actionsTaken={formatHistoryForDisplay(status.history as HistoryItem[])}
            setLaunchOrSkipClicked={setLaunchOrSkipClicked}
            currentRound={status.round}
            onLaunchWithResponse={() => Promise.resolve({ revenue: 0 })}
          />
        </div>
        <div className="flex-1">
          <RightPanel
            userId={status.user_id}
            tokensRemaining={status.tokens_remaining}
            subscriptionTokens={status.subscription_tokens}
            currentRound={status.round}
            totalRounds={status.total_rounds}
            signals={signalHistory}
            onNextRound={() => {}}
            canProceed={launchOrSkipClicked}
            disabled={stage !== 'product-launch'}
            totalRevenue={0}
            summaryRoute="/experiment-summary"
            launchOrSkipClicked={launchOrSkipClicked}
            planType={status.plan_type}
            activeSubscription={status.active_subscription}
            markets={markets}
          />
        </div>
      </main>
    </div>
  );
}