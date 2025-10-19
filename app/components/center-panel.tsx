"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import MarketShareFormula from "@/app/components/MarketShareFormula";

const markets = ["Market A", "Market B", "Market A and B"];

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
  const [marketARevenue, setMarketARevenue] = useState<number>(0);
  const [marketBRevenue, setMarketBRevenue] = useState<number>(0);
  const [priceA, setPriceA] = useState<number | "">("");
  const [qualityA, setQualityA] = useState<number | "">("");
  const [priceB, setPriceB] = useState<number | "">("");
  const [qualityB, setQualityB] = useState<number | "">("");
  const [showFullHistory, setShowFullHistory] = useState(false);
  const [skipLaunchClicked, setSkipLaunchClicked] = useState(false);
  const isDualMarket = selectedMarket === "Market A and B";
  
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

  // Use dual market values when dual market is selected, otherwise use single values
  const currentPrice = isDualMarket ? priceA : price;
  const currentQuality = isDualMarket ? qualityA : quality;

  const validPrice = typeof currentPrice === "number" && currentPrice > 0;
  const validQuality = typeof currentQuality === "number" && currentQuality > 0;
  const validPriceB = isDualMarket ? (typeof priceB === "number" && priceB > 0) : true;
  const validQualityB = isDualMarket ? (typeof qualityB === "number" && qualityB > 0) : true;
  
  const hasEnoughTokens = isDualMarket
  ? tokensRemaining >= 8
  : tokensRemaining >= 4;

  const canLaunch = validPrice && validQuality && validPriceB && validQualityB && !hasLaunched && hasEnoughTokens && !disabled && !skipLaunchClicked;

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
    // Store the current total revenue before launch
    const revenueBeforeLaunch = totalRevenue;
    
    let revenueEarned = 0;
    let marketARev = 0;
    let marketBRev = 0;
    
    if (onLaunchWithResponse) {
      const response = await onLaunchWithResponse(selectedMarket, Number(currentPrice), Number(currentQuality), Number(priceA), Number(qualityA), Number(priceB), Number(qualityB));
      revenueEarned = response.revenue;
      
      
      if (isDualMarket && response.market_a_revenue !== undefined && response.market_b_revenue !== undefined) {
        marketARev = response.market_a_revenue;
        marketBRev = response.market_b_revenue;
      }
    } else {
      if (isDualMarket) {
        // Launch for both markets
        await onLaunch("Market A and B", 0, 0, Number(priceA), Number(qualityA), Number(priceB), Number(qualityB));
      } else {
        await onLaunch(selectedMarket, Number(currentPrice), Number(currentQuality));
      }
      // Calculate the revenue earned from this launch
      revenueEarned = totalRevenue - revenueBeforeLaunch;
    }
    
    setLaunchRevenue(revenueEarned);
    setMarketARevenue(marketARev);
    setMarketBRevenue(marketBRev);
    
    setShowConfirm(false);
    setShowLaunchSuccess(true);
    if (setLaunchOrSkipClicked) {
      setLaunchOrSkipClicked(true);
    }
  };

  const getLaunchDescription = () => {
    if (isDualMarket) {
      return `Market A: price ${priceA}, quality ${qualityA} | Market B: price ${priceB}, quality ${qualityB}`;
    } else {
      return `${selectedMarket}: price ${currentPrice}, quality ${currentQuality}`;
    }
  };

  // All markets are available
  const availableMarkets = markets;

  return (
    <div className="relative p-6 bg-white space-y-6 w-full max-w-2xl rounded-lg dark:bg-gray-900">
      {disabled && (
        <div className="absolute inset-0 bg-gray-200 bg-opacity-60 z-10 flex items-center justify-center rounded-lg">
          <span className="text-lg font-semibold text-gray-500">Complete signal selection to continue</span>
        </div>
      )}
      {/* If no available markets, show profit */}
      {availableMarkets.length === 0 ? (
        <>
          <h2 className="text-2xl font-bold text-center text-gray-800 dark:text-white">Launched in all markets</h2>
          <div className="text-center text-green-700 dark:text-green-400 text-lg font-semibold mt-4">
            Revenue: {totalRevenue.toFixed(2)}
          </div>
        </>
      ) : (
        <>
          <h2 className="text-2xl font-bold text-center text-gray-800 dark:text-white">Product Configuration</h2>

          {/* Market Selection - Hide if product launched in current round */}
          {!hasLaunchedInCurrentRound && (
            <div>
              <label className="block font-medium mb-2">Choose Market</label>
              <RadioGroup
                value={selectedMarket}
                onValueChange={setSelectedMarket}
                disabled={disabled}
                className="space-y-2"
              >
                {availableMarkets.map((market) => {
                  const isDisabled = disabled || false;
                  return (
                    <div key={market} className="flex items-center space-x-2">
                      <RadioGroupItem value={market} id={market} disabled={isDisabled} />
                      <Label htmlFor={market} className="text-sm font-normal">
                        {market}
                      </Label>
                    </div>
                  );
                })}
              </RadioGroup>
            </div>
          )}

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
              {!isDualMarket && (
                <div className="border rounded-lg p-3 bg-gray-50 dark:bg-gray-800">
                  <h3 className="font-medium mb-2 text-sm">{selectedMarket}</h3>
                  <div className="space-y-2">
                    {/* Price Input */}
                    <div>
                      <label className="block text-sm mb-1">Price</label>
                      <Input
                        type="number"
                        placeholder="Enter price"
                        value={currentPrice}
                        onChange={(e) => {
                          const value = e.target.value === "" ? "" : Number(e.target.value);
                          setPrice(value);
                        }}
                        min={0}
                        disabled={disabled}
                      />
                    </div>

                    {/* Quality Input */}
                    <div>
                      <label className="block text-sm mb-1">Quality</label>
                      <Input
                        type="number"
                        placeholder="Enter quality"
                        value={currentQuality}
                        onChange={(e) => {
                          const value = e.target.value === "" ? "" : Number(e.target.value);
                          setQuality(value);
                        }}
                        min={0}
                        disabled={disabled}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Dual Market Inputs */}
              {isDualMarket && (
                <div className="space-y-4">
                  {/* Market A Section */}
                  <div className="border rounded-lg p-3 bg-gray-50 dark:bg-gray-800">
                    <h3 className="font-medium mb-2 text-sm">Market A</h3>
                    <div className="space-y-2">
                      <div>
                        <label className="block text-sm mb-1">Price</label>
                        <Input
                          type="number"
                          placeholder="Enter price for Market A"
                          value={priceA}
                          onChange={(e) =>
                            setPriceA(e.target.value === "" ? "" : Number(e.target.value))
                          }
                          min={0}
                          disabled={disabled}
                        />
                      </div>
                      <div>
                        <label className="block text-sm mb-1">Quality</label>
                        <Input
                          type="number"
                          placeholder="Enter quality for Market A"
                          value={qualityA}
                          onChange={(e) =>
                            setQualityA(e.target.value === "" ? "" : Number(e.target.value))
                          }
                          min={0}
                          disabled={disabled}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Market B Section */}
                  <div className="border rounded-lg p-3 bg-gray-50 dark:bg-gray-800">
                    <h3 className="font-medium mb-2 text-sm">Market B</h3>
                    <div className="space-y-2">
                      <div>
                        <label className="block text-sm mb-1">Price</label>
                        <Input
                          type="number"
                          placeholder="Enter price for Market B"
                          value={priceB}
                          onChange={(e) =>
                            setPriceB(e.target.value === "" ? "" : Number(e.target.value))
                          }
                          min={0}
                          disabled={disabled}
                        />
                      </div>
                      <div>
                        <label className="block text-sm mb-1">Quality</label>
                        <Input
                          type="number"
                          placeholder="Enter quality for Market B"
                          value={qualityB}
                          onChange={(e) =>
                            setQualityB(e.target.value === "" ? "" : Number(e.target.value))
                          }
                          min={0}
                          disabled={disabled}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Launch Button with Confirmation */}
              <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
                <DialogTrigger asChild>
                  <Button
                    className="w-full font-semibold text-white transition-colors bg-black hover:bg-gray-700"
                    disabled={!canLaunch}
                    onClick={handleLaunchClick}
                  >
                    Launch Product (costs {isDualMarket ? '8' : '4'} tokens)
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle className= "text-center">Confirm Launch</DialogTitle>
                  </DialogHeader>
                 {/* LAUNCH POP UP CHANGES */}
                 <ul className="list-disc list-outside pl-[0.75rem] text-gray-700 space-y-1">
                  <li className="pl-[0.75rem] text-indent-[-0.75rem]">
                    <span className="font-semibold">Cost:</span> Launching this product will deduct {isDualMarket ? '8' : '4'} tokens from your balance.
                  </li>
                  <li className="pl-[0.75rem] text-indent-[-0.75rem]">
                    <span className="font-semibold">Competition:</span> Each product you launch will compete with others for customers.
                  </li>
                  <li className="pl-[0.75rem] text-indent-[-0.75rem]">
                    <span className="font-semibold">Market Fit:</span> The closer your chosen price and quality are to the market’s ideal values, the more customers you’ll attract and higher your profit.
                  </li>
                  <li className="pl-[0.75rem] text-indent-[-0.75rem]">
                    <span className="font-semibold">Revenue Calculation:</span>
                  </li>
                </ul>


                  <MarketShareFormula />
                  <ul className= "text-indent-[-0.75rem]">
                    <li><span className="font-semibold">Reminder:</span> if your product is far from the ideal price or quality, you will attract fewer customers and earn less profit.</li>
                  </ul>

                  <p className="mb-4">
                    Are you sure you want to launch your product with the following configuration? This action cannot be undone this round.
                  </p>
                  <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded">
                    <p className="text-sm font-medium">{getLaunchDescription()}</p>
                  </div>
                  <DialogFooter className="flex justify-end space-x-2">
                    <Button variant="secondary" onClick={() => setShowConfirm(false)}>
                      Cancel
                    </Button>
                    <Button variant="destructive" onClick={handleConfirmLaunch} disabled={disabled}>
                      Confirm Launch ({isDualMarket ? '8' : '4'} tokens)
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
        </>
      )}

      {/* Error message */}
      {!hasEnoughTokens && !hasLaunched && (
        <div className="mt-4 mb-4 text-center text-sm text-red-600 dark:text-red-500">
          You need at least {isDualMarket ? 8 : 4} tokens to launch a product. 
          You have {tokensRemaining.toFixed(2)} tokens remaining.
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
              {isDualMarket ? (
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-green-700 dark:text-green-300">Market A:</span>
                    <span className="text-lg font-bold text-green-600 dark:text-green-400">
                      ${marketARevenue.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-green-700 dark:text-green-300">Market B:</span>
                    <span className="text-lg font-bold text-green-600 dark:text-green-400">
                      ${marketBRevenue.toFixed(2)}
                    </span>
                  </div>
                  <div className="border-t border-green-200 dark:border-green-700 pt-2 mt-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-semibold text-green-700 dark:text-green-300">Total:</span>
                      <span className="text-xl font-bold text-green-600 dark:text-green-400">
                        ${launchRevenue.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                  ${launchRevenue.toFixed(2)}
                </p>
              )}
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
