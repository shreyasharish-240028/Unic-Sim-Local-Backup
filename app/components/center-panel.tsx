"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import CenterPanelProductForm from "./center-panel-product-form";
import CenterPanelActionsTaken from "./center-panel-actions-taken";
import CenterPanelConfirmLaunchDialog from "./center-panel-confirm-launch-dialog";
import CenterPanelLaunchSuccessDialog from "./center-panel-launch-success-dialog";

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

const [launchInitiated, setLaunchInitiated] = useState(false);

  useEffect(() => {
    setLaunchInitiated(false);
  }, [currentRound]);

  const filteredActions =
    currentRound && !showFullHistory
      ? actionsTaken.filter((action) => {
          const roundMatch = action.match(/Round (\d+):/);
          if (roundMatch) {
            const actionRound = parseInt(roundMatch[1]);
            return actionRound === currentRound;
          }
          return true;
        })
      : actionsTaken;

  const currentRoundActions = currentRound
    ? actionsTaken.filter((action) => {
        const roundMatch = action.match(/Round (\d+):/);
        if (roundMatch) {
          const actionRound = parseInt(roundMatch[1]);
          return actionRound === currentRound;
        }
        return false;
      })
    : [];

  const hasLaunchedInCurrentRound =
    currentRound &&
    currentRoundActions.some(
      (action) => action.includes("Launched product") || action.includes("Launched in Market")
    );

  const validPrice = typeof price === "number" && price > 0 && price <= 100;
  const validQuality = typeof quality === "number" && quality > 0 && quality <= 100;
  const hasEnoughTokens = tokensRemaining >= 3;
  const canLaunch = validPrice && validQuality && !hasLaunched && hasEnoughTokens && !disabled && !skipLaunchClicked;

   const handleLaunchClick = () => {
    setShowConfirm(true);
    setLaunchInitiated(true);
  };

  const handleSkipLaunch = () => {
    setSkipLaunchClicked(true);
    if (setLaunchOrSkipClicked) setLaunchOrSkipClicked(true);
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
    if (setLaunchOrSkipClicked) setLaunchOrSkipClicked(true);
  };

  const getLaunchDescription = () => `Feature 1: ${price}, Feature 2: ${quality}`;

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

      {selectedMarket && !hasLaunchedInCurrentRound ? (
        <>
          <CenterPanelProductForm
            price={price}
            quality={quality}
            setPrice={setPrice}
            setQuality={setQuality}
            disabled={disabled}
          />

          <CenterPanelConfirmLaunchDialog
            open={showConfirm}
            onOpenChange={setShowConfirm}
            onConfirm={handleConfirmLaunch}
            launchDescription={getLaunchDescription()}
            canLaunch={canLaunch}
            disabled={disabled}
            trigger={
              <Button
                className="w-full font-semibold text-white transition-colors bg-black hover:bg-gray-700"
                disabled={!canLaunch}
                onClick={handleLaunchClick}
              >
                Launch Product (costs 3 tokens)
              </Button>
            }
          />
        </>
      ) : null}

      {!hasLaunchedInCurrentRound && (
        <Button
          className="w-full font-semibold text-white transition-colors bg-black hover:bg-gray-700"
          disabled={disabled || launchInitiated || skipLaunchClicked}
          onClick={handleSkipLaunch}
        >
          Skip Launch
        </Button>
      )}

      {!hasEnoughTokens && !hasLaunched && (
        <div className="mt-4 mb-4 text-center text-sm text-red-600 dark:text-red-500">
          You need at least 3 tokens to launch a product. You have {tokensRemaining.toFixed(2)} tokens remaining.
        </div>
      )}

      <CenterPanelActionsTaken
        actionsTaken={actionsTaken}
        filteredActions={filteredActions}
        showFullHistory={showFullHistory}
        onToggleHistory={() => setShowFullHistory(!showFullHistory)}
      />

      {feedbackMessage && !hasLaunchedInCurrentRound && (
        <div className="mt-4 text-center text-sm text-green-600 dark:text-green-500">{feedbackMessage}</div>
      )}

      <CenterPanelLaunchSuccessDialog
        open={showLaunchSuccess}
        onOpenChange={setShowLaunchSuccess}
        launchRevenue={launchRevenue}
      />
    </div>
  );
}
