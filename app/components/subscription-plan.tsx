"use client";

import { Button } from '@/components/ui/button';
import { useState } from 'react';
import axios from 'axios';
import { Loader2 } from 'lucide-react';

const plans = [
  {
    name: 'Basic',
    description: '2 signals',
    tokens: 2,
  },
  {
    name: 'Standard',
    description: '4 signals',
    tokens: 4,
  },
  {
    name: 'Premium',
    description: '6 signals',
    tokens: 6,
  },
];

export default function SubscriptionPlan({ onBuy }: { onBuy?: () => void }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleBuy = async (tokens: number) => {
    setLoading(true);
    setMessage('');
    setError('');
    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_SERVER_URL}/sandbox/buy-subscription`,
        { tokens },
        { withCredentials: true }
      );

      const data = response.data;

      setMessage(`Successfully bought ${tokens} subscription tokens. Total: ${data.total_subscription_tokens}`);
      if (onBuy) {
          onBuy();
      }
    } catch (error: unknown) {
      console.error('Error buying subscription:', error);
      setError('Failed to purchase subscription. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full p-6">
      <h2 className="text-xl font-semibold mb-4 text-left">Subscription Plan</h2>
      <div className="flex flex-col md:flex-row justify-center gap-6">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className="flex flex-col items-center bg-white border border-gray-300 dark:bg-black dark:border-gray-700 rounded-xl shadow p-6 w-full max-w-xs"
          >
            <h3 className="text-xl font-semibold mb-2">{plan.name}</h3>
            <p className="mb-4 text-gray-700 dark:text-gray-300">{plan.description}</p>
            <Button
              className="w-full mt-2 min-w-[80px] border bg-white text-black border-gray-300 hover:bg-gray-100 dark:bg-black dark:text-white dark:border-gray-700 dark:hover:bg-gray-800"
              onClick={() => handleBuy(plan.tokens)}
              variant="outline"
              disabled={loading}
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Buy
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