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

const markets = ["Market A", "Market B"];

interface CenterPanelProps {
  price: number | "";
  quality: number | "";
  setPrice: (val: number | "") => void;
  setQuality: (val: number | "") => void;
  selectedMarket: string;
  setSelectedMarket: (val: string) => void;
  onLaunch: (market: string, price: number, quality: number) => Promise<void>;
  hasLaunched: boolean;
  feedbackMessage?: string;
  tokensRemaining: number;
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
}: CenterPanelProps) {
  const [showConfirm, setShowConfirm] = useState(false);

  const validPrice = typeof price === "number" && price > 0;
  const validQuality = typeof quality === "number" && quality > 0;
  const hasEnoughTokens = tokensRemaining >= 2;

  const canLaunch = validPrice && validQuality && !hasLaunched && hasEnoughTokens;

  const handleLaunchClick = () => {
    setShowConfirm(true);
  };

  const handleConfirmLaunch = async () => {
    await onLaunch(selectedMarket, Number(price), Number(quality));
    setShowConfirm(false);
  };

  return (
    <div className="p-4 border-y-0 border-l border-r border-gray-200 bg-white space-y-4 w-full max-w-md mx-auto dark:bg-black dark:border-gray-700">
      <h2 className="text-xl font-semibold text-center">Product Configuration</h2>

      {/* Market Selection */}
      <div>
        <label className="block font-medium mb-1">Choose Market</label>
        <select
          className="w-full px-3 py-2 border rounded-md text-sm dark:bg-black dark:border-gray-600 dark:text-white"
          value={selectedMarket}
          onChange={(e) => setSelectedMarket(e.target.value)}
        >
          {markets.map((mkt) => (
            <option key={mkt} value={mkt}>
              {mkt}
            </option>
          ))}
        </select>
      </div>

      {/* Price Input */}
      <div>
        <label className="block font-medium mb-1">Set Price</label>
        <Input
          type="number"
          placeholder="Enter price"
          value={price}
          onChange={(e) =>
            setPrice(e.target.value === "" ? "" : Number(e.target.value))
          }
          min={0}
        />
      </div>

      {/* Quality Input */}
      <div>
        <label className="block font-medium mb-1">Set Quality</label>
        <Input
          type="number"
          placeholder="Enter quality"
          value={quality}
          onChange={(e) =>
            setQuality(e.target.value === "" ? "" : Number(e.target.value))
          }
          min={0}
        />
      </div>

      {/* Launch Button with Confirmation */}
      <Dialog open={showConfirm} onOpenChange={setShowConfirm}>
        <DialogTrigger asChild>
          <Button
            className="w-full mt-4 bg-black text-white hover:bg-gray-900 dark:bg-white dark:text-black dark:hover:bg-gray-200"
            disabled={!canLaunch}
            onClick={handleLaunchClick}
          >
            Launch Product
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Launch</DialogTitle>
          </DialogHeader>
          <p className="mb-4">
            Are you sure you want to launch your product in{" "}
            <strong>{selectedMarket}</strong> with price <strong>{price}</strong>{" "}
            and quality <strong>{quality}</strong>? This action cannot be undone
            this round.
          </p>
          <DialogFooter className="flex justify-end space-x-2">
            <Button variant="secondary" onClick={() => setShowConfirm(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirmLaunch}>
              Confirm Launch
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {!hasEnoughTokens && !hasLaunched && (
        <div className="mt-2 text-center text-sm text-red-600 dark:text-red-500">
          You need at least 2 tokens to launch a product. You have {tokensRemaining} tokens remaining.
        </div>
      )}

      {feedbackMessage && (
        <div className="mt-2 text-center text-sm text-green-600 dark:text-green-500">
          {feedbackMessage}
        </div>
      )}
    </div>
  );
}
