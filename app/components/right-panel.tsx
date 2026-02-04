"use client";

import { Button } from "@/components/ui/button";
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import React from "react";
import DiagramWithCaption from "@/app/components/AdvisorySignalDiagram";
import NormalDistExplanation from "./normal-distribution";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface Signal {
  signal_type: string;
  market: string;
  signal_value: number;
}

interface ActiveSubscription {
  active: boolean;
  start_round: number;
  duration_rounds: number;
  signals_per_round: number;
  remaining_rounds: number;
  signals_used_this_round: number;
}

interface RightPanelProps {
  userId: number;
  tokensRemaining: number;
  subscriptionTokens: number;
  currentRound: number;
  totalRounds: number;
  signals: Signal[];
  onNextRound: () => Promise<void>;
  canProceed: boolean;
  summaryRoute?: string;
  disabled?: boolean;
  totalRevenue: number;
  launchOrSkipClicked?: boolean;
  userPlan?: number; 
  planType?: number; 
  activeSubscription?: ActiveSubscription | null;
  markets?: string[]; 
}

function getDisplaySignalName(signalType: string) {
  const s = signalType.toLowerCase();
  if (s.includes("price") || s.includes("feature 1")) return "Feature 1";
  if (s.includes("quality") || s.includes("feature 2")) return "Feature 2";
  if (s.includes("demand")) return "Demand";
  return signalType;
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
  userPlan,
  planType: planTypeProp,
  activeSubscription,
}: RightPanelProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isNextRoundLoading, setIsNextRoundLoading] = useState(false);
  const router = useRouter();
  const isFinalRound = currentRound === totalRounds;

  const planType =
    planTypeProp ??
    (userPlan ? (userPlan === 6 ? 0 : userPlan === 4 ? 1 : 2) : userId % 3);

  const handleFinishSimulation = React.useCallback(async () => {
    setIsLoading(true);
    try {
      router.push(summaryRoute);
    } catch (error) {
      console.error("Error navigating to summary:", error);
    } finally {
      setIsLoading(false);
    }
  }, [summaryRoute, router]);

  React.useEffect(() => {
    if (tokensRemaining < 3 && !isFinalRound) {
      handleFinishSimulation();
    }
  }, [tokensRemaining, isFinalRound, handleFinishSimulation]);

  const groupedSignals = useMemo(() => {
    const signalsByMarketAndType: { [market: string]: { [type: string]: Signal[] } } = {};

    signals.forEach((signal) => {
      if (!signalsByMarketAndType[signal.market]) {
        signalsByMarketAndType[signal.market] = {};
      }

      const baseType = signal.signal_type.toLowerCase().replace(/\s+signal/i, "");
      if (!signalsByMarketAndType[signal.market][baseType]) {
        signalsByMarketAndType[signal.market][baseType] = [];
      }

      signalsByMarketAndType[signal.market][baseType].push(signal);
    });

    return signalsByMarketAndType;
  }, [signals]);

  return (
    <div className="relative p-6 w-full h-full bg-gray-50 dark:bg-gray-800">
      {disabled && (
        <div className="absolute inset-0 bg-gray-200 bg-opacity-60 z-10 flex items-center justify-center">
          <span className="text-lg font-semibold text-gray-500">
            Complete signal selection to continue
          </span>
        </div>
      )}
      <h2 className="text-2xl font-bold mb-6 text-gray-800 dark:text-white">Round {currentRound} Summary</h2>

      <div className="mb-6 space-y-2 text-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-900 p-4 rounded-lg shadow-sm">
        <p><strong>Tokens remaining:</strong> {tokensRemaining.toFixed(2)}</p>
        {planType === 0 && activeSubscription && (
          <>
            <p><strong>Active subscription:</strong> {activeSubscription.signals_per_round} signals/round x {activeSubscription.duration_rounds} rounds</p>
            <p><strong>Remaining covered rounds:</strong> {activeSubscription.remaining_rounds}</p>
          </>
        )}
        {planType === 0 && !activeSubscription && (
          <p><strong>Subscription Tokens:</strong> {subscriptionTokens.toFixed(2)}</p>
        )}
        <p><strong>Rounds:</strong> {currentRound} / {totalRounds}</p>
        <p><strong>Revenue:</strong> {totalRevenue.toFixed(2)}</p>
      </div>

      <div>
        {isFinalRound ? (
          <Button
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold shadow-lg transition-colors duration-200"
            disabled={isLoading || disabled}
            onClick={handleFinishSimulation}
          >
            {isLoading ? "Loading..." : "Finish Simulation"}
          </Button>
        ) : canProceed ? (
          <Button
            className="bg-black hover:bg-gray-700 text-white px-6 py-3 font-semibold shadow-lg transition-colors duration-200"
            disabled={!launchOrSkipClicked || isNextRoundLoading || tokensRemaining <= 0}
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
        ) : null}
      </div>

      <div className="mb-6 mt-6">
        <h3 className="text-lg font-semibold mb-3 text-gray-800 dark:text-white">Signals Purchased</h3>

        {signals.length > 0 ? (
          <div className="overflow-x-auto bg-white dark:bg-gray-900 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-gray-100 dark:bg-gray-800">
                  <th className="border-b border-gray-200 dark:border-gray-700 px-2 py-2 text-left font-semibold">Signal</th>
                  <th className="border-b border-gray-200 dark:border-gray-700 px-2 py-2 text-left font-semibold">Values</th>
                </tr>
              </thead>
              <tbody>
                
                {Object.keys(groupedSignals).sort().map((market) =>
                  Object.keys(groupedSignals[market]).sort().map((type) => {
                    const signalsOfType = groupedSignals[market][type];
                    const values = signalsOfType
                      .map((s) => s.signal_value?.toFixed(2) || "N/A")
                      .join(", ");

                    return (
                      <tr key={`${market}-${type}`} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                        <td className="border-b border-gray-100 dark:border-gray-700 px-2 py-1 capitalize">
                          {getDisplaySignalName(type)}
                        </td>
                        <td className="border-b border-gray-100 dark:border-gray-700 px-2 py-1">
                          {values}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-gray-500 italic bg-white dark:bg-gray-900 p-4 rounded-lg border border-gray-200 dark:border-gray-700">No signals purchased this round.</p>
        )}
      </div>

      <Accordion type="single" collapsible defaultValue="">
        <AccordionItem value="graph1">
          <AccordionTrigger>Normal Distribution of Advisory Signals</AccordionTrigger>
          <AccordionContent>
            <NormalDistExplanation />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="graph2">
          <AccordionTrigger>Probability Intervals Around a Given Signal (x)</AccordionTrigger>
          <AccordionContent>
            <DiagramWithCaption 
                src="/images/ProbabilityofSignals.png"
                alt="Color Code for Signal Ranges" 
                containerClassName="mb-6 w-full" 
                wrapperClassName="w-full" 
                />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}