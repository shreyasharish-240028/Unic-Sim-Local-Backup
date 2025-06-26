"use client";

import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import LeftPanel from "../components/left-panel";
import CenterPanel from "../components/center-panel";
import RightPanel from "../components/right-panel";

const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:5001/api";

interface HistoryItem {
  action_type: string;
  round: number;
  market: string;
  signal_type?: string;
  signal_low?: number;
  signal_high?: number;
  price?: number;
  quality?: number;
  revenue?: number;
  cost?: number;
  profit?: number;
  market_share?: number;
  tokens_spent: number;
  timestamp: string;
  equity_percentage?: number;
  equity_tokens_earned?: number;
}

interface StatusResponse {
  round: number;
  total_rounds: number;
  user_id: number;
  tokens_remaining: number;
  subscription_tokens: number;
  signals: { signal_type: string; signal_low: number; signal_high: number }[];
  launch?: {
    price: number;
    quality: number;
    revenue: number;
    cost: number;
    profit: number;
    market_share: number;
  };
  history: HistoryItem[];
}

export default function SandboxPage() {
  const [price, setPrice] = useState<number | "">("");
  const [quality, setQuality] = useState<number | "">("");
  const [selectedMarket, setSelectedMarket] = useState<string>("Market A");

  const [feedbackMessage, setFeedbackMessage] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [hasLaunched, setHasLaunched] = useState<boolean>(false);

  const [hint, setHint] = useState<string | null>(null);
  const router = useRouter();

  // Check completion status on mount
  useEffect(() => {
    const checkCompletion = async () => {
      try {
        const response = await axios.get(`${serverUrl}/sandbox/check-completion`, {
          withCredentials: true,
        });
        
        if (response.data.completed) {
          router.push('/sandbox-summary');
        }
      } catch (error) {
        console.error("Error checking completion status:", error);
      }
    };

    checkCompletion();
  }, [router]);

  // Initial fetch on mount
  useEffect(() => {
    axios
      .get(`${serverUrl}/sandbox/status?round=1`, { withCredentials: true })
      .then((res) => {
        setStatus(res.data);
        setHasLaunched(!!res.data.launch);
        setFeedbackMessage(undefined);
      })
      .catch((err) => console.error("Initial status error:", err));
  }, []);

  // Fetch updated status when round changes
  useEffect(() => {
    if (!status) return;
    axios
      .get(`${serverUrl}/sandbox/status?round=${status.round}`, { withCredentials: true })
      .then((res) => {
        setStatus(res.data);
        setHasLaunched(!!res.data.launch);
        setFeedbackMessage(undefined);
      })
      .catch((err) => console.error("Status fetch error:", err));
  }, [status?.round]);

  const handleBuySignal = async (market: string, signal: string) => {
    if (!status) return;

    try {
      const response = await axios.post(
        `${serverUrl}/sandbox/buy-signal`,
        {
          round: status.round,
          market,
          signal_type: signal.toLowerCase().replace(" signal", ""),
        },
        { withCredentials: true }
      );

      const data = response.data;
      const low = data.signal_range?.low?.toFixed(2) ?? "N/A";
      const high = data.signal_range?.high?.toFixed(2) ?? "N/A";
      const tokens = data.tokens_remaining ?? "unknown";

      setHint(`Bought ${signal} in ${market}.\nRange: [${low} - ${high}]. Tokens left: ${tokens}`);

      // Refresh status
      const refreshed = await axios.get(`${serverUrl}/sandbox/status?round=${status.round}`, {
        withCredentials: true,
      });
      setStatus(refreshed.data);
    } catch (error: any) {
      console.error("Buy signal error:", error);
      setHint(error?.response?.data?.error || "Failed to buy signal.");
    }
  };

  const handleEquityPlanSubmit = async (percentage: number) => {
    try {
      const response = await axios.post(
        `${serverUrl}/sandbox/equity-plan`,
        {
          percentage,
        },
        { withCredentials: true }
      );

      const data = response.data;
      setHint(`Equity plan submitted: ${percentage}%. You earned ${data.tokens_earned} tokens. Total tokens available: ${data.total_tokens_available}`);

      // Refresh status to update token count
      const refreshed = await axios.get(`${serverUrl}/sandbox/status?round=${status?.round || 1}`, {
        withCredentials: true,
      });
      setStatus(refreshed.data);
    } catch (error: any) {
      console.error("Equity plan error:", error);
      setHint(error?.response?.data?.error || "Failed to submit equity plan.");
    }
  };

  async function onLaunch(market: string, price: number, quality: number) {
    if (!status) return;

    try {
      await axios.post(
        `${serverUrl}/sandbox/launch-product`,
        {
          round: status.round,
          market,
          price,
          quality,
        },
        {
          withCredentials: true,
        }
      );

      setFeedbackMessage("Product launched successfully!");
      setHasLaunched(true);

      const refreshed = await axios.get(`${serverUrl}/sandbox/status?round=${status.round}`, {
        withCredentials: true,
      });
      setStatus(refreshed.data);
    } catch (err: any) {
      setFeedbackMessage(err.response?.data?.error || "Launch failed.");
    }
  }

  function onNextRound() {
    if (!status || status.round >= status.total_rounds) return;

    setFeedbackMessage(undefined);
    setHasLaunched(false);
    setHint(null);

    setStatus({
      ...status,
      round: status.round + 1,
      signals: [],
      launch: undefined,
    });

    // Reset inputs for new round
    setPrice("");
    setQuality("");
    setSelectedMarket("Market A");
  }

  // Convert history data to display format
  const formatHistoryForDisplay = (history: HistoryItem[]) => {
    return history.map((item) => {
      if (item.action_type === 'signal_purchase') {
        return `Round ${item.round}: Bought ${item.signal_type} signal in ${item.market} → [${item.signal_low}-${item.signal_high}] (${item.tokens_spent} tokens)`;
      } else if (item.action_type === 'product_launch') {
        return `Round ${item.round}: Launched product in ${item.market} at Price ${item.price} and Quality ${item.quality} → Profit: ${item.profit?.toFixed(2)} (${item.tokens_spent} tokens)`;
      } else if (item.action_type === 'equity_plan') {
        return `Round ${item.round}: Equity plan for ${item.equity_percentage}%, received ${item.equity_tokens_earned} tokens`;
      } else if (item.action_type === 'sub_purchase') {
        // Parse plan details from signal_type field
        const planDetails = item.signal_type?.split('_') || [];
        const planName = planDetails[0] || 'Unknown';
        const tokens = planDetails[1] || '0';
        return `Round ${item.round}: Purchased ${planName} subscription plan, received ${tokens} subscription tokens`;
      }
      return `Round ${item.round}: ${item.action_type}`;
    });
  };

  const fetchStatus = useCallback(async () => {
    try {
      const response = await axios.get(`${serverUrl}/sandbox/status?round=${status?.round || 1}`, { withCredentials: true });
      setStatus(response.data);
      setHasLaunched(!!response.data.launch);
      setFeedbackMessage(undefined);
    } catch (error: any) {
      console.error("Error fetching sandbox status:", error);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  if (!status) return <div className="p-4">Loading...</div>;

  return (
    <div className="flex flex-col min-h-screen">
      <div className="bg-yellow-300 text-black text-center p-2 text-sm font-bold dark:bg-yellow-700">
        Practice Only – This Will Not Affect Your Score.
      </div>
      <main className="flex flex-grow flex-col md:flex-row">
        <LeftPanel
          userId={status.user_id}
          onBuySignal={handleBuySignal}
          hint={hint}
          onEquityPlanSubmit={handleEquityPlanSubmit}
          onSubscriptionBought={fetchStatus}
        />

        <CenterPanel
          price={price}
          quality={quality}
          setPrice={setPrice}
          setQuality={setQuality}
          selectedMarket={selectedMarket}
          setSelectedMarket={setSelectedMarket}
          onLaunch={onLaunch}
          hasLaunched={hasLaunched}
          feedbackMessage={feedbackMessage}
          tokensRemaining={status.tokens_remaining}
        />

        <RightPanel
          userId={status.user_id}
          tokensRemaining={status.tokens_remaining}
          subscriptionTokens={status.subscription_tokens}
          currentRound={status.round}
          totalRounds={status.total_rounds}
          signals={status.signals.map((s) => ({
            signal_type: s.signal_type,
            low: s.signal_low,
            high: s.signal_high,
            cost: 0,
          }))}
          actionsTaken={formatHistoryForDisplay(status.history)}
          onNextRound={onNextRound}
          canProceed={true}
          hasLaunched={hasLaunched}
        />
      </main>
    </div>
  );
}
