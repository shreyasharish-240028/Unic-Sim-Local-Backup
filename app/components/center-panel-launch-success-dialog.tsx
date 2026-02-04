"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogFooter, DialogTitle } from "@/components/ui/dialog";

 // Dialog shown after a product is launched successfully, displaying revenue earned.

interface CenterPanelLaunchSuccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  launchRevenue: number;
}

export default function CenterPanelLaunchSuccessDialog({
  open,
  onOpenChange,
  launchRevenue,
}: CenterPanelLaunchSuccessDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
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
          <Button onClick={() => onOpenChange(false)} className="bg-black hover:bg-gray-800 text-white">
            Continue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
