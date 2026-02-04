"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import MarketShareFormula from "@/app/components/MarketShareFormula";


 // Confirmation dialog before launching a product.
 

interface CenterPanelConfirmLaunchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void>;
  launchDescription: string;
  canLaunch: boolean;
  disabled?: boolean;
  trigger: React.ReactNode;
}

export default function CenterPanelConfirmLaunchDialog({
  open,
  onOpenChange,
  onConfirm,
  launchDescription,
  canLaunch,
  disabled = false,
  trigger,
}: CenterPanelConfirmLaunchDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-center">Confirm Launch</DialogTitle>
        </DialogHeader>

        <div className="space-y-2 text-gray-700">
          <p>
            <span className="font-semibold">Cost:</span> Launching this product will deduct 3 tokens from your balance.
          </p>
          <p>
            <span className="font-semibold">Competition:</span> Each product you launch will compete with others for
            customers.
          </p>
          <p>
            <span className="font-semibold">Market Fit:</span> The closer your chosen price and quality are to the
            market&apos;s ideal values, the more customers you&apos;ll attract and higher your profit.
          </p>
        </div>

        <p>
          <span className="font-semibold">Revenue Calculation:</span>
        </p>
        <MarketShareFormula />

        <p>
          <span className="font-semibold">Reminder:</span> If your product is far from the ideal price or quality, you
          will attract fewer customers and earn less profit.
        </p>

        <p className="mb-4">
          Are you sure you want to launch your product with the following configuration? This action cannot be undone.
        </p>
        <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded">
          <p className="text-sm font-medium">{launchDescription}</p>
        </div>
        <DialogFooter className="flex justify-end space-x-2">
          <Button
            variant="secondary"
            className="transition-colors hover:bg-gray-200"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button variant="default" onClick={onConfirm} disabled={disabled}>
            Confirm Launch (costs 3 tokens)
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
