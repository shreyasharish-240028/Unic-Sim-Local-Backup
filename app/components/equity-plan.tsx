'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface EquityPlanProps {
  onSubmit?: (value: number) => void;
}

export default function EquityPlan({ onSubmit }: EquityPlanProps) {
  const [equityValue, setEquityValue] = useState<number>(5);

  const handleSubmit = () => {
    if (onSubmit) {
      onSubmit(equityValue);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    if (!isNaN(value) && value >= 5 && value <= 50) {
      setEquityValue(value);
    }
  };

  return (
    <div className="p-4 md:p-6 space-y-4 w-full max-w-xl mx-auto">

      <h2 className="text-xl font-semibold">Equity Plan</h2>
      

      <div className="flex items-center space-x-2">
        <Input
          type="number"
          min={5}
          max={50}
          value={equityValue}
          onChange={handleInputChange}
          className="w-24"
        />
        <span className="text-lg font-medium">%</span>
      </div>
      

      <Button onClick={handleSubmit} className="w-full">
        Submit
      </Button>
    </div>
  );
} 