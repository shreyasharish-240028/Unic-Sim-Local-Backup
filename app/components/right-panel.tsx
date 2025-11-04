"use client";

import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useRouter } from "next/navigation";
import React from "react";
import DiagramWithCaption from "@/app/components/AdvisorySignalDiagram";
import NormalDistExplanation from "./normal-distribution";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion" 


interface Signal {
  signal_type: string;
  market: string;
  signal_value: number;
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
  userPlan?: number; // 2 = Basic, 4 = Standard, 6 = Premium
}


function getDisplaySignalName(signalTypeKey: string) {

  const lowerSignalType = signalTypeKey.toLowerCase();
  if (lowerSignalType.includes('price')) return 'Price';
  if (lowerSignalType.includes('quality')) return 'Quality';
  if (lowerSignalType.includes('demand')) return 'Demand';
  return signalTypeKey;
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
}: RightPanelProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isNextRoundLoading, setIsNextRoundLoading] = useState(false);
  const router = useRouter();
  
  const isFinalRound = currentRound === totalRounds;

  
  const planType = userPlan ? (userPlan === 6 ? 0 : userPlan === 4 ? 1 : 2) : userId % 3;

  const handleFinishSimulation = React.useCallback(async () => {
    setIsLoading(true);
    try {
      
      router.push(summaryRoute);
    } catch (error) {
      console.error('Error navigating to summary:', error);
    } finally {
      setIsLoading(false);
    }
  }, [summaryRoute, router]);

  // Auto-redirect to finish simulation when tokens remaining is less than 1
  React.useEffect(() => {
    if (tokensRemaining < 3 && !isFinalRound) {
      handleFinishSimulation();
    }
  }, [tokensRemaining, isFinalRound, handleFinishSimulation]);

  return (
    <div className="relative p-6 w-full h-full bg-gray-50 dark:bg-gray-800">
      {disabled && (
        <div className="absolute inset-0 bg-gray-200 bg-opacity-60 z-10 flex items-center justify-center">
          <span className="text-lg font-semibold text-gray-500">Complete signal selection to continue</span>
        </div>
      )}
      <h2 className="text-2xl font-bold mb-6 text-gray-800 dark:text-white">Round {currentRound} Summary</h2>

      <div className="mb-6 space-y-2 text-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-900 p-4 rounded-lg shadow-sm">
        <p><strong>Tokens Remaining:</strong> {tokensRemaining.toFixed(2)}</p>
        {planType === 0 && (
          <p><strong>Subscription Tokens:</strong> {subscriptionTokens.toFixed(2)}</p>
        )}
       

        <p><strong>Rounds:</strong> {currentRound} / {totalRounds}</p>
        <p><strong>Revenue:</strong> {totalRevenue.toFixed(2)}</p>
      </div>

       <div>
        {isFinalRound ? (
          <Button
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold shadow-lg transition-colors duration-200 disabled:opacity-50"
            disabled={isLoading || disabled}
            onClick={handleFinishSimulation}
          >
            {isLoading ? "Loading..." : "Finish Simulation"}
          </Button>
        ) : canProceed ? (
          <Button
            className="bg-black hover:bg-gray-700 text-white px-6 py-3 font-semibold shadow-lg transition-colors duration-200 disabled:opacity-50"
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
                  <th className="border-b border-gray-200 dark:border-gray-700 px-2 py-2 text-left font-semibold text-gray-700 dark:text-gray-300">Market</th>
                  <th className="border-b border-gray-200 dark:border-gray-700 px-2 py-2 text-left font-semibold text-gray-700 dark:text-gray-300">Signal Type</th>
                  <th className="border-b border-gray-200 dark:border-gray-700 px-2 py-2 text-left font-semibold text-gray-700 dark:text-gray-300">Values</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  // Group signals by market and type
                  const signalsByMarketAndType: { [market: string]: { [type: string]: Signal[] } } = {};
                  
                  signals.forEach(signal => {
                    if (!signalsByMarketAndType[signal.market]) {
                      signalsByMarketAndType[signal.market] = {};
                    }
                    

                    const baseType = signal.signal_type.toLowerCase().replace(/\s+signal/i, '');
                    
                    if (!signalsByMarketAndType[signal.market][baseType]) {
                      signalsByMarketAndType[signal.market][baseType] = [];
                    }
                    
                    signalsByMarketAndType[signal.market][baseType].push(signal);
                  });

                  const rows: React.JSX.Element[] = [];
                  

                  const marketOrder = ['Market A', 'Market B'];
                  const typeOrder = ['price', 'quality', 'demand'];
                  
                  marketOrder.forEach(market => {
                    if (signalsByMarketAndType[market]) {
                      typeOrder.forEach(type => {
                        if (signalsByMarketAndType[market][type]) {
                          const signalsOfType = signalsByMarketAndType[market][type];
                          const values = signalsOfType.map(s => s.signal_value !== undefined ? s.signal_value.toFixed(2) : 'N/A').join(', ');
                          
                          rows.push(
                            <tr key={`${market}-${type}`} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                              <td className="border-b border-gray-100 dark:border-gray-700 px-2 py-1 font-medium text-gray-900 dark:text-white">{market}</td>
                              <td className="border-b border-gray-100 dark:border-gray-700 px-2 py-1 capitalize text-gray-700 dark:text-gray-300">{getDisplaySignalName(type)}</td>
                              <td className="border-b border-gray-100 dark:border-gray-700 px-2 py-1 text-gray-700 dark:text-gray-300">
                                {values}
                              </td>
                            </tr>
                          );
                        }
                      });
                    }
                  });

                  return rows;
                })()}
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
