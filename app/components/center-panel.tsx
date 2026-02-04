"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import MarketShareFormula from "@/app/components/MarketShareFormula";

const markets = ["Market 1"];

interface CenterPanelProps {
  price: number | "";
  quality: number | "";
  setPrice: (val: number | "") => void;
  setQuality: (val: number | "") => void;
  selectedMarket: string;
  setSelectedMarket: (val: string) => void;
  onLaunch: (market: string, price: number, quality: number, priceA?: number, qualityA?: number, priceB?: number, qualityB?: number) => Promise<void>;
  hasLaunched: boolean;
  feedbackMessage?: string;
  tokensRemaining: number;
  actionsTaken: string[];
  disabled?: boolean;
  totalRevenue: number;
  setLaunchOrSkipClicked?: (val: boolean) => void;
  currentRound?: number;
  onLaunchWithResponse?: (market: string, price: number, quality: number, priceA?: number, qualityA?: number, priceB?: number, qualityB?: number) => Promise<{ revenue: number; market_a_revenue?: number; market_b_revenue?: number }>;
}

export default function CenterPanel({
  price,
  quality,
  setPrice,
  setQuality,
  selectedMarket,
  setSelectedMarket,
  onLaunch,
  hasLaunched,
  feedbackMessage,
  tokensRemaining,
  actionsTaken = [],
  disabled = false,
  totalRevenue,
  setLaunchOrSkipClicked,
  currentRound,
  onLaunchWithResponse,
}: CenterPanelProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [showLaunchSuccess, setShowLaunchSuccess] = useState(false);
  const [launchRevenue, setLaunchRevenue] = useState<number>(0);
  const [showFullHistory, setShowFullHistory] = useState(false);
  const [skipLaunchClicked, setSkipLaunchClicked] = useState(false);

  // Filter actions by current round
  const filteredActions = currentRound && !showFullHistory 
    ? actionsTaken.filter(action => {
        
        const roundMatch = action.match(/Round (\d+):/);
        if (roundMatch) {
          const actionRound = parseInt(roundMatch[1]);
          return actionRound === currentRound;
        }
        return true; 
      })
    : actionsTaken;

  // Check if a product has been launched in the current round 
  const currentRoundActions = currentRound 
    ? actionsTaken.filter(action => {
        
        const roundMatch = action.match(/Round (\d+):/);
        if (roundMatch) {
          const actionRound = parseInt(roundMatch[1]);
          return actionRound === currentRound;
        }
        return false;
      })
    : [];

  const hasLaunchedInCurrentRound = currentRound && currentRoundActions.some(action => 
    action.includes('Launched product') || action.includes('Launched in Market')
  );

  const validPrice = typeof price === "number" && price > 0 && price <= 100;
  const validQuality = typeof quality === "number" && quality > 0 && quality <= 100;
  const hasEnoughTokens = tokensRemaining >= 3;
  const canLaunch = validPrice && validQuality && !hasLaunched && hasEnoughTokens && !disabled && !skipLaunchClicked;

  const handleLaunchClick = () => {
    setShowConfirm(true);
  };

  const handleSkipLaunch = () => {
    setSkipLaunchClicked(true);
    if (setLaunchOrSkipClicked) {
      setLaunchOrSkipClicked(true);
    }
  };

  const handleConfirmLaunch = async () => {
    const revenueBeforeLaunch = totalRevenue;
    let revenueEarned = 0;

    if (onLaunchWithResponse) {
      const response = await onLaunchWithResponse(selectedMarket, Number(price), Number(quality));
      revenueEarned = response.revenue;
    } else {
      await onLaunch(selectedMarket, Number(price), Number(quality));
      revenueEarned = totalRevenue - revenueBeforeLaunch;
    }

    setLaunchRevenue(revenueEarned);
    setShowConfirm(false);
    setShowLaunchSuccess(true);
    if (setLaunchOrSkipClicked) {
      setLaunchOrSkipClicked(true);
    }
  };

  const getLaunchDescription = () =>
    `Feature 1: ${price}, Feature 2: ${quality}`;


  return (
    <div className="relative p-6 bg-white space-y-6 w-full max-w-2xl rounded-lg dark:bg-gray-900">
      {disabled && (
        <div className="absolute inset-0 bg-gray-200 bg-opacity-60 z-10 flex items-center justify-center rounded-lg">
          <span className="text-lg font-semibold text-gray-500">Complete signal selection to continue</span>
        </div>
      )} 
        
          <h2 className="text-2xl font-bold text-center text-gray-800 dark:text-white">Product Configuration</h2>

          {hasLaunchedInCurrentRound && (
            <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <p className="text-blue-700 dark:text-blue-300 font-medium">
                Product already launched in this round. You can launch again in the next round.
              </p>
            </div>
          )}

          {/* Only show the form if a market is selected, not disabled, and no product launched in current round */}
          {selectedMarket && !hasLaunchedInCurrentRound ? (
            <>
              {/* Single Market Inputs */}
              <div className="border rounded-lg p-3 bg-gray-50 dark:bg-gray-800">
                  <div className="space-y-2">
                    {/* Feature 1 Input */}
                    <div>
                      <label className="block text-sm mb-1">Feature 1</label>
                      <Input
                        type="number"
                        placeholder="Enter value"
                        value={price}
                        min={0}
                        max={100}
                        disabled={disabled}
                        onWheel={(e) => e.currentTarget.blur()}
                        onChange={(e) => {
                          if (e.target.value === "") {
                            setPrice("");
                            return;
                          }

                          const value = Math.min(100, Math.max(0, Number(e.target.value)));
                          setPrice(value);
                        }}
                      />
                    </div>

                    {/* Feature 2 Input */}
                    <div>
                      <label className="block text-sm mb-1">Feature 2</label>
                     <Input
                        type="number"
                        placeholder="Enter value"
                        value={quality}
                        min={0}
                        max={100}
                        disabled={disabled}
                        onWheel={(e) => e.currentTarget.blur()}
                        onChange={(e) => {
                          if (e.target.value === "") {
                            setQuality("");
                            return;
                          }

                          const value = Math.min(100, Math.max(0, Number(e.target.value)));
                          setQuality(value);
                        }}
                      />
                    </div>
                  </div>
                </div>

              {/* Launch Button with Confirmation */}
              <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
                <DialogTrigger asChild>
                  <Button
                    className="w-full font-semibold text-white transition-colors bg-black hover:bg-gray-700"
                    disabled={!canLaunch}
                    onClick={handleLaunchClick}
                  >
                    Launch Product (costs 3 tokens)
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle className= "text-center">Confirm Launch</DialogTitle>
                  </DialogHeader>

                 <div className="space-y-2 text-gray-700">
                  <p><span className="font-semibold">Cost:</span> Launching this product will deduct 3 tokens from your balance.</p>
                  <p><span className="font-semibold">Competition:</span> Each product you launch will compete with others for customers.</p>
                  <p><span className="font-semibold">Market Fit:</span> The closer your chosen price and quality are to the market’s ideal values, the more customers you’ll attract and higher your profit.</p>
                </div>

                  <p><span className="font-semibold">Revenue Calculation:</span></p>
                  <MarketShareFormula />

                  <p> <span className="font-semibold">Reminder:</span> If your product is far from the ideal price or quality, you will attract fewer customers and earn less profit.</p>


                  <p className="mb-4">
                    Are you sure you want to launch your product with the following configuration? This action cannot be undone.
                  </p>
                  <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded">
                    <p className="text-sm font-medium">{getLaunchDescription()}</p>
                  </div>
                  <DialogFooter className="flex justify-end space-x-2">
                    <Button variant="secondary" className="transition-colors hover:bg-gray-200" onClick={() => setShowConfirm(false)}>
                      Cancel
                    </Button>
                    <Button variant="default" onClick={handleConfirmLaunch} disabled={disabled}>
                      Confirm Launch (costs 3 tokens)
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </>
          ) : null}
          
          {/* Skip Launch Button - Hide if product launched in current round */}
          {!hasLaunchedInCurrentRound && (
            <Button
              className="w-full font-semibold text-white transition-colors bg-black hover:bg-gray-700"
              disabled={disabled}
              onClick={handleSkipLaunch}
            >
              Skip Launch
            </Button>
          )}

      {/* Error message */}
      {!hasEnoughTokens && !hasLaunched && (
        <div className="mt-4 mb-4 text-center text-sm text-red-600 dark:text-red-500">
          You need at least 3 tokens to launch a product. You have {tokensRemaining.toFixed(2)} tokens remaining.
        </div>
      )}

      {/* Actions Taken Component */}
      {actionsTaken.length > 0 && (
        <div className="mb-6 w-full max-w-none">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white">Actions Taken</h3>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFullHistory(!showFullHistory)}
              className="text-xs px-3 py-1 h-auto border-gray-300 dark:border-gray-600"
            >
              {showFullHistory ? 'Show Current Round' : 'Show All History'}
            </Button>
          </div>
          <div className="bg-white dark:bg-gray-900 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 w-full max-w-none">
            <ul className="list-disc list-outside pl-[1.0rem] text-sm text-gray-700 dark:text-gray-300 space-y-1">
              {filteredActions.map((action, idx) => (
                <li 
                  key={idx} 
                  className="text-indent-[-1.0rem] pl-[1.0rem] py-1" 
                  style={{ whiteSpace: "pre-line" }}
                  >
                  {action}
                </li>
              ))}
            </ul>
            {!showFullHistory && actionsTaken.length > 0 && (
              <p className="text-xs text-gray-500 mt-3 italic border-t border-gray-100 dark:border-gray-700 pt-2">
                Showing current round actions only. Click &quot;Show All History&quot; to see all rounds.
              </p>
            )}
          </div>
        </div>
      )}


      {feedbackMessage && !hasLaunchedInCurrentRound && (
        <div className="mt-4 text-center text-sm text-green-600 dark:text-green-500">
          {feedbackMessage}
        </div>
      )}

      
      <Dialog open={showLaunchSuccess} onOpenChange={setShowLaunchSuccess}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center text-black-600 dark:text-green-400">
              Product Launched Successfully!
            </DialogTitle>
          </DialogHeader>
          <div className="text-center space-y-4">
            <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
              <p className="text-lg font-semibold text-green-700 dark:text-green-300 mb-2">
                Revenue earned this round:
              </p>
              <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                ${launchRevenue.toFixed(2)}
              </p>
            </div>
          </div>
          <DialogFooter className="flex justify-center">
            <Button 
              onClick={() => setShowLaunchSuccess(false)}
              className="bg-black hover:bg-gray-800 text-white"
            >
              Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
