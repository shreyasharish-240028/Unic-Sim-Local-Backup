"use client";

import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import LeftPanel from "../components/left-panel";
import CenterPanel from "../components/center-panel";
import RightPanel from "../components/right-panel";
import DiagramWithCaption from "@/app/components/AdvisorySignalDiagram";

const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || "http://157.173.204.144:5001/api";

interface HistoryItem {
  action_type: string;
  round: number;
  market: string;
  signal_type?: string;
  signal_value?: number;
  price?: number;
  quality?: number;
  price_a?: number;  // Market A price for dual launches
  quality_a?: number;  // Market A quality for dual launches
  price_b?: number;  // Market B price for dual launches
  quality_b?: number;  // Market B quality for dual launches
  revenue?: number;
  cost?: number;
  profit?: number;
  market_share?: number;
  tokens_spent: number;
  timestamp: string;
  equity_percentage?: number;
  equity_tokens_earned?: number;
  equity_tokens_received?: number;
  equity_tokens_deducted?: number;
}

interface StatusResponse {
  round: number;
  total_rounds: number;
  user_id: number;
  tokens_remaining: number;
  subscription_tokens: number;
  equity_plan_submitted: boolean;
  signals: { signal_type: string; market: string; signal_value: number; cost: number }[];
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

interface Signal {
  signal_type: string;
  market: string;
  signal_value: number;
  cost: number;
}

interface SignalHistoryItem {
  round: number;
  market: string;
  signal_type: string;
  signal_value: number;
}


function getDisplaySignalName(signalTypeKey: string) {
  if (signalTypeKey.startsWith('price')) return 'Price';
  if (signalTypeKey.startsWith('quality')) return 'Quality';
  if (signalTypeKey.startsWith('demand')) return 'Demand';
  return signalTypeKey;
}

const markets = ["Market A", "Market B"];
const signals = ["Price Signal", "Quality Signal", "Demand Signal"];

export default function SandboxPage() {
  const [price, setPrice] = useState<number | "">("");
  const [quality, setQuality] = useState<number | "">("");
  const [selectedMarket, setSelectedMarket] = useState<string>("Market A");

  const [feedbackMessage, setFeedbackMessage] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [hasLaunched, setHasLaunched] = useState<boolean>(false);
  const [launchOrSkipClicked, setLaunchOrSkipClicked] = useState<boolean>(false);
  const [signalHistory, setSignalHistory] = useState<SignalHistoryItem[]>([]);

  const [hint, setHint] = useState<string | null>(null);
  const [equityPlanSubmitted, setEquityPlanSubmitted] = useState<boolean>(false);
  const router = useRouter();

  // Remove getPersistedState from useState initializers
  const [stage, setStage] = useState<'signal-selection' | 'product-launch'>('signal-selection');
  const [signalSelectionComplete, setSignalSelectionComplete] = useState(false);
  const [persistedRound, setPersistedRound] = useState(1);

  // Fetch signal history
  const fetchSignalHistory = useCallback(async () => {
    try {
      const response = await axios.get(`${serverUrl}/sandbox/signal-history`, {
        withCredentials: true,
      });
      console.log('Fetched signal history:', response.data.signal_history);
      setSignalHistory(response.data.signal_history || []);
    } catch (error) {
      console.error('Error fetching signal history:', error);
      setSignalHistory([]);
    }
  }, []);

  // Fetch signal history when component mounts
  useEffect(() => {
    fetchSignalHistory();
  }, [fetchSignalHistory]);

  

  // On mount, update state from localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const persistedStage = localStorage.getItem('sandbox-current-stage');
      if (persistedStage === 'signal-selection' || persistedStage === 'product-launch') {
        setStage(persistedStage);
        setSignalSelectionComplete(persistedStage === 'product-launch');
      }
      const roundStr = localStorage.getItem('sandbox-current-round');
      if (roundStr) setPersistedRound(parseInt(roundStr));
    }
  }, []);
  
  const [selectedSignals, setSelectedSignals] = useState<{ [market: string]: Set<string> }>(
    () => Object.fromEntries(markets.map(m => [m, new Set()]))
  );
  const [signalPrices, setSignalPrices] = useState<{ [market: string]: { [signal: string]: number } }>(
    () => Object.fromEntries(markets.map(m => [m, Object.fromEntries(signals.map(s => [s, 1]))]))
  );

  // Persist stage changes to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('sandbox-current-stage', stage);
    }
  }, [stage]);

  // Persist round changes to localStorage
  useEffect(() => {
    if (status && typeof window !== 'undefined') {
      localStorage.setItem('sandbox-current-round', status.round.toString());
    }
  }, [status]);

  // Check completion status on mount
  useEffect(() => {
    const checkCompletion = async () => {
      try {
        const response = await axios.get(`${serverUrl}/sandbox/check-completion`, {
          withCredentials: true,
        });
        
        if (response.data.completed) {
          // Clear localStorage when simulation is completed
          if (typeof window !== 'undefined') {
            localStorage.removeItem('sandbox-current-round');
            localStorage.removeItem('sandbox-current-stage');
          }
          router.push('/sandbox-summary');
        }
      } catch (error) {
        console.error("Error checking completion status:", error);
      }
    };

    checkCompletion();
  }, [router, status]);

  // Initial fetch on mount with persisted round
  useEffect(() => {
    axios
      .get(`${serverUrl}/sandbox/status?round=${persistedRound}`, { withCredentials: true })
      .then((res) => {
        setStatus(res.data);
        setHasLaunched(!!res.data.launch);
        setFeedbackMessage(undefined);
        setEquityPlanSubmitted(res.data.equity_plan_submitted);
      })
      .catch((err) => {
        console.error("Initial status error:", err);
        // If the persisted round doesn't exist, fall back to round 1
        if (err.response?.status === 404) {
          axios
            .get(`${serverUrl}/sandbox/status?round=1`, { withCredentials: true })
            .then((res) => {
              setStatus(res.data);
              setHasLaunched(!!res.data.launch);
              setFeedbackMessage(undefined);
              setEquityPlanSubmitted(res.data.equity_plan_submitted);
            })
            .catch((fallbackErr) => console.error("Fallback status error:", fallbackErr));
        }
      });
  }, [persistedRound]);

  // Signal selection logic 
  const handleSignalToggle = (market: string, signal: string) => {
    setSelectedSignals(prev => {
      const newSelected = { ...prev };
      const set = new Set(newSelected[market]);
      if (set.has(signal)) {
        set.delete(signal);
      } else {
        set.add(signal);
      }
      newSelected[market] = set;
      return newSelected;
    });
  };

  useEffect(() => {
    setSignalPrices(() => {
      const newPrices: { [market: string]: { [signal: string]: number } } = {};
      // Calculate total number of selected signals across all markets
      const totalSelected = markets.reduce((sum, market) => sum + (selectedSignals[market]?.size || 0), 0);
      for (const market of markets) {
        newPrices[market] = {};
        for (const signal of signals) {
          newPrices[market][signal] = 1 + totalSelected;
        }
      }
      return newPrices;
    });
  }, [selectedSignals]);

  const handleConfirmSignals = async () => {
    if (!status) return;
    const newSignals: SignalHistoryItem[] = [];
    
    for (const market of markets) {
      for (const signal of selectedSignals[market]) {
        try {
          // Compose the correct signal_type key for the backend
          const signalTypeKey = `${signal.toLowerCase().replace(' signal', '')}_market_${market.split(' ')[1]}`;
          const response = await axios.post(
            `${serverUrl}/sandbox/buy-signal`,
            {
              round: status.round,
              market,
              signal_type: signalTypeKey,
            },
            { withCredentials: true }
          );
          const data = response.data;
          
          newSignals.push({
            round: status.round,
            market,
            signal_type: signal,
            signal_value: data.signal_value
          });
        } catch (error: unknown) {
          const errorMessage = error instanceof Error ? error.message : "Failed to buy signal.";
          console.error('Signal purchase error:', errorMessage);
        }
      }
    }
    
    // Update signal history with new signals
    setSignalHistory(prev => [...prev, ...newSignals]);
    
    setStage('product-launch');
    setSignalSelectionComplete(true);
    
    // Persist the stage change
    if (typeof window !== 'undefined') {
      localStorage.setItem('sandbox-current-stage', 'product-launch');
    }
    
    // Update status to reflect token changes
    await fetchStatus();
  };

  const handleSkipSignals = () => {
    setStage('product-launch');
    setSignalSelectionComplete(true);
    
    // Persist the stage change
    if (typeof window !== 'undefined') {
      localStorage.setItem('sandbox-current-stage', 'product-launch');
    }
  };

  const handleEquityPlanSubmit = async (data: { tokensReceived: number; tokensDeducted: number }) => {
    try {
      // The equity plan component already made the POST request, so we just need to update the UI
      setHint(`Equity plan submitted: You received ${data.tokensReceived} tokens.`);

      // Refresh status to update token count
      const refreshed = await axios.get(`${serverUrl}/sandbox/status?round=${status?.round || 1}`, {
        withCredentials: true,
      });
      setStatus(refreshed.data);
      setEquityPlanSubmitted(true);
    } catch (error: unknown) {
      console.error("Equity plan error:", error);
      let errorMessage = "Failed to submit equity plan.";
      
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        const backendError = error.response.data.error;
        if (backendError.includes("already submitted")) {
          errorMessage = "You have already submitted an equity plan.";
        } else {
          errorMessage = backendError;
        }
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      setHint(errorMessage);
    }
  };

  async function onLaunch(market: string, price: number, quality: number, priceA?: number, qualityA?: number, priceB?: number, qualityB?: number) {
    if (!status) return;

    try {
      let requestData: Record<string, unknown> = {
        round: status.round,
        market,
      };

      // Handle dual market launch
      if (market === "Market A and B") {
        requestData = {
          round: status.round,
          market: "Market A and B",
          price_a: priceA,
          quality_a: qualityA,
          price_b: priceB,
          quality_b: qualityB,
        };
      } else {
        // Single market launch
        requestData = {
          round: status.round,
          market,
          price,
          quality,
        };
      }

      const response = await axios.post(
        `${serverUrl}/sandbox/launch-product`,
        requestData,
        {
          withCredentials: true,
        }
      );

      // Check if there's a revenue message from the backend
      if (response.data.message) {
        setFeedbackMessage(response.data.message);
      } else {
        setFeedbackMessage("Product launched successfully!");
      }
      setHasLaunched(true);

      const refreshed = await axios.get(`${serverUrl}/sandbox/status?round=${status.round}`, {
        withCredentials: true,
      });
      setStatus(refreshed.data);
    } catch (error: unknown) {
      let errorMessage = "Launch failed.";
      
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        const backendError = error.response.data.error;
        
        // Handle specific error cases with user-friendly messages
        if (backendError.includes("Insufficient tokens")) {
          const required = error.response.data.required || 0;
          const available = error.response.data.available || 0;
          errorMessage = `Insufficient tokens. You need ${required} tokens but only have ${available.toFixed(2)} tokens remaining.`;
        } else if (backendError.includes("Already launched")) {
          errorMessage = "You have already launched a product in this round.";
        } else if (backendError.includes("Missing required fields")) {
          errorMessage = "Please fill in all required fields for the launch.";
        } else {
          errorMessage = backendError;
        }
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      setFeedbackMessage(errorMessage);
    }
  }

  async function onLaunchWithResponse(market: string, price: number, quality: number, priceA?: number, qualityA?: number, priceB?: number, qualityB?: number) {
    if (!status) return { revenue: 0 };

    try {
      let requestData: Record<string, unknown> = {
        round: status.round,
        market,
      };

      // Handle dual market launch
      if (market === "Market A and B") {
        requestData = {
          round: status.round,
          market: "Market A and B",
          price_a: priceA,
          quality_a: qualityA,
          price_b: priceB,
          quality_b: qualityB,
        };
      } else {
        // Single market launch
        requestData = {
          round: status.round,
          market,
          price,
          quality,
        };
      }

      const response = await axios.post(
        `${serverUrl}/sandbox/launch-product`,
        requestData,
        {
          withCredentials: true,
        }
      );

      // Check if there's a revenue message from the backend
      if (response.data.message) {
        setFeedbackMessage(response.data.message);
      } else {
        setFeedbackMessage("Product launched successfully!");
      }
      setHasLaunched(true);

      const refreshed = await axios.get(`${serverUrl}/sandbox/status?round=${status.round}`, {
        withCredentials: true,
      });
      setStatus(refreshed.data);

      // Return the revenue from the response
      return { 
        revenue: response.data.revenue || response.data.total_revenue || 0,
        market_a_revenue: response.data.market_a_revenue || 0,
        market_b_revenue: response.data.market_b_revenue || 0
      };
    } catch (error: unknown) {
      let errorMessage = "Launch failed.";
      
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        const backendError = error.response.data.error;
        
        // Handle specific error cases with user-friendly messages
        if (backendError.includes("Insufficient tokens")) {
          const required = error.response.data.required || 0;
          const available = error.response.data.available || 0;
          errorMessage = `Insufficient tokens. You need ${required} tokens but only have ${available.toFixed(2)} tokens remaining.`;
        } else if (backendError.includes("Already launched")) {
          errorMessage = "You have already launched a product in this round.";
        } else if (backendError.includes("Missing required fields")) {
          errorMessage = "Please fill in all required fields for the launch.";
        } else {
          errorMessage = backendError;
        }
      } else if (error instanceof Error) {
        errorMessage = error.message;
      }
      
      setFeedbackMessage(errorMessage);
      return { revenue: 0 };
    }
  }

  const fetchStatus = useCallback(async () => {
    try {
      // Use the current status round if available, otherwise use persisted round
      const currentRound = status?.round || persistedRound;
      const response = await axios.get(`${serverUrl}/sandbox/status?round=${currentRound}`, { withCredentials: true });
      setStatus(response.data);
      setHasLaunched(!!response.data.launch);
      setFeedbackMessage(undefined);
      setEquityPlanSubmitted(response.data.equity_plan_submitted);
    } catch (error: unknown) {
      console.error("Error fetching sandbox status:", error);
    }
  }, [status?.round, persistedRound]);

  // Convert history data to display format
  const formatHistoryForDisplay = (history: HistoryItem[]) => {
    return history.map((item) => {
      if (item.action_type === 'signal_purchase') {
        return `Round ${item.round}: Bought ${getDisplaySignalName(item.signal_type || '')} signal in ${item.market} → Value: ${item.signal_value?.toFixed(2) ?? "N/A"} (${item.tokens_spent.toFixed(2)} tokens)`;
      } else if (item.action_type === 'product_launch') {
        if (item.market === "Market A and B" && item.price_a !== undefined && item.quality_a !== undefined && item.price_b !== undefined && item.quality_b !== undefined) {
          // Dual market launch
          return `Round ${item.round}: Launched in Market A (Price ${item.price_a}, Quality ${item.quality_a}) and Market B (Price ${item.price_b}, Quality ${item.quality_b}) → Revenue: ${item.revenue?.toFixed(2)} (${item.tokens_spent.toFixed(2)} tokens)`;
        } else {
          // Single market launch
          return `Round ${item.round}: Launched product in ${item.market} at Price ${item.price} and Quality ${item.quality} → Revenue: ${item.revenue?.toFixed(2)} (${item.tokens_spent.toFixed(2)} tokens)`;
        }
      } else if (item.action_type === 'equity_plan') {
        const tokensEarned = (typeof item.equity_tokens_received === 'number' && !isNaN(item.equity_tokens_received)) 
          ? item.equity_tokens_received.toFixed(0) 
          : 'N/A';
        const tokensDeducted = (typeof item.equity_tokens_deducted === 'number' && !isNaN(item.equity_tokens_deducted)) 
          ? item.equity_tokens_deducted.toFixed(0) 
          : '0';
        return `Round ${item.round}: Equity plan - received ${tokensEarned} tokens, will deduct ${tokensDeducted} tokens at the end`;
      } else if (item.action_type === 'sub_purchase') {

        const planDetails = item.signal_type?.split('_') || [];
        const planName = planDetails[0] || 'Unknown';
        const tokens = planDetails[1] || '0';
        return `Round ${item.round}: Purchased ${planName} subscription plan, received ${tokens} subscription tokens`;
      } else if (item.action_type === 'round_advancement') {
        return `Round ${item.round - 1}: Advanced to next round (${item.tokens_spent.toFixed(2)} token)`;
      }
      return `Round ${item.round}: ${item.action_type}`;
    });
  };

  async function onNextRound() {
    if (!status) return;
    
    try {
      // Call the advance-round endpoint to deduct 1 token
      const response = await axios.post(
        `${serverUrl}/sandbox/advance-round`,
        { current_round: status.round },
        { withCredentials: true }
      );

      // Fetch the updated status to get the new history
      const refreshed = await axios.get(`${serverUrl}/sandbox/status?round=${response.data.new_round}`, {
        withCredentials: true,
      });
      setStatus(refreshed.data);
      
      // Reset UI state
      const newRound = response.data.new_round;
      setPersistedRound(newRound);
      setStage('signal-selection');
      setSignalSelectionComplete(false);
      setHasLaunched(false);
      setLaunchOrSkipClicked(false);
      setPrice("");
      setQuality("");
      setSelectedMarket("Market A");
      setFeedbackMessage(undefined);
      setSelectedSignals(Object.fromEntries(markets.map(m => [m, new Set()])));
      setSignalPrices(Object.fromEntries(markets.map(m => [m, Object.fromEntries(signals.map(s => [s, 1]))])));
      setEquityPlanSubmitted(false);
      
      // Persist the new round and stage
      if (typeof window !== 'undefined') {
        localStorage.setItem('sandbox-current-round', newRound.toString());
        localStorage.setItem('sandbox-current-stage', 'signal-selection');
      }
    } catch (error: unknown) {
      console.error("Error advancing to next round:", error);
      let errorMessage = "Failed to advance to next round.";
      
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        errorMessage = error.response.data.error;
      }
      
      setFeedbackMessage(errorMessage);
    }
  }

  if (!status) return <div className="p-4">Loading...</div>;



  // If signal selection is not complete, show only the signal selection page
  if (!signalSelectionComplete) {
    return (
      <div className="flex flex-col min-h-screen">
        <div className="bg-yellow-300 text-black text-center p-2 text-lg font-bold dark:bg-yellow-700">
          Practice Only – This Will Not Affect Your Score.
        </div>

        {/* FLEX ADJUSTMENTS FOR DIAGRAM */}

        <main className="flex flex-col lg:flex-row flex-1 p-4 lg:p-8 space-y-6 lg:space-y-0 lg:space-x-6">
          <div className="w-full lg:w-1/2">
            <LeftPanel
              userId={status.user_id}
              onSignalToggle={handleSignalToggle}
              selectedSignals={selectedSignals}
              signalPrices={signalPrices}
              onConfirmSignals={handleConfirmSignals}
              onSkipSignals={handleSkipSignals}
              disabled={false}
              hint={hint}
              onEquityPlanSubmit={handleEquityPlanSubmit}
              onSubscriptionBought={fetchStatus}
              tokensRemaining={status.tokens_remaining}
              subscriptionTokens={status.subscription_tokens}
              equityPlanSubmitted={equityPlanSubmitted}
              round={status.round}
              endpoint="sandbox"
            />
          </div>
          {/* SIGNAL DIAGRAM AND CAPTION */}
          <div className="w-full lg:w-1/2 flex items-center justify-center p-4">
            <DiagramWithCaption
              src= "/images/SandboxPicture1.png"
              alt= "Color Code for Signal ranges"
              containerClassName= "w-full"
              wrapperClassName= "w-full"
            />
          </div>
        </main>
      </div>
    );
  }

  // Main sandbox UI after signal selection
  return (
    <div className="flex flex-col min-h-screen">
      <div className="bg-yellow-300 text-black text-center p-2 text-lg font-bold dark:bg-yellow-700">
        Practice Only – This Will Not Affect Your Score.
      </div>
      <main className="flex flex-grow flex-col md:flex-row">
        <div className="flex-1 flex justify-center p-4 border-r border-gray-200 dark:border-gray-700">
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
            disabled={stage !== 'product-launch'}
            totalRevenue={status.history.filter(h => h.action_type === 'product_launch' && typeof h.revenue === 'number').reduce((sum, h) => sum + (h.revenue || 0), 0)}
            actionsTaken={formatHistoryForDisplay(status.history)}
            setLaunchOrSkipClicked={setLaunchOrSkipClicked}
            currentRound={status.round}
            onLaunchWithResponse={onLaunchWithResponse}
          />
        </div>
        <div className="flex-1">
          <RightPanel
            key={`signal-history-${signalHistory.length}-${JSON.stringify(signalHistory)}`}
            userId={status.user_id}
            tokensRemaining={status.tokens_remaining}
            subscriptionTokens={status.subscription_tokens}
            currentRound={status.round}
            totalRounds={status.total_rounds}
            signals={signalHistory.map(item => ({
              signal_type: item.signal_type,
              market: item.market,
              signal_value: item.signal_value
            }))}
            onNextRound={onNextRound}
            canProceed={launchOrSkipClicked}
            disabled={stage !== 'product-launch'}
            totalRevenue={status.history.filter(h => h.action_type === 'product_launch' && typeof h.revenue === 'number').reduce((sum, h) => sum + (h.revenue || 0), 0)}
            launchOrSkipClicked={launchOrSkipClicked}
          />
        </div>
      </main>
    </div>
  );
}
