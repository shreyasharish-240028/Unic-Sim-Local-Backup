"use client";

import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import LeftPanel from "../components/left-panel";
import CenterPanel from "../components/center-panel";
import RightPanel from "../components/right-panel";
import DiagramWithCaption from "@/app/components/AdvisorySignalDiagram";
import NormalDistExplanation from "../components/normal-distribution";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion" 

const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || "http://157.173.204.144:5001/api";

const markets = ["Market A", "Market B"];
const signals = ["Price Signal", "Quality Signal", "Demand Signal"];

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
  revenue_a?: number;
  revenue_b?: number;
  cost?: number;
  profit?: number;
  market_share?: number;
  tokens_spent: number;
  timestamp: string;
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
  plan_type: number;
  signals: { signal_type: string; market: string; signal_value: number }[];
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


interface SignalHistoryItem {
  round: number;
  market: string;
  signal_type: string;
  signal_value: number;
}

// Helper to map backend signal_type keys to user-friendly names
function getDisplaySignalName(signalTypeKey: string) {
  if (signalTypeKey.startsWith('price')) return 'Price';
  if (signalTypeKey.startsWith('quality')) return 'Quality';
  if (signalTypeKey.startsWith('demand')) return 'Demand';
  return signalTypeKey;
}

export default function ExperimentPage() {
  const [price, setPrice] = useState<number | "">("");
  const [quality, setQuality] = useState<number | "">("");
  const [selectedMarket, setSelectedMarket] = useState<string>("Market A");

  const [feedbackMessage, setFeedbackMessage] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [hasLaunched, setHasLaunched] = useState<boolean>(false);
  const [launchOrSkipClicked, setLaunchOrSkipClicked] = useState<boolean>(false);
  const [signalHistory, setSignalHistory] = useState<SignalHistoryItem[]>([]);

  const [hint, setHint] = useState<string | null>(null);
  const router = useRouter();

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
  const [signalPrices, setSignalPrices] = useState<{ [market: string]: { [signal: string]: number } }>(
    () => Object.fromEntries(markets.map(m => [m, Object.fromEntries(signals.map(s => [s, 1]))]))
  );
  const [signalSelectionComplete, setSignalSelectionComplete] = useState(() => {
    return getPersistedState().stage === 'product-launch';
  });
  const [equityPlanSubmitted, setEquityPlanSubmitted] = useState<boolean>(false);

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

  // Fetch signal history when component mounts
  useEffect(() => {
    fetchSignalHistory();
  }, [fetchSignalHistory]);

  // Persist stage changes to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('experiment-current-stage', stage);
    }
  }, [stage]);

  // Persist round changes to localStorage
  useEffect(() => {
    if (status && typeof window !== 'undefined') {
      localStorage.setItem('experiment-current-round', status.round.toString());
    }
  }, [status]);

  // Check completion status on mount
  useEffect(() => {
    const checkCompletion = async () => {
      try {
        const response = await axios.get(`${serverUrl}/experiment/check-completion`, {
          withCredentials: true,
        });
        
        if (response.data.completed) {
          // Clear localStorage when simulation is completed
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

  // Initial fetch on mount with persisted round
  useEffect(() => {
    const persistedState = getPersistedState();
    axios
      .get(`${serverUrl}/experiment/status?round=${persistedState.round}`, { withCredentials: true })
      .then((res) => {
        setStatus(res.data);
        setHasLaunched(!!res.data.launch);
        setFeedbackMessage(undefined);
        // Set equity plan submission status from backend
        setEquityPlanSubmitted(res.data.equity_plan_submitted);
      })
      .catch((err) => {
        console.error("Initial status error:", err);
        // If the persisted round doesn't exist, fall back to round 1
        if (err.response?.status === 404) {
          axios
            .get(`${serverUrl}/experiment/status?round=1`, { withCredentials: true })
            .then((res) => {
              setStatus(res.data);
              setHasLaunched(!!res.data.launch);
              setFeedbackMessage(undefined);
              // Set equity plan submission status from backend
              setEquityPlanSubmitted(res.data.equity_plan_submitted);
            })
            .catch((fallbackErr) => console.error("Fallback status error:", fallbackErr));
        }
      });
  }, []);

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
          const signalTypeKey = `${signal.toLowerCase().replace(' signal', '')}_market_${market.split(' ')[1]}`;
          const response = await axios.post(
            `${serverUrl}/experiment/buy-signal`,
            {
              round: status.round,
              market,
              signal_type: signalTypeKey,
              plan_type: status.plan_type || 0, 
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
      localStorage.setItem('experiment-current-stage', 'product-launch');
    }
    
    
    await fetchStatus();
  };

  const handleSkipSignals = () => {
    setStage('product-launch');
    setSignalSelectionComplete(true);
    
    // Persist the stage change
    if (typeof window !== 'undefined') {
      localStorage.setItem('experiment-current-stage', 'product-launch');
    }
  };

  const handleEquityPlanSubmit = async (data: { tokensReceived: number; tokensDeducted: number }) => {
    try {
      // The equity plan component already made the POST request, so we just need to update the UI
      setHint(`Equity plan submitted: You received ${data.tokensReceived} tokens.`);

      // Refresh status to update token count
      const refreshed = await axios.get(`${serverUrl}/experiment/status?round=${status?.round || 1}`, {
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
        `${serverUrl}/experiment/launch-product`,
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

      const refreshed = await axios.get(`${serverUrl}/experiment/status?round=${status.round}`, {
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
          let launchTypeMsg = '';
          if (market === 'Market A and B') {
            launchTypeMsg = 'Launching in both markets requires 8 tokens.';
          } else {
            launchTypeMsg = 'Launching in a single market requires 4 tokens.';
          }
          errorMessage = `Insufficient tokens. You need ${required} tokens but only have ${available.toFixed(2)} tokens remaining. ${launchTypeMsg}`;
        } else if (backendError.includes("already launched")) {
          errorMessage = "You have already launched a product in this round.";
        } else if (backendError.includes("required fields")) {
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
        `${serverUrl}/experiment/launch-product`,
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

      const refreshed = await axios.get(`${serverUrl}/experiment/status?round=${status.round}`, {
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
        
        if (backendError.includes("Insufficient tokens")) {
          const required = error.response.data.required || 0;
          const available = error.response.data.available || 0;
          let launchTypeMsg = '';
          if (market === 'Market A and B') {
            launchTypeMsg = 'Launching in both markets requires 8 tokens.';
          } else {
            launchTypeMsg = 'Launching in a single market requires 4 tokens.';
          }
          errorMessage = `Insufficient tokens. You need ${required} tokens but only have ${available.toFixed(2)} tokens remaining. ${launchTypeMsg}`;
        } else if (backendError.includes("already launched")) {
          errorMessage = "You have already launched a product in this round.";
        } else if (backendError.includes("required fields")) {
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

  async function onNextRound() {
    if (!status || status.round >= status.total_rounds) return;
    
    try {
      // Call the advance-round endpoint to deduct 1 token
      const response = await axios.post(
        `${serverUrl}/experiment/advance-round`,
        { current_round: status.round },
        { withCredentials: true }
      );

      // Fetch the updated status to get the new history
      const refreshed = await axios.get(`${serverUrl}/experiment/status?round=${response.data.new_round}`, {
        withCredentials: true,
      });
      setStatus(refreshed.data);
      
      // Reset UI state
      setFeedbackMessage(undefined);
      setHasLaunched(false);
      setLaunchOrSkipClicked(false);
      setHint(null);
      setPrice("");
      setQuality("");
      setSelectedMarket("Market A");
      setStage('signal-selection');
      setSelectedSignals(Object.fromEntries(markets.map(m => [m, new Set()])));
      setSignalSelectionComplete(false);
      
      // Persist the new round and stage
      if (typeof window !== 'undefined') {
        localStorage.setItem('experiment-current-round', response.data.new_round.toString());
        localStorage.setItem('experiment-current-stage', 'signal-selection');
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

  const formatHistoryForDisplay = (history: HistoryItem[]) => {
  return history.map((item) => {
    const tokensSpentStr =
      typeof item.tokens_spent === "number" && !isNaN(item.tokens_spent)
        ? item.tokens_spent.toFixed(2)
        : "N/A";

    switch (item.action_type) {
      case "signal_purchase": {
        const valueStr =
          typeof item.signal_value === "number" && !isNaN(item.signal_value)
            ? item.signal_value.toFixed(2)
            : "N/A";
        return `Round ${item.round}: Bought ${getDisplaySignalName(
          item.signal_type || ""
        )} signal in ${item.market} → Value: ${valueStr} (${tokensSpentStr} tokens)`;
      }

      case "product_launch": {
        if (
          item.market === "Market A and B" &&
          item.price_a !== undefined &&
          item.quality_a !== undefined &&
          item.price_b !== undefined &&
          item.quality_b !== undefined
        ) {
          // Dual market launch
          return `Round ${item.round}: Product Launch
            Market A: Price: ${item.price_a}, Quality: ${item.quality_a} → Revenue: ${
            typeof item.revenue_a === "number" && !isNaN(item.revenue_a)
              ? item.revenue_a.toFixed(2)
              : "N/A"
          }
            Market B: Price: ${item.price_b}, Quality: ${item.quality_b} → Revenue: ${
            typeof item.revenue_b === "number" && !isNaN(item.revenue_b)
              ? item.revenue_b.toFixed(2)
              : "N/A"
          }
            Total Revenue: ${
              typeof item.revenue === "number" && !isNaN(item.revenue)
                ? item.revenue.toFixed(2)
                : "N/A"
            } (Tokens spent: ${tokensSpentStr})`;
                  } else {
                    // Single market launch
                    return `Round ${item.round}: Product Launch
            ${item.market}: Price: ${item.price}, Quality: ${item.quality} → Revenue: ${
            typeof item.revenue === "number" && !isNaN(item.revenue)
              ? item.revenue.toFixed(2)
              : "N/A"
          } (Tokens spent: ${tokensSpentStr})`;
        }
      }

      case "equity_plan": {
        const tokensEarned =
          typeof item.equity_tokens_received === "number" &&
          !isNaN(item.equity_tokens_received)
            ? item.equity_tokens_received.toFixed(0)
            : "N/A";
        const tokensDeducted =
          typeof item.equity_tokens_deducted === "number" &&
          !isNaN(item.equity_tokens_deducted)
            ? item.equity_tokens_deducted.toFixed(0)
            : "0";
        return `Round ${item.round}: Equity plan - received ${tokensEarned} tokens, will deduct ${tokensDeducted} tokens at the end`;
      }

      case "sub_purchase": {
        const planDetails = item.signal_type?.split("_") || [];
        const planName = planDetails[0] || "Unknown";
        const tokens = planDetails[1] || "0";
        const sub_cost = item.tokens_spent
        return `Round ${item.round}: Purchased ${planName} plan for ${sub_cost} tokens, received ${tokens} subscription tokens`;
      }

      case "round_advancement": {
        return `Round ${item.round - 1}: Advanced to next round (${tokensSpentStr} tokens)`;
      }

      default:
        return `Round ${item.round}: ${item.action_type}`;
    }
  });
};


  const fetchStatus = useCallback(async () => {
    try {
      // Use the current status round if available, otherwise use persisted round
      const currentRound = status?.round || getPersistedState().round;
      const response = await axios.get(`${serverUrl}/experiment/status?round=${currentRound}`, { withCredentials: true });
      setStatus(response.data);
      setHasLaunched(!!response.data.launch);
      setFeedbackMessage(undefined);
      setEquityPlanSubmitted(response.data.equity_plan_submitted);
    } catch (error: unknown) {
      console.error("Error fetching experiment status:", error);
    }
  }, [status?.round]);

  if (!status) return <div className="p-4">Loading...</div>;

  // If signal selection is not complete, show only the signal selection page
  if (!signalSelectionComplete) {
    return (
      <div className="flex flex-col min-h-screen">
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
              round={status.round}
              equityPlanSubmitted={equityPlanSubmitted}
              endpoint="experiment"
            />
          </div>
            <div className="w-full max-w-3xl mx-auto">
            <Accordion
              type="single"
              collapsible
              defaultValue="graph2"
              className="w-full"
            >
              <AccordionItem value="graph1" className="w-full">
                <AccordionTrigger className="w-full">
                  Normal Distribution of Advisory Signals
                </AccordionTrigger>
                <AccordionContent>
                  <NormalDistExplanation />
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="graph2" className="w-full">
                <AccordionTrigger className="w-full">
                  Probability Intervals Around a Given Signal (x)
                </AccordionTrigger>
                <AccordionContent>
                  <DiagramWithCaption
                    src="/images/ProbabilityofSignals.png"
                    alt="Probability Intervals Around a Given Signal (x)"
                    containerClassName="mb-6 w-full"
                    wrapperClassName="w-full"
                  />
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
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
            summaryRoute="/experiment-summary"
            launchOrSkipClicked={launchOrSkipClicked}
          />
        </div>
      </main>
    </div>
  );
} 