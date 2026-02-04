"use client";

import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useRouter } from "next/navigation";
import React from "react";
import DiagramWithCaption from "@/app/components/AdvisorySignalDiagram";
import NormalDistExplanation from "./normal-distribution";
import RightPanelSummaryStats from "./right-panel-summary-stats";
import RightPanelSignalsPurchased from "./right-panel-signals-purchased";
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

      <RightPanelSummaryStats
        tokensRemaining={tokensRemaining}
        subscriptionTokens={subscriptionTokens}
        currentRound={currentRound}
        totalRounds={totalRounds}
        totalRevenue={totalRevenue}
        planType={planType}
        activeSubscription={activeSubscription}
      />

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

      <RightPanelSignalsPurchased signals={signals} />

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