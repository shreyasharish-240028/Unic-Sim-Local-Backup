"use client";

import { Input } from "@/components/ui/input";

// Feature 1, Feature 2 inputs

interface CenterPanelProductFormProps {
  price: number | "";
  quality: number | "";
  setPrice: (val: number | "") => void;
  setQuality: (val: number | "") => void;
  disabled?: boolean;
}

export default function CenterPanelProductForm({
  price,
  quality,
  setPrice,
  setQuality,
  disabled = false,
}: CenterPanelProductFormProps) {
  return (
    <div className="border rounded-lg p-3 bg-gray-50 dark:bg-gray-800">
      <div className="space-y-2">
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
  );
}
