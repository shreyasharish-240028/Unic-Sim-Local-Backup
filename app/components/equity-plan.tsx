'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import axios from 'axios';
import { Loader2 } from 'lucide-react';

const equityPlans = [
  {
    name: 'Basic',
    description: 'Receive 10 tokens, deduct 12 at the end',
    tokensReceived: 10,
    tokensDeducted: 12,
  },
  {
    name: 'Standard',
    description: 'Receive 20 tokens, deduct 25 at the end',
    tokensReceived: 20,
    tokensDeducted: 25,
  },
  {
    name: 'Premium',
    description: 'Receive 30 tokens, deduct 40 at the end',
    tokensReceived: 30,
    tokensDeducted: 40,
  },
];

interface EquityPlanProps {
  onSubmit?: (data: { tokensReceived: number; tokensDeducted: number }) => void;
  endpoint?: string;
}

export default function EquityPlan({ onSubmit, endpoint = 'sandbox' }: EquityPlanProps) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const isSubmitting = useRef(false);

  const handleSubmit = async (tokensReceived: number, tokensDeducted: number) => {
    // Prevent double submissions
    if (isSubmitting.current) {
      return;
    }
    
    isSubmitting.current = true;
    setLoading(true);
    setMessage('');
    setError('');
    
    const requestData = { 
      tokens_received: tokensReceived,
      tokens_deducted: tokensDeducted
    };
    
    try {
      await axios.post(
        `${process.env.NEXT_PUBLIC_SERVER_URL}/${endpoint}/equity-plan`,
        requestData,
        { withCredentials: true }
      );

      setMessage(`Successfully submitted equity plan. You received ${tokensReceived} tokens.`);
      
      if (onSubmit) {
        onSubmit({ tokensReceived, tokensDeducted });
      }
    } catch (error: unknown) {
      console.error('Error submitting equity plan:', error);
      setError('Failed to submit equity plan. Please try again.');
    } finally {
      setLoading(false);
      isSubmitting.current = false;
    }
  };

  return (
    <div className="w-full p-6">
      <h2 className="text-xl font-semibold mb-4 text-left">Optional Equity-to-Token Conversion</h2>
      <p className="mb-4 text-gray-700 dark:text-gray-300">If you are running low on tokens and need additional tokens to continue, you may sell a portion of your equity here.
         Any equity sold now will reduce your final equity balance and payouts accordingly.</p>
      <div className="flex flex-col md:flex-row justify-center gap-6">
        
        {equityPlans.map((plan) => (
          <div
            key={plan.name}
            className="flex flex-col items-center bg-white border border-gray-300 dark:bg-black dark:border-gray-700 rounded-xl shadow p-6 w-full max-w-xs"
          >
            <h3 className="text-xl font-semibold mb-2">{plan.name}</h3>
            <p className="mb-4 text-gray-700 dark:text-gray-300">{plan.description}</p>
            <Button
              className="w-full mt-2 min-w-[80px] border bg-white text-black border-gray-300 hover:bg-gray-100 dark:bg-black dark:text-white dark:border-gray-700 dark:hover:bg-gray-800 text-sm"
              onClick={() => handleSubmit(plan.tokensReceived, plan.tokensDeducted)}
              variant="outline"
              disabled={loading}
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit
            </Button>
          </div>
        ))}
      </div>
      {message && (
        <div className="mt-4 p-4 text-center rounded-lg bg-muted text-muted-foreground text-sm dark:bg-muted/80 dark:text-white">
          {message}
        </div>
      )}
      {error && (
        <div className="mt-4 p-4 text-center rounded-lg bg-red-100 text-red-800 text-sm">
          {error}
        </div>
      )}
    </div>
  );
} 