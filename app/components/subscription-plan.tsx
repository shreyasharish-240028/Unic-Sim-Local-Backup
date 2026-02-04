'use client';

import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';
import axios from 'axios';
import { Loader2 } from 'lucide-react';

const serverBase = process.env.NEXT_PUBLIC_SERVER_URL || 'http://157.173.204.144:5001/api';

const SANDBOX_PLANS = [
  { name: 'Standard', description: '2 subscription tokens', tokens: 2.5 },
  { name: 'Premium', description: '4 subscription tokens', tokens: 6 },
];

export interface SubscriptionPlanOption {
  id: string;
  duration_rounds: number;
  signals_per_round: number;
  price: number;
}

interface SubscriptionPlanProps {
  onBuy?: () => void;
  endpoint?: string;
  currentRound?: number;
}

interface HistoryEntry {
  action_type: string;
  round: number;
  signal_type?: string;
}

export default function SubscriptionPlan({ onBuy, endpoint = 'sandbox', currentRound = 1 }: SubscriptionPlanProps) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [hasPurchasedThisRound, setHasPurchasedThisRound] = useState(false);
  const [purchasedPlanThisRound, setPurchasedPlanThisRound] = useState<string | number | null>(null);
  const [experimentPlans, setExperimentPlans] = useState<SubscriptionPlanOption[]>([]);

  const isExperiment = endpoint === 'experiment';

  useEffect(() => {
    if (isExperiment) {
      axios
        .get(`${serverBase}/experiment/subscription-plans`)
        .then((res) => {
          setExperimentPlans(res.data?.plans ?? []);
        })
        .catch(() => setExperimentPlans([]));
    }
  }, [isExperiment]);

  useEffect(() => {
    const checkUserPlan = async () => {
      try {
        const response = await axios.get(
          `${serverBase}/${endpoint}/status?round=${currentRound}`,
          { withCredentials: true }
        );
        const history: HistoryEntry[] = response.data?.history ?? [];
        const subPurchase = history.find(
          (e) => e.action_type === 'sub_purchase' && e.round === currentRound
        );
        if (subPurchase) {
          setHasPurchasedThisRound(true);
          if (isExperiment && subPurchase.signal_type) {
            const parts = String(subPurchase.signal_type).split('_');
            setPurchasedPlanThisRound(parts.length >= 2 ? `${parts[0]}_${parts[1]}` : parts[0] ?? '');
          } else {
            const tok = parseInt(String(subPurchase.signal_type ?? '').split('_')[1] ?? '0', 10);
            setPurchasedPlanThisRound(tok);
          }
        } else {
          setHasPurchasedThisRound(false);
          setPurchasedPlanThisRound(null);
        }
      } catch (e) {
        console.error('Error checking user plan:', e);
        setHasPurchasedThisRound(false);
        setPurchasedPlanThisRound(null);
      }
    };
    checkUserPlan();
  }, [endpoint, currentRound, isExperiment]);

  const handleBuyExperiment = async (planId: string) => {
    setLoading(true);
    setMessage('');
    setError('');
    try {
      const res = await axios.post(
        `${serverBase}/experiment/buy-subscription`,
        { plan_id: planId },
        { withCredentials: true }
      );
      setMessage(res.data?.message ?? 'Subscription active.');
      setHasPurchasedThisRound(true);
      setPurchasedPlanThisRound(planId);
      onBuy?.();
    } catch (e: unknown) {
      console.error('Error buying subscription:', e);
      setError(
        axios.isAxiosError(e) && e.response?.data?.error
          ? e.response.data.error
          : 'Failed to purchase subscription.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBuySandbox = async (tokens: number) => {
    setLoading(true);
    setMessage('');
    setError('');
    try {
      const res = await axios.post(
        `${serverBase}/sandbox/buy-subscription`,
        { tokens },
        { withCredentials: true }
      );
      setMessage(`${res.data?.message ?? 'Success'} Total: ${res.data?.total_subscription_tokens ?? 0}`);
      setHasPurchasedThisRound(true);
      setPurchasedPlanThisRound(tokens);
      onBuy?.();
    } catch (e) {
      console.error('Error buying subscription:', e);
      setError('Failed to purchase subscription.');
    } finally {
      setLoading(false);
    }
  };

  if (isExperiment) {
    return (
      <div className="w-full p-6">
        <h2 className="text-xl font-semibold mb-4 text-left">Subscription Plans</h2>
        <p className="text-gray-700 dark:text-gray-300 mb-2">
          Choose a subscription locked for its duration. You get a fixed number of signals per round for that many rounds.
          Otherwise, pay-per-signal costs 1 token per signal.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {experimentPlans.map((plan) => {
            const purchased = hasPurchasedThisRound && purchasedPlanThisRound === plan.id;
            return (
              <div
                key={plan.id}
                className="flex flex-col border border-gray-300 dark:border-gray-600 rounded-xl p-4 bg-white dark:bg-gray-900"
              >
                <h3 className="text-sm mb-1">
                  {plan.signals_per_round} signal{plan.signals_per_round > 1 ? 's' : ''} / round <br /> for {plan.duration_rounds} rounds
                </h3>
                {!purchased && (
                  <Button
                    className="w-full font-semibold text-xs bg-black hover:bg-gray-700 text-white mt-2"
                    onClick={() => handleBuyExperiment(plan.id)}
                    disabled={loading}
                  >
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin inline-block" />}
                    Buy ({plan.price} tokens)
                  </Button>
                )}
                {purchased && <p className="text-sm text-green-600 dark:text-green-400 font-medium mt-2">Purchased</p>}
              </div>
            );
          })}
        </div>
        {message && <div className="mt-4 p-4 rounded-lg bg-muted text-muted-foreground text-sm">{message}</div>}
        {error && <div className="mt-4 p-4 rounded-lg bg-red-100 text-red-800 text-sm">{error}</div>}
      </div>
    );
  }

  return (
    <div className="w-full p-6">
      <h2 className="text-xl font-semibold mb-4 text-left">Subscription Plan</h2>
      <p className="text-gray-700 dark:text-gray-300 mb-4">1 subscription token = 1 signal.</p>
      <div className="flex flex-col md:flex-row justify-center gap-6">
        {SANDBOX_PLANS.map((plan) => (
          <div
            key={plan.name}
            className="flex flex-col items-center border border-gray-300 rounded-xl p-6 w-full max-w-xs bg-white dark:bg-gray-900"
          >
            <h3 className="text-xl font-semibold mb-2">{plan.name}</h3>
            <p className="mb-4 text-gray-700 dark:text-gray-300">{plan.description}</p>
            {!hasPurchasedThisRound && (
              <Button
                className="w-full font-semibold bg-black hover:bg-gray-700 text-white"
                onClick={() => handleBuySandbox(plan.tokens)}
                disabled={loading}
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin inline-block" />}
                Buy (${plan.tokens})
              </Button>
            )}
            {hasPurchasedThisRound && purchasedPlanThisRound === plan.tokens && (
              <p className="text-sm text-green-600 dark:text-green-400 mt-2">Purchased</p>
            )}
          </div>
        ))}
      </div>
      {message && <div className="mt-4 p-4 rounded-lg bg-muted text-muted-foreground text-sm">{message}</div>}
      {error && <div className="mt-4 p-4 rounded-lg bg-red-100 text-red-800 text-sm">{error}</div>}
    </div>
  );
}