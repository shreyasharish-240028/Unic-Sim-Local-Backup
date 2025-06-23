from flask import Blueprint, request, jsonify, g
from models import db, SandboxSignal, SandboxLaunch, SandboxHistory, EquityPlan, ComprehensionReinforcementQuestion, SandBoxSubscriptionTokens, QuizCompletion
import numpy as np
from datetime import datetime
from auth_utils import token_required

sandbox_bp = Blueprint('sandbox', __name__)


def generate_signal_range(true_value: float, count: int, base_spread: float = 6.0):
    spread = base_spread / np.sqrt(count + 1)
    low = float(round(true_value - spread, 2))
    high = float(round(true_value + spread, 2))
    return {"low": low, "high": high}


def calculate_remaining_tokens(user_id: int) -> int:
    """Calculate remaining tokens across all rounds for a user"""
    total_tokens_used_signals = db.session.query(db.func.sum(SandboxSignal.cost)).filter_by(
        user_id=user_id
    ).scalar() or 0
    
    total_tokens_used_launches = db.session.query(db.func.sum(SandboxHistory.tokens_spent)).filter_by(
        user_id=user_id,
        action_type='product_launch'
    ).scalar() or 0
    
    # Get tokens from equity plan
    equity_tokens = db.session.query(db.func.sum(EquityPlan.tokens)).filter_by(
        user_id=user_id
    ).scalar() or 0
    
    total_tokens_used = total_tokens_used_signals + total_tokens_used_launches
    total_tokens_available = INITIAL_TOKENS + equity_tokens
    return max(total_tokens_available - total_tokens_used, 0)


TRUE_MARKET_VALUES = {
    "Market A": {"price": 65, "quality": 80, "demand": 70},
    "Market B": {"price": 45, "quality": 60, "demand": 50},
}


INITIAL_TOKENS = 10
TOTAL_ROUNDS = 6

@sandbox_bp.route("/api/sandbox/buy-signal", methods=["POST"])
@token_required
def buy_signal():
    data = request.get_json()
    round_num = data.get("round")
    market = data.get("market")
    signal_type = data.get("signal_type")  

    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found in context."}), 400

    if not (round_num and market and signal_type):
        return jsonify({"error": "Missing required fields."}), 400

    
    # Count signals paid with regular tokens in this round (for cost calculation)
    # Only count signals where cost > 0 (paid with regular tokens)
    previous_signals_with_regular_tokens = SandboxSignal.query.filter_by(
        user_id=user_id,
        round=round_num
    ).filter(SandboxSignal.cost > 0).count()

    # Count total previous signals of this type for this market 
    total_previous_signals = SandboxSignal.query.filter_by(
        user_id=user_id,
        market=market,
        signal_type=signal_type
    ).count()

    subscription = SandBoxSubscriptionTokens.query.filter_by(user_id=user_id).first()
    subscription_tokens = subscription.subscription_tokens if subscription else 0

    tokens_remaining = calculate_remaining_tokens(user_id)
    
    # Determine cost based on available tokens
    if subscription_tokens > 0:
        # If subscription tokens available, cost is always 1
        cost = 1
        cost_from_subscription = 1
        cost_from_regular = 0
    else:
        # If no subscription tokens, use regular token cost increment
        # Only count signals paid with regular tokens for the increment
        cost = previous_signals_with_regular_tokens + 1
        cost_from_subscription = 0
        cost_from_regular = cost
    
    total_available_tokens = tokens_remaining + subscription_tokens

    if total_available_tokens < cost:
        return jsonify({
            "error": "Insufficient tokens.",
            "required": cost,
            "available": total_available_tokens
        }), 400

    # Deduct from subscription tokens if available
    if subscription and cost_from_subscription > 0:
        subscription.subscription_tokens -= cost_from_subscription

    true_value = TRUE_MARKET_VALUES.get(market, {}).get(signal_type)
    if true_value is None:
        return jsonify({"error": "Invalid market or signal type."}), 400

    signal_range = generate_signal_range(true_value, total_previous_signals)

    
    new_signal = SandboxSignal(
        user_id=user_id,
        round=round_num,
        market=market,
        signal_type=signal_type,
        signal_low=signal_range["low"],
        signal_high=signal_range["high"],
        cost=cost_from_regular,  # Only log the cost covered by regular tokens
        timestamp=datetime.utcnow()
    )
    db.session.add(new_signal)
    

    history_entry = SandboxHistory(
        user_id=user_id,
        round=round_num,
        action_type='signal_purchase',
        market=market,
        signal_type=signal_type,
        signal_low=signal_range["low"],
        signal_high=signal_range["high"],
        tokens_spent=cost, 
        timestamp=datetime.utcnow()
    )
    db.session.add(history_entry)
    
    db.session.commit()

    return jsonify({
        "signal_range": signal_range,
        "tokens_remaining": tokens_remaining - cost_from_regular,
        "cost": cost
    })

