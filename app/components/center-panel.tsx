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
  disabledMarkets?: string[];
  totalRevenue: number;
  setLaunchOrSkipClicked?: (val: boolean) => void;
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
  disabledMarkets = [],
  totalRevenue,
  setLaunchOrSkipClicked,
}: CenterPanelProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [priceA, setPriceA] = useState<number | "">("");
  const [qualityA, setQualityA] = useState<number | "">("");
  const [priceB, setPriceB] = useState<number | "">("");
  const [qualityB, setQualityB] = useState<number | "">("");
  const [showFullHistory, setShowFullHistory] = useState(false);
  const [skipLaunchClicked, setSkipLaunchClicked] = useState(false);
  const isDualMarket = selectedMarket === "Market A and B";

  const [launchAction, setLaunchAction] = useState<"launched" | "skipped" | null>(null);

  const handleLaunchClick = () => {
    setLaunchAction("launched");
    setShowConfirm(true);
  };
  const handleSkipLaunch = () => {
    setLaunchAction("skipped");
    setSkipLaunchClicked(true);
    if (setLaunchOrSkipClicked) {
      setLaunchOrSkipClicked(true);
    }
  };
  
  // Use dual market values when dual market is selected, otherwise use single values
  const currentPrice = isDualMarket ? priceA : price;
  const currentQuality = isDualMarket ? qualityA : quality;

  const validPrice = typeof currentPrice === "number" && currentPrice > 0;
  const validQuality = typeof currentQuality === "number" && currentQuality > 0;
  const validPriceB = isDualMarket ? (typeof priceB === "number" && priceB > 0) : true;
  const validQualityB = isDualMarket ? (typeof qualityB === "number" && qualityB > 0) : true;
  
  const hasEnoughTokens = tokensRemaining >= 2;

  const canLaunch = validPrice && validQuality && validPriceB && validQualityB && !hasLaunched && hasEnoughTokens && !disabled && !skipLaunchClicked;

  // const handleLaunchClick = () => {
  //   setShowConfirm(true);
  // };

  // const handleSkipLaunch = () => {
  //   setSkipLaunchClicked(true);
  //   if (setLaunchOrSkipClicked) {
  //     setLaunchOrSkipClicked(true);
  //   }
  // };

  const handleConfirmLaunch = async () => {
    if (isDualMarket) {
      // Launch for both markets
      await onLaunch("Market A and B", 0, 0, Number(priceA), Number(qualityA), Number(priceB), Number(qualityB));
    } else {
      await onLaunch(selectedMarket, Number(currentPrice), Number(currentQuality));
    }
    setShowConfirm(false);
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

  // Only show available markets
  const availableMarkets = markets.filter(market => !disabledMarkets.includes(market));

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

          {/* Market Selection */}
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

          {/* Only show the form if a market is selected and not disabled */}
          {selectedMarket && !disabledMarkets.includes(selectedMarket) ? (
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
                    className={`w-full mt-4 text-white transition-colors ${
                      launchAction === "launched"
                        ? "bg-green-700 hover:bg-green-800"
                        : "bg-black hover:bg-gray-700"
                    }`}
                    disabled={!canLaunch}
                    onClick={handleLaunchClick}
                  >
                    Launch Product (costs {isDualMarket ? '8' : '4'} tokens)
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Confirm Launch</DialogTitle>
                  </DialogHeader>
                  <div className="mb-2 text-center text-base font-semibold text-blue-700 dark:text-blue-300">
                    Launch cost: {isDualMarket ? '8' : '4'} tokens
                  </div>
                  {/* LAUNCH POP UP CHANGES */}
                  <ul className= "list-disc list-inside text-gray-900 dark:text-gray-100 space-y-2 text-sm">
                    <li><span className="font-semibold">Cost:</span> Launching this product will deduct {isDualMarket ? '8' : '4'} tokens from your balance.</li>
                    <li><span className="font-semibold">Competition:</span> Each product you launch will compete with others for customers.</li>
                    <li><span className="font-semibold">Market Fit:</span> The closer your chosen price and quality are to the market&rsquo;s ideal values, the more customers you&rsquo;ll attract and higher your profit.</li>
                    <li><span className="font-semibold">Revenue Calculation:</span></li>
                  </ul>
                  <MarketShareFormula />
                  <ul className= "list-disc list-inside text-black-900 dark:text-white-800 space-y-2 text-sm">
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
                      Confirm Launch (costs {isDualMarket ? '8' : '4'} tokens)
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </>
          ) : null}
          
          {/* Skip Launch Button */}
          <Button
            className={`w-full mt-4 text-white transition-colors ${
              launchAction === "skipped"
                ? "bg-sky-700 hover:bg-sky-800"
                : "bg-black hover:bg-gray-700"
            }`}
            disabled={disabled}
            onClick={handleSkipLaunch}
          >
            Skip Launch
          </Button>

          {/* Error message */}
          {!hasEnoughTokens && !hasLaunched && (
            <div className="mt-2 text-center text-sm text-red-600 dark:text-red-500">
              You need at least 2 tokens to launch a product. You have {tokensRemaining.toFixed(2)} tokens remaining.
            </div>
          )}
        </>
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
              {showFullHistory ? 'Show Recent' : 'Show All History'}
            </Button>
          </div>
          <div className="bg-white dark:bg-gray-900 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 w-full max-w-none">
            <ul className="list-disc list-inside text-sm text-gray-700 dark:text-gray-300 space-y-1">
              {actionsTaken.map((action, idx) => (
                <li key={idx} className="py-1">{action}</li>
              ))}
            </ul>
            {!showFullHistory && actionsTaken.length > 0 && (
              <p className="text-xs text-gray-500 mt-3 italic border-t border-gray-100 dark:border-gray-700 pt-2">
                Showing recent actions only. Click &quot;Show All History&quot; to see all rounds.
              </p>
            )}
          </div>
        </div>
      )}

      {feedbackMessage && (
        <div className="mt-4 text-center text-sm text-green-600 dark:text-green-500">
          {feedbackMessage}
        </div>
      )}
    </div>
  );
}
