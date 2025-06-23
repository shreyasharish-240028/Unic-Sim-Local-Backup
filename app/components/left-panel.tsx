'use client';

import { Button } from '@/components/ui/button';
import SubscriptionPlan from './subscription-plan';
import EquityPlan from './equity-plan';

const markets = ['Market A', 'Market B'];
const signals = ['Price Signal', 'Quality Signal', 'Demand Signal'];

interface LeftPanelProps {
  userId: number;
  onBuySignal: (market: string, signal: string) => void;
  hint: string | null;
  onEquityPlanSubmit?: (percentage: number) => void;
  onSubscriptionBought?: () => void;
}

export default function LeftPanel({ userId, onBuySignal, hint, onEquityPlanSubmit, onSubscriptionBought }: LeftPanelProps) {
  const isEvenUserId = userId % 2 === 0;
  
  return (
    <div className="p-6 space-y-6 w-full md:w-1/3">
      {/* Conditional Plan Section */}
      <div className="border-b pb-4">
        {isEvenUserId ? (
          <SubscriptionPlan onBuy={onSubscriptionBought} />
        ) : (
          <EquityPlan onSubmit={onEquityPlanSubmit} />
        )}
      </div>


      <div className="space-y-4">
        <div className="grid grid-cols-4 gap-4 font-semibold">
          <div></div>
          {signals.map(signal => (
            <div key={signal}>{signal}</div>
          ))}
        </div>


        {markets.map(market => (
          <div key={market} className="grid grid-cols-4 gap-4 items-center">
            <div className="font-medium">{market}</div>
            {signals.map(signal => (
              <Button
                className="w-full min-w-[80px] border bg-white text-black border-gray-300 hover:bg-gray-100 dark:bg-black dark:text-white dark:border-gray-700 dark:hover:bg-gray-800"
                key={`${market}-${signal}`}
                variant="outline"
                onClick={() => onBuySignal(market, signal)}
              >
                Buy
              </Button>
            ))}
          </div>
        ))}


        <div className="grid grid-cols-4">
          <div className="col-start-2 col-span-3">
            <div
              className="p-4 rounded-lg bg-muted text-sm text-muted-foreground min-h-[3rem] dark:bg-muted/80 dark:text-white"
              style={{ whiteSpace: 'pre-wrap' }}
            >
              {hint ? hint : 'Click Buy to get more info.'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
