"""
Constants used by experiment.py
"""

FIXED_SIGNALS = {
    "price_market_1": [41.7, 39.0, 40.7, 41.9, 37.6, 39.5, 41.2, 41.1, 39.8, 43.5, 41.6, 40.9],
    "quality_market_1": [51.1, 51.4, 52.8, 46.9, 49.4, 48.9, 50.1, 49.1, 50.1, 52.8, 51.4, 49.8],
}

TRUE_MARKET_VALUES = {
    "Market 1": {"price": 40, "quality": 50, "demand": 8},
}

PLAN_TYPE_SUB = 0
PLAN_TYPE_PPS = 1

SUBSCRIPTION_PLANS = [
    {"id": "2_1", "duration_rounds": 2, "signals_per_round": 1, "price": 1.9},
    {"id": "4_1", "duration_rounds": 4, "signals_per_round": 1, "price": 3.6},
    {"id": "6_1", "duration_rounds": 6, "signals_per_round": 1, "price": 4.8},
    {"id": "2_2", "duration_rounds": 2, "signals_per_round": 2, "price": 3.8},
    {"id": "4_2", "duration_rounds": 4, "signals_per_round": 2, "price": 7.2},
    {"id": "6_2", "duration_rounds": 6, "signals_per_round": 2, "price": 9.6},
]

INITIAL_TOKENS = 30
TOTAL_ROUNDS = 12
