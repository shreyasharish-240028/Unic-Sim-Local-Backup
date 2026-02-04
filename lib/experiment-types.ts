export interface HistoryItem {
  action_type: string;
  round: number;
  market: string;
  signal_type?: string;
  signal_value?: number;
  price?: number;
  quality?: number;
  price_a?: number;
  quality_a?: number;
  price_b?: number;
  quality_b?: number;
  revenue?: number;
  revenue_a?: number;
  revenue_b?: number;
  cost?: number;
  profit?: number;
  market_share?: number;
  tokens_spent: number;
  timestamp: string;
  equity_tokens_received?: number;
  equity_tokens_deducted?: number;
}

export interface ActiveSubscription {
  active: boolean;
  start_round: number;
  duration_rounds: number;
  signals_per_round: number;
  remaining_rounds: number;
  signals_used_this_round: number;
}

export interface StatusResponse {
  round: number;
  total_rounds: number;
  user_id: number;
  tokens_remaining: number;
  subscription_tokens: number;
  equity_plan_submitted: boolean;
  plan_type: number;
  active_subscription?: ActiveSubscription | null;
  signals: { signal_type: string; market: string; signal_value: number }[];
  launch?: {
    price: number;
    quality: number;
    revenue: number;
    cost: number;
    profit: number;
    market_share: number;
  };
  history: HistoryItem[];
}

export interface SignalHistoryItem {
  round: number;
  market: string;
  signal_type: string;
  signal_value: number;
}