@sandbox_bp.route("/api/sandbox/launch-product", methods=["POST"])
@token_required
def launch_product():
    data = request.get_json()
    round_num = data.get("round")
    market = data.get("market")
    price = data.get("price")
    quality = data.get("quality")

    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found."}), 400

    if not all([round_num, market, price is not None, quality is not None]):
        return jsonify({"error": "Missing required fields."}), 400

    # Check if already launched this round
    existing_launch = SandboxLaunch.query.filter_by(
        user_id=user_id, round=round_num
    ).first()
    if existing_launch:
        return jsonify({"error": "Already launched this round."}), 400

    # Calculate remaining tokens
    tokens_remaining = calculate_remaining_tokens(user_id)
    launch_cost = 2  

    if tokens_remaining < launch_cost:
        return jsonify({
            "error": "Insufficient tokens to launch.",
            "required": launch_cost,
            "available": tokens_remaining
        }), 400

    # Calculate revenue, cost, profit based on price, quality, market
    true_vals = TRUE_MARKET_VALUES.get(market)
    if not true_vals:
        return jsonify({"error": "Invalid market."}), 400

    #formula
    demand = true_vals["demand"]
    revenue = max(0, (price * 0.5 + quality * 0.5) * demand / 100)
    cost = launch_cost + price * 0.1 + quality * 0.05
    profit = revenue - cost
    market_share = revenue / (demand * 1.5) 


    launch = SandboxLaunch(
        user_id=user_id,
        round=round_num,
        market=market,
        price=price,
        quality=quality,
        revenue=revenue,
        cost=cost,
        profit=profit,
        market_share=market_share,
        timestamp=datetime.utcnow()
    )
    db.session.add(launch)
    
    history_entry = SandboxHistory(
        user_id=user_id,
        round=round_num,
        action_type='product_launch',
        market=market,
        price=price,
        quality=quality,
        revenue=revenue,
        cost=cost,
        profit=profit,
        market_share=market_share,
        tokens_spent=launch_cost,
        timestamp=datetime.utcnow()
    )
    db.session.add(history_entry)
    
    db.session.commit()

    return jsonify({
        "revenue": revenue,
        "cost": cost,
        "net_profit": profit,
        "tokens_remaining": tokens_remaining - launch_cost,
        "market_share": market_share
    })

@sandbox_bp.route("/api/sandbox/status", methods=["GET"])
@token_required
def sandbox_status():
    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found."}), 400

    # Get round from query string, or determine current round automatically
    round_num = request.args.get("round", type=int)
    
    if not round_num:
        # Find latest round with any activity for the user, else default to 1
        last_signal = db.session.query(db.func.max(SandboxSignal.round)).filter_by(user_id=user_id).scalar()
        last_launch = db.session.query(db.func.max(SandboxLaunch.round)).filter_by(user_id=user_id).scalar()
        round_num = max(last_signal or 0, last_launch or 0, 1)
    
    tokens_remaining = calculate_remaining_tokens(user_id)

    subscription = SandBoxSubscriptionTokens.query.filter_by(user_id=user_id).first()
    subscription_tokens = subscription.subscription_tokens if subscription else 0

    # Get signals bought this round
    signals = SandboxSignal.query.filter_by(user_id=user_id, round=round_num).all()
    signals_data = [{
        "signal_type": s.signal_type,
        "low": s.signal_low,
        "high": s.signal_high,
        "cost": s.cost
    } for s in signals]

    launch_data = None
    launch_record = SandboxLaunch.query.filter_by(user_id=user_id, round=round_num).first()
    if launch_record:
        launch_data = {
            "market": launch_record.market,
            "price": launch_record.price,
            "quality": launch_record.quality,
            "revenue": launch_record.revenue,
            "cost": launch_record.cost,
            "profit": launch_record.profit,
            "market_share": launch_record.market_share,
            "timestamp": launch_record.timestamp.isoformat()
        }

    # Get history for all rounds in chronological order
    history = SandboxHistory.query.filter_by(user_id=user_id).order_by(SandboxHistory.timestamp.asc()).all()
    history_data = []
    
    for h in history:
        
        if h.action_type == 'equity_plan' and h.round == 0:
            h.round = 1
            db.session.commit()
        
        history_item = {
            "action_type": h.action_type,
            "round": h.round,
            "market": h.market,
            "signal_type": h.signal_type,
            "signal_low": h.signal_low,
            "signal_high": h.signal_high,
            "price": h.price,
            "quality": h.quality,
            "revenue": h.revenue,
            "cost": h.cost,
            "profit": h.profit,
            "market_share": h.market_share,
            "tokens_spent": h.tokens_spent,
            "timestamp": h.timestamp.isoformat()
        }
        
        # Add equity plan data
        if h.action_type == 'equity_plan':
            equity_plan = EquityPlan.query.filter_by(user_id=user_id).first()
            if equity_plan:
                history_item["equity_percentage"] = equity_plan.percentage
                history_item["equity_tokens_earned"] = equity_plan.tokens
        
        history_data.append(history_item)

    return jsonify({
        "round": round_num,
        "user_id": user_id,
        "tokens_remaining": tokens_remaining,
        "subscription_tokens": subscription_tokens,
        "signals": signals_data,
        "launch": launch_data,
        "history": history_data,
        "total_rounds": TOTAL_ROUNDS
    })

@sandbox_bp.route("/api/sandbox/equity-plan", methods=["POST"])
@token_required
def equity_plan():
    data = request.get_json()
    percentage = data.get("percentage")

    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found."}), 400

    if not percentage or not isinstance(percentage, int) or percentage < 5 or percentage > 50:
        return jsonify({"error": "Percentage must be an integer between 5 and 50."}), 400

    # Check if user already has an equity plan
    existing_plan = EquityPlan.query.filter_by(user_id=user_id).first()
    if existing_plan:
        return jsonify({"error": "Equity plan already submitted."}), 400

    # Calculate tokens: 1 token per 1%
    tokens_earned = percentage

    # Get current round
    current_round = 1  # Default to round 1
    last_signal = db.session.query(db.func.max(SandboxSignal.round)).filter_by(user_id=user_id).scalar()
    last_launch = db.session.query(db.func.max(SandboxLaunch.round)).filter_by(user_id=user_id).scalar()
    if last_signal or last_launch:
        current_round = max(last_signal or 0, last_launch or 0, 1)

    equity_plan = EquityPlan(
        user_id=user_id,
        percentage=percentage,
        tokens=tokens_earned,
        submitted_at=datetime.utcnow()
    )
    db.session.add(equity_plan)
    
    history_entry = SandboxHistory(
        user_id=user_id,
        round=current_round,
        action_type='equity_plan',
        tokens_spent=0,  # No tokens spent, only earned
        timestamp=datetime.utcnow()
    )
    db.session.add(history_entry)
    
    db.session.commit()

    total_tokens_available = calculate_remaining_tokens(user_id)

    return jsonify({
        "percentage": percentage,
        "tokens_earned": tokens_earned,
        "total_tokens_available": total_tokens_available,
        "message": f"Successfully submitted equity plan. You earned {tokens_earned} tokens."
    })

@sandbox_bp.route("/api/sandbox/summary", methods=["GET"])
@token_required
def simulation_summary():
    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found."}), 400

    # Get all signals purchased
    signals = SandboxSignal.query.filter_by(user_id=user_id).all()
    total_signals = len(signals)
    total_tokens_spent_signals = sum(signal.cost for signal in signals)

    # Get all launches
    launches = SandboxLaunch.query.filter_by(user_id=user_id).all()
    total_launches = len(launches)
    total_revenue = sum(launch.revenue for launch in launches)
    total_cost = sum(launch.cost for launch in launches)
    total_profit = sum(launch.profit for launch in launches)
    total_tokens_spent_launches = total_launches * 2  # Each launch costs 2 tokens

    # Get equity plan if exists
    equity_plan = EquityPlan.query.filter_by(user_id=user_id).first()
    equity_percentage = 0
    equity_tokens_earned = 0
    if equity_plan:
        equity_percentage = equity_plan.percentage
        equity_tokens_earned = equity_plan.tokens

    # Calculate final revenue after equity deduction
    final_revenue = total_revenue
    if equity_plan:
        equity_deduction = total_revenue * (equity_percentage / 100)
        final_revenue = total_revenue - equity_deduction

    # Calculate total tokens spent and remaining
    total_tokens_spent = total_tokens_spent_signals + total_tokens_spent_launches
    total_tokens_available = INITIAL_TOKENS + equity_tokens_earned
    remaining_tokens = total_tokens_available - total_tokens_spent

    # Get signals by type
    signals_by_type = {}
    for signal in signals:
        signal_type = signal.signal_type
        if signal_type not in signals_by_type:
            signals_by_type[signal_type] = 0
        signals_by_type[signal_type] += 1

    # Get subscription tokens
    subscription = SandBoxSubscriptionTokens.query.filter_by(user_id=user_id).first()
    subscription_tokens = subscription.subscription_tokens if subscription else 0

    return jsonify({
        "summary": {
            "user_id": user_id,
            "total_signals": total_signals,
            "signals_by_type": signals_by_type,
            "total_launches": total_launches,
            "total_revenue": round(total_revenue, 2),
            "total_cost": round(total_cost, 2),
            "total_profit": round(total_profit, 2),
            "final_revenue_after_equity": round(final_revenue, 2),
            "tokens_spent": total_tokens_spent,
            "tokens_earned_from_equity": equity_tokens_earned,
            "remaining_tokens": remaining_tokens,
            "equity_percentage": equity_percentage,
            "equity_deduction": round(total_revenue * (equity_percentage / 100), 2) if equity_plan else 0,
            "subscription_tokens": subscription_tokens
        }
    })

@sandbox_bp.route("/api/sandbox/comprehension-question", methods=["POST"])
@token_required
def submit_comprehension_question():
    data = request.json
    user_id = g.user.get('user', {}).get('id')
    answer = data.get('answer')

    if not answer:
        return jsonify({"error": "Answer is required"}), 400

    question_entry = ComprehensionReinforcementQuestion(
        user_id=user_id,
        answer=answer
    )
    db.session.add(question_entry)
    db.session.commit()

    return jsonify({"message": "Answer submitted successfully"}), 200

@sandbox_bp.route("/api/sandbox/buy-subscription", methods=["POST"])
@token_required
def buy_subscription():
    data = request.get_json()
    tokens = data.get("tokens")
    user_id = g.user.get('user', {}).get('id')

    if not tokens or not isinstance(tokens, int):
        return jsonify({"error": "Invalid number of tokens provided."}), 400

    # Determine plan name based on tokens
    plan_names = {2: 'Basic', 4: 'Standard', 6: 'Premium'}
    plan_name = plan_names.get(tokens, 'Custom')

    subscription = SandBoxSubscriptionTokens.query.filter_by(user_id=user_id).first()

    if subscription:
        subscription.subscription_tokens += tokens
    else:
        subscription = SandBoxSubscriptionTokens(
            user_id=user_id,
            subscription_tokens=tokens
        )
        db.session.add(subscription)

    # Get current round
    current_round = 1  # Default to round 1
    last_signal = db.session.query(db.func.max(SandboxSignal.round)).filter_by(user_id=user_id).scalar()
    last_launch = db.session.query(db.func.max(SandboxLaunch.round)).filter_by(user_id=user_id).scalar()
    if last_signal or last_launch:
        current_round = max(last_signal or 0, last_launch or 0, 1)

    # Add entry to SandboxHistory with plan details
    history_entry = SandboxHistory(
        user_id=user_id,
        round=current_round,
        action_type='sub_purchase',
        tokens_spent=0,  # No tokens spent, only earned
        timestamp=datetime.utcnow()
    )
    db.session.add(history_entry)
    
    history_entry.signal_type = f"{plan_name}_{tokens}"
    
    db.session.commit()

    return jsonify({
        "message": f"Successfully purchased {tokens} tokens.",
        "total_subscription_tokens": subscription.subscription_tokens
    }), 200

@sandbox_bp.route("/api/sandbox/mark-completion", methods=["POST"])
@token_required
def mark_sandbox_completion():
    user_id = g.user.get('user', {}).get('id')
    
    # Check if already completed
    existing_completion = QuizCompletion.query.filter_by(
        user_id=user_id, 
        quiz_name='sandbox'
    ).first()
    
    if existing_completion:
        return jsonify({"message": "Sandbox already completed"}), 200
    
    # Mark as completed
    completion = QuizCompletion(
        user_id=user_id,
        quiz_name='sandbox'
    )
    db.session.add(completion)
    db.session.commit()
    
    return jsonify({"message": "Sandbox marked as completed"}), 200

@sandbox_bp.route("/api/sandbox/check-completion", methods=["GET"])
@token_required
def check_sandbox_completion():
    user_id = g.user.get('user', {}).get('id')
    
    completion = QuizCompletion.query.filter_by(
        user_id=user_id, 
        quiz_name='sandbox'
    ).first()
    
    return jsonify({"completed": completion is not None}), 200