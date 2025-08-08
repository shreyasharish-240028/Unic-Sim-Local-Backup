"use client";

import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';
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
    description: '5 signals',
    tokens: 4,
  },
  {
    name: 'Premium',
    description: '9 signals',
    tokens: 6,
  },
];

interface SubscriptionPlanProps {
  onBuy?: () => void;
  endpoint?: string; // specify the endpoint
  currentRound?: number; 
}

export default function SubscriptionPlan({ onBuy, endpoint = 'sandbox', currentRound = 1 }: SubscriptionPlanProps) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [userPlan, setUserPlan] = useState<number | null>(null); // Track which plan user has purchased
  const [hasPurchasedThisRound, setHasPurchasedThisRound] = useState(false); 
  const [purchasedPlanThisRound, setPurchasedPlanThisRound] = useState<number | null>(null);

  // Check user's subscription history and current round purchases on component mount
  useEffect(() => {
    const checkUserPlan = async () => {
      try {
        const response = await axios.get(
          `${process.env.NEXT_PUBLIC_SERVER_URL}/${endpoint}/status?round=${currentRound}`,
          { withCredentials: true }
        );
        
        // Check if user has any subscription tokens
        const subscriptionTokens = response.data.subscription_tokens;
        if (subscriptionTokens > 0) {
          // Determine which plan they have based on subscription tokens
          if (subscriptionTokens >= 6) {
            setUserPlan(6); 
          } else if (subscriptionTokens >= 4) {
            setUserPlan(4); 
          } else if (subscriptionTokens >= 2) {
            setUserPlan(2); 
          }
        }

        // Check if user has already purchased a subscription this round
        const history = response.data.history || [];
        const subscriptionPurchaseThisRound = history.find((entry: any) => 
          entry.action_type === 'sub_purchase' && entry.round === currentRound
        );
        
        if (subscriptionPurchaseThisRound) {
          setHasPurchasedThisRound(true);
          const signalType = subscriptionPurchaseThisRound.signal_type;
          const tokens = parseInt(signalType.split('_')[1]);
          setPurchasedPlanThisRound(tokens);
        } else {
          setHasPurchasedThisRound(false);
          setPurchasedPlanThisRound(null);
        }
      } catch (error) {
        console.error('Error checking user plan:', error);
      }
    };

    checkUserPlan();
  }, [endpoint, currentRound]);

  const handleBuy = async (tokens: number) => {
    setLoading(true);
    setMessage('');
    setError('');
    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_SERVER_URL}/${endpoint}/buy-subscription`,
        { tokens },
        { withCredentials: true }
      );

      const data = response.data;

      setMessage(`Successfully bought ${tokens} subscription tokens. Total: ${data.total_subscription_tokens}`);
      setUserPlan(tokens); // Update the user's plan
      setHasPurchasedThisRound(true); // Mark as purchased this round
      setPurchasedPlanThisRound(tokens); // Track which plan was purchased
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
      <p className="text-gray-700 font-bold dark:text-gray-300">1 subscription token = 1 signal. </p>
      <p className="mb-4 text-gray-700 dark:text-gray-300">Subscription tokens are not included in the final tokens calculation.</p>
      <div className="flex flex-col md:flex-row justify-center gap-6">
        {plans.map((plan) => {
          return (
            <div
              key={plan.name}
              className="flex flex-col items-center bg-white border border-gray-300 dark:bg-black dark:border-gray-700 rounded-xl shadow p-6 w-full max-w-xs"
            >
              <h3 className="text-xl font-semibold mb-2">{plan.name}</h3>
              <p className="mb-4 text-gray-700 dark:text-gray-300">{plan.description}</p>
              {!hasPurchasedThisRound && (
                <Button
                  className="w-full mt-2 min-w-[80px] border bg-white text-black border-gray-300 hover:bg-gray-100 dark:bg-black dark:text-white dark:border-gray-700 dark:hover:bg-gray-800 text-sm"
                  onClick={() => handleBuy(plan.tokens)}
                  variant="outline"
                  disabled={loading}
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {`Buy ($${plan.tokens})`}
                </Button>
              )}
              {hasPurchasedThisRound && purchasedPlanThisRound === plan.tokens && (
                <p className="text-xs text-green-600 dark:text-green-400 mt-2">Purchased</p>
              )}
            </div>
          );
        })}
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