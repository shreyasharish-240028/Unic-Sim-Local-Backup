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
    <div className="p-6 mt-8  border border-gray-200  rounded-2xl">
      <h2 className="text-xl font-bold text-gray-900 dark:text-white text-center mb-3">
        Optional Equity-to-Token Conversion
      </h2>
      <p className="text-sm text-gray-700  text-left max-w-2xl mx-auto mb-8">
        If you&apos;re running low on tokens, you can exchange a portion of your equity for additional tokens. 
        Any equity sold now will reduce your final equity balance and payouts accordingly.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
        {equityPlans.map(plan => (
          <div
            key={plan.name}
            className="flex flex-col justify-between bg-white dark:bg-black border border-gray-300 dark:border-gray-700 rounded-xl shadow-sm p-5 transition-all hover:shadow-md"
          >
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 text-center">
                {plan.name}
              </h3>
              <p className="text-sm text-gray-700 dark:text-gray-300 text-center mb-4">
                {plan.description}
              </p>
            </div>
            <Button
              onClick={() => handleSubmit(plan.tokensReceived, plan.tokensDeducted)}
              disabled={loading}
              className="w-full font-semibold text-white bg-black hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-100 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                'Submit'
              )}
            </Button>
          </div>
        ))}
      </div>

      {message && (
        <div className="mt-6 p-3 text-center text-sm bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-lg text-green-800 dark:text-green-200">
          {message}
        </div>
      )}
      {error && (
        <div className="mt-6 p-3 text-center text-sm bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg text-red-800 dark:text-red-200">
          {error}
        </div>
      )}
    </div>
  );
} 