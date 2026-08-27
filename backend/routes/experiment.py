from flask import Blueprint, request, jsonify, g
from models import (db, ExperimentSignal, ExperimentLaunch, ExperimentHistory, 
                    ExperimentEquityPlan, ExperimentSubscriptionTokens, ExperimentActiveSubscription, 
                    QuizCompletion, ExperimentSummary)
import numpy as np
from datetime import datetime
from auth_utils import token_required
from constants.experiment_constants import (
    FIXED_SIGNALS,
    TRUE_MARKET_VALUES,
    PLAN_TYPE_SUB,
    SUBSCRIPTION_PLANS,
    INITIAL_TOKENS,
    TOTAL_ROUNDS,
)

experiment_bp = Blueprint('experiment', __name__)

def calculate_remaining_tokens(user_id: int) -> int:

    """
        Called every time tokens are spent or received to calculate the number of tokens remaining.
    """

    #Get tokens spent on signal purchases
    total_tokens_used_signals = db.session.query(db.func.sum(ExperimentSignal.cost)).filter_by(
        user_id=user_id
    ).scalar() or 0
    
    # Get tokens spent on product launches
    total_tokens_used_launches = db.session.query(db.func.sum(ExperimentHistory.tokens_spent)).filter_by(
        user_id=user_id,
        action_type='product_launch'
    ).scalar() or 0
    
    # Get tokens spent on subscription purchases
    total_tokens_used_subscriptions = db.session.query(db.func.sum(ExperimentHistory.tokens_spent)).filter_by(
        user_id=user_id,
        action_type='sub_purchase'
    ).scalar() or 0
    
    # Get tokens spent on round advancement
    total_tokens_used_round_advancement = db.session.query(db.func.sum(ExperimentHistory.tokens_spent)).filter_by(
        user_id=user_id,
        action_type='round_advancement'
    ).scalar() or 0
    
    # Get tokens from equity plan
    equity_tokens = db.session.query(db.func.sum(ExperimentEquityPlan.tokens)).filter_by(
        user_id=user_id
    ).scalar() or 0
    
    # Get total revenue earned from product launches
    total_revenue_earned = db.session.query(db.func.sum(ExperimentHistory.revenue)).filter_by(
        user_id=user_id,
        action_type='product_launch'
    ).scalar() or 0
    
    total_tokens_used = total_tokens_used_signals + total_tokens_used_launches + total_tokens_used_subscriptions + total_tokens_used_round_advancement
    total_tokens_available = INITIAL_TOKENS + equity_tokens + total_revenue_earned
    return max(float(total_tokens_available) - float(total_tokens_used), 0.00)

@experiment_bp.route("/api/experiment/buy-signal", methods=["POST"])
@token_required
def buy_signal():

    """
    Handles signal purchase
    """
    # Get data from frontend: what signals does the user want to buy?
    data = request.get_json()

    # Unpack information from data
    round_num = data.get("round")
    market = data.get("market")
    signal_type_raw = data.get("signal_type")
    plan_type = data.get("plan_type")

    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found in context."}), 400

    if not (round_num and market and signal_type_raw):
        return jsonify({"error": "Missing required fields."}), 400

    if plan_type is None:
        plan_type = int(user_id) % 2  # 0 = SUB, 1 = PPS

    # Signal names have been renamed. Mapping new names used in frontend to old names used in backend
    SIGNAL_LABEL_TO_ID = {
        "Feature 1": "price",
        "Feature 2": "quality",
    }

    signal_id = SIGNAL_LABEL_TO_ID.get(signal_type_raw, signal_type_raw)

    # Normalize market into key ("Market 1" → "market_1")
    market_key = market.lower().replace(" ", "_")

    fixed_signal_key = f"{signal_id}_{market_key}" #feature_1_market_1

    signals_this_round = ExperimentSignal.query.filter_by(
        user_id=user_id,
        round=round_num
    ).count()

    tokens_remaining = calculate_remaining_tokens(user_id)
    cost = 1.0
    

    if plan_type == PLAN_TYPE_SUB:
        active = _get_active_subscription(user_id, round_num)

        # No cost for signals covered by subscription plan
        if active and signals_this_round < active.signals_per_round:
            cost = 0.0
        
        # Pay-per-signal if signal is not covered by subscription plan
        else:
            if tokens_remaining < 1:
                return jsonify({
                    "error": "Insufficient tokens.",
                    "required": cost,
                    "available": tokens_remaining
                }), 400
    else:

        # Pay-per-signal
        if tokens_remaining < cost:
            return jsonify({
                "error": "Insufficient tokens.",
                "required": cost,
                "available": tokens_remaining
            }), 400

    fixed_values = FIXED_SIGNALS.get(fixed_signal_key)
    if not fixed_values or round_num < 1 or round_num > TOTAL_ROUNDS:
        return jsonify({"error": "Invalid signal type or round."}), 400

    # Get signal value
    signal_value = fixed_values[round_num - 1]

    new_signal = ExperimentSignal(
        user_id=user_id,
        round=round_num,
        market=market,
        signal_type=signal_id,  
        signal_value=signal_value,
        cost=cost,
        timestamp=datetime.utcnow()
    )
    db.session.add(new_signal)

    history_entry = ExperimentHistory(
        user_id=user_id,
        round=round_num,
        action_type='signal_purchase',
        market=market,
        signal_type=signal_id,
        signal_value=signal_value,
        tokens_spent=cost,
        timestamp=datetime.utcnow()
    )
    db.session.add(history_entry)

    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Database error: {str(e)}"}), 500

    return jsonify({
        "signal_value": signal_value,
        "tokens_remaining": tokens_remaining - cost,
        "cost": cost
    })

@experiment_bp.route("/api/experiment/launch-product", methods=["POST"])
@token_required
def launch_product():

    """
    Handles product launch
    """

    # Get data from frontend
    data = request.get_json()
    round_num = data.get("round")
    market = data.get("market")
    price = data.get("price") # Now called feature 1
    quality = data.get("quality") # Now called feature 2

    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found."}), 400

    if not all([round_num, market, price is not None, quality is not None]):
        return jsonify({"error": "Please fill in all required fields for the launch."}), 400

    if market != "Market 1":
        return jsonify({"error": "Invalid market. Only Market 1 is available."}), 400

    existing_launch = ExperimentLaunch.query.filter_by(
        user_id=user_id, round=round_num
    ).count()
    if existing_launch > 0:
        return jsonify({"error": "You have already launched a product in this round."}), 400

    tokens_remaining = calculate_remaining_tokens(user_id)
    launch_cost = 3.0

    # Verify user has enough tokens to launch product
    if tokens_remaining < launch_cost:
        return jsonify({
            "error": "Insufficient tokens to launch.",
            "required": launch_cost,
            "available": tokens_remaining
        }), 400

    true_vals = TRUE_MARKET_VALUES.get(market)
    if not true_vals:
        return jsonify({"error": "Invalid market."}), 400

    # Get actual/ideal values
    demand = true_vals["demand"]
    idealprice = true_vals["price"]
    idealquality = true_vals["quality"]

    # Calculate revenue
    revenue = float(demand * np.exp(-1 * ((price - idealprice) ** 2 + (quality - idealquality) ** 2)))

    # Profit and Market Share were introduced in the 1st UnicSim doc
    # Assigned to 0 because formula has not be finialized by the team
    profit = 0
    market_share = 0
    
    revenue_message = None
    if revenue < 0.01:
        revenue_message = "Product configuration too far from ideal. Revenue too small."
        revenue = 0.0

    launch = ExperimentLaunch(
        user_id=user_id,
        round=round_num,
        market=market,
        price=price,
        quality=quality,
        revenue=revenue,
        cost=launch_cost,
        profit=profit,
        market_share=market_share,
        timestamp=datetime.utcnow()
    )
    db.session.add(launch)

    history_entry = ExperimentHistory(
        user_id=user_id,
        round=round_num,
        action_type='product_launch',
        market=market,
        price=price,
        quality=quality,
        revenue=revenue,
        cost=launch_cost,
        profit=profit,
        market_share=market_share,
        tokens_spent=launch_cost,
        timestamp=datetime.utcnow()
    )
    db.session.add(history_entry)

    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Database error: {str(e)}"}), 500

    response_data = {
        "results": [{"market": market, "revenue": revenue, "cost": launch_cost}],
        "total_revenue": revenue,
        "total_cost": launch_cost,
        "revenue": revenue
    }
    if revenue_message:
        response_data["message"] = revenue_message
    return jsonify(response_data)

@experiment_bp.route("/api/experiment/status", methods=["GET"])
@token_required
def experiment_status():

    """
    Query database and get all data at a specific round
    """
    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found."}), 400

    # Get round from query string
    round_num = request.args.get("round", type=int)
    
    if not round_num:
        # Find latest round with any activity for the user, else default to 1
        last_signal = db.session.query(db.func.max(ExperimentSignal.round)).filter_by(user_id=user_id).scalar()
        last_launch = db.session.query(db.func.max(ExperimentLaunch.round)).filter_by(user_id=user_id).scalar()
        last_advance = db.session.query(db.func.max(ExperimentHistory.round)).filter_by(
            user_id=user_id, action_type='round_advancement'
        ).scalar()
        round_num = max(last_signal or 0, last_launch or 0, last_advance or 0, 1)

    tokens_remaining = calculate_remaining_tokens(user_id)
    plan_type = int(user_id) % 2  # 0 = SUB, 1 = PPS

    subscription = ExperimentSubscriptionTokens.query.filter_by(user_id=user_id).first()
    subscription_tokens = subscription.subscription_tokens if subscription else 0

    equity_plan = ExperimentEquityPlan.query.filter_by(user_id=user_id).first()
    equity_plan_submitted = equity_plan is not None

    active_sub = _get_active_subscription(user_id, round_num)
    active_subscription = None
    if active_sub:
        end_round = active_sub.start_round + active_sub.duration_rounds - 1
        remaining_rounds = max(0, end_round - round_num + 1)
        signals_used_this_round = ExperimentSignal.query.filter_by(
            user_id=user_id, round=round_num
        ).count()
        active_subscription = {
            "active": True,
            "start_round": active_sub.start_round,
            "duration_rounds": active_sub.duration_rounds,
            "signals_per_round": active_sub.signals_per_round,
            "remaining_rounds": remaining_rounds,
            "signals_used_this_round": signals_used_this_round,
        }

    signals = ExperimentSignal.query.filter_by(user_id=user_id, round=round_num).all()
    signals_data = [{
        "signal_type": s.signal_type,
        "market": s.market,
        "signal_value": s.signal_value,
        "cost": s.cost
    } for s in signals]

    launch_data = None
    launch_record = ExperimentLaunch.query.filter_by(user_id=user_id, round=round_num).first()
    if launch_record:
        launch_data = {
            "market": launch_record.market,
            "price": launch_record.price,
            "quality": launch_record.quality,
            "revenue": launch_record.revenue,
            "cost": launch_record.cost,
            "profit": 0,
            "market_share": 0,
            "timestamp": launch_record.timestamp.isoformat()
        }

    history = ExperimentHistory.query.filter_by(user_id=user_id).order_by(ExperimentHistory.timestamp.asc()).all()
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
            "signal_value": h.signal_value,
            "price": h.price,
            "quality": h.quality,
            "price_a": h.price_a,
            "quality_a": h.quality_a,
            "price_b": h.price_b,
            "quality_b": h.quality_b,
            "revenue": h.revenue,
            "revenue_a": h.revenue_a,
            "revenue_b": h.revenue_b,
            "cost": h.cost,
            "profit": h.profit,
            "market_share": h.market_share,
            "tokens_spent": h.tokens_spent,
            "timestamp": h.timestamp.isoformat()
        }
        if h.action_type == 'equity_plan' and equity_plan:
            history_item["equity_tokens_received"] = equity_plan.tokens
            history_item["equity_tokens_deducted"] = equity_plan.tokens_deducted
        history_data.append(history_item)

    return jsonify({
        "round": round_num,
        "user_id": user_id,
        "tokens_remaining": tokens_remaining,
        "subscription_tokens": subscription_tokens,
        "equity_plan_submitted": equity_plan_submitted,
        "plan_type": plan_type,
        "active_subscription": active_subscription,
        "signals": signals_data,
        "launch": launch_data,
        "history": history_data,
        "total_rounds": TOTAL_ROUNDS
    })

@experiment_bp.route("/api/experiment/equity-plan", methods=["POST"])
@token_required
def equity_plan():
    data = request.get_json()
    tokens_received = data.get("tokens_received")
    tokens_deducted = data.get("tokens_deducted")

    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found."}), 400

    if not tokens_received or not isinstance(tokens_received, (int, float)) or tokens_received <= 0:
        return jsonify({"error": f"Invalid tokens_received value: {tokens_received} (type: {type(tokens_received)})"}), 400

    if not tokens_deducted or not isinstance(tokens_deducted, (int, float)) or tokens_deducted <= 0:
        return jsonify({"error": f"Invalid tokens_deducted value: {tokens_deducted} (type: {type(tokens_deducted)})"}), 400

    existing_plan = ExperimentEquityPlan.query.filter_by(user_id=user_id).first()
    if existing_plan:
        return jsonify({"error": "Equity plan already submitted."}), 400

    # Get current round
    current_round = 1  
    last_signal = db.session.query(db.func.max(ExperimentSignal.round)).filter_by(user_id=user_id).scalar()
    last_launch = db.session.query(db.func.max(ExperimentLaunch.round)).filter_by(user_id=user_id).scalar()
    if last_signal or last_launch:
        current_round = max(last_signal or 0, last_launch or 0, 1)

    equity_plan = ExperimentEquityPlan(
        user_id=user_id,
        percentage=tokens_received,  # Store tokens_received in percentage field for backward compatibility
        tokens=tokens_received,
        tokens_deducted=tokens_deducted,
        submitted_at=datetime.utcnow()
    )
    db.session.add(equity_plan)
    

    history_entry = ExperimentHistory(
        user_id=user_id,
        round=current_round,
        action_type='equity_plan',
        tokens_spent=0,  # No tokens spent, only earned
        timestamp=datetime.utcnow()
    )
    db.session.add(history_entry)
    
    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Database error: {str(e)}"}), 500

    # Calculate new total tokens available
    total_tokens_available = calculate_remaining_tokens(user_id)

    return jsonify({
        "tokens_received": tokens_received,
        "tokens_deducted": tokens_deducted,
        "total_tokens_available": total_tokens_available,
        "message": f"Successfully submitted equity plan. You received {tokens_received} tokens."
    })

@experiment_bp.route("/api/experiment/summary", methods=["GET"])
@token_required
def experiment_summary():
    """
    Calculate the result of the experiment
    """
    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found."}), 400

    # Get all signals purchased
    signals = ExperimentSignal.query.filter_by(user_id=user_id).all()
    total_signals = len(signals)
    total_tokens_spent_signals = sum(signal.cost for signal in signals)

    # Get all launches
    launches = ExperimentLaunch.query.filter_by(user_id=user_id).all()
    total_launches = len(launches)
    total_revenue = sum(launch.revenue for launch in launches)
    total_cost = sum(launch.cost for launch in launches)
    total_tokens_spent_launches = total_launches * 3  # Each launch costs 3 tokens

    # Get tokens spent on round advancements
    round_advancements = ExperimentHistory.query.filter_by(
        user_id=user_id, 
        action_type='round_advancement'
    ).all()
    total_tokens_spent_round_advancements = sum(advancement.tokens_spent for advancement in round_advancements)

    # Get equity plan if exists
    equity_plan = ExperimentEquityPlan.query.filter_by(user_id=user_id).first()
    equity_tokens_earned = 0
    equity_tokens_deducted = 0
    if equity_plan:
        equity_tokens_earned = equity_plan.tokens
        equity_tokens_deducted = equity_plan.tokens_deducted
    
    subscription_plan = ExperimentActiveSubscription.query.filter_by(user_id=user_id).all()
    tokens_spent_for_sub = sum(sub.tokens_paid for sub in subscription_plan)

    # Calculate final revenue (previously we had to deduct equity tokens at the end, so the new value was stored in final_revenue)
    final_revenue = total_revenue

    # Calculate total tokens spent and remaining 
    total_tokens_spent = total_tokens_spent_signals + total_tokens_spent_launches + total_tokens_spent_round_advancements + tokens_spent_for_sub
    total_tokens_available = INITIAL_TOKENS + equity_tokens_earned + total_revenue
    remaining_tokens = total_tokens_available - total_tokens_spent 

    final_tokens = total_tokens_available - total_tokens_spent 

    # Store summary data in database
    existing_summary = ExperimentSummary.query.filter_by(user_id=user_id).first()
    if existing_summary:
        # Update existing summary
        existing_summary.total_revenue = total_revenue
        existing_summary.final_tokens = final_tokens
    else:
        # Create new summary
        new_summary = ExperimentSummary(
            user_id=user_id,
            total_revenue=total_revenue,
            final_tokens=final_tokens
        )
        db.session.add(new_summary)
    
    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"Error saving experiment summary: {e}")

    # Get signals by type and market
    signals_by_type_and_market = {}
    for signal in signals:
        signal_type = signal.signal_type
        market = signal.market
        
        if signal_type not in signals_by_type_and_market:
            signals_by_type_and_market[signal_type] = {}
        
        if market not in signals_by_type_and_market[signal_type]:
            signals_by_type_and_market[signal_type][market] = 0
        
        signals_by_type_and_market[signal_type][market] += 1

    return jsonify({
        "summary": {
            "user_id": user_id,
            "total_signals": total_signals,
            "signals_by_type": signals_by_type_and_market,
            "total_launches": total_launches,
            "total_revenue": round(total_revenue, 2),
            "total_cost": round(total_cost, 2),
            "final_revenue": round(final_revenue, 2),
            "tokens_spent": total_tokens_spent,
            "tokens_earned_from_equity": equity_tokens_earned,
            "tokens_deducted_from_equity": equity_tokens_deducted,
            "remaining_tokens": remaining_tokens,
            "final_tokens": round(final_tokens, 2)
        }
    })

@experiment_bp.route("/api/experiment/buy-subscription", methods=["POST"])
@token_required
def buy_subscription():

    """
    Purchase a subscription plan. 6 options: (2,4,6) rounds x (1,2) signals/round. Locked for duration.
    """

    # Get data from frontend
    data = request.get_json()
    plan_id = data.get("plan_id")  # "2_1", "4_2", "6_1"
    user_id = g.user.get('user', {}).get('id')

    if not plan_id or not isinstance(plan_id, str):
        return jsonify({"error": "Invalid plan_id."}), 400

    plan = next((p for p in SUBSCRIPTION_PLANS if p["id"] == plan_id), None)
    if not plan:
        return jsonify({"error": "Unknown subscription plan."}), 400

    price = plan["price"]
    tokens_remaining = calculate_remaining_tokens(user_id)
    if tokens_remaining < price:
        return jsonify({"error": "Insufficient tokens to purchase this subscription."}), 400

    # Current round = furthest round reached (signals, launches, or round_advancement)
    last_signal = db.session.query(db.func.max(ExperimentSignal.round)).filter_by(user_id=user_id).scalar()
    last_launch = db.session.query(db.func.max(ExperimentLaunch.round)).filter_by(user_id=user_id).scalar()
    last_history_round = db.session.query(db.func.max(ExperimentHistory.round)).filter_by(user_id=user_id).scalar()
    current_round = max(last_signal or 0, last_launch or 0, last_history_round or 0, 1)

    if _get_active_subscription(user_id, current_round):
        return jsonify({"error": "You already have an active subscription. It is locked for its duration."}), 400

    sub = ExperimentActiveSubscription(
        user_id=user_id,
        start_round=current_round,
        duration_rounds=plan["duration_rounds"],
        signals_per_round=plan["signals_per_round"],
        tokens_paid=price,
        created_at=datetime.utcnow()
    )
    db.session.add(sub)

    history_entry = ExperimentHistory(
        user_id=user_id,
        round=current_round,
        action_type='sub_purchase',
        tokens_spent=price,
        timestamp=datetime.utcnow()
    )
    db.session.add(history_entry)
    history_entry.signal_type = f"{plan_id}_{plan['duration_rounds']}r_{plan['signals_per_round']}s"

    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Database error: {str(e)}"}), 500

    return jsonify({
        "message": f"Subscription active: {plan['signals_per_round']} signal(s)/round for {plan['duration_rounds']} rounds.",
        "plan_id": plan_id,
        "duration_rounds": plan["duration_rounds"],
        "signals_per_round": plan["signals_per_round"],
        "start_round": current_round,
    }), 200

def _get_active_subscription(user_id: int, current_round: int):

    """
    Return active subscription covering current_round, or None.
    """

    sub = ExperimentActiveSubscription.query.filter_by(user_id=user_id).order_by(
        ExperimentActiveSubscription.created_at.desc()
    ).first()

    if not sub:
        return None
    
    end_round = sub.start_round + sub.duration_rounds - 1

    if sub.start_round <= current_round <= end_round:
        return sub
    
    return None

@experiment_bp.route("/api/experiment/subscription-plans", methods=["GET"])
def get_subscription_plans():

    """
    Return the 6 subscription plan options.
    """

    return jsonify({"plans": SUBSCRIPTION_PLANS}), 200

@experiment_bp.route("/api/experiment/mark-completion", methods=["POST"])
@token_required
def mark_experiment_completion():

    """
    Mark the user has completed the experiment to lock them out from retrying
    """
    user_id = g.user.get('user', {}).get('id')
    
    # Check if already completed
    existing_completion = QuizCompletion.query.filter_by(
        user_id=user_id, 
        quiz_name='experiment'
    ).first()
    
    if existing_completion:
        return jsonify({"message": "Experiment already completed"}), 200
    
    # Mark as completed
    completion = QuizCompletion(
        user_id=user_id,
        quiz_name='experiment'
    )
    db.session.add(completion)
    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Database error: {str(e)}"}), 500
    
    return jsonify({"message": "Experiment marked as completed"}), 200

@experiment_bp.route("/api/experiment/signal-history", methods=["GET"])
@token_required
def get_signal_history():

    """
    Query database and return all signals purchased to display on frontend - right-panel
    """
    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found in context."}), 400

    # Get all signals for the user
    signals = ExperimentSignal.query.filter_by(user_id=user_id).order_by(
        ExperimentSignal.round, ExperimentSignal.market, ExperimentSignal.signal_type
    ).all()

    signal_history = []

    SIGNAL_TYPE_MAP = {
        "price": "Feature 1",
        "quality": "Feature 2",
        "demand": "Feature 3",
    }

    for signal in signals:
        raw_type = signal.signal_type.split('_')[0]

        signal_history.append({
            "round": signal.round,
            "market": signal.market,
            "signal_type": SIGNAL_TYPE_MAP.get(raw_type, raw_type.title()),
            "signal_value": signal.signal_value
        })


    return jsonify({"signal_history": signal_history}), 200

@experiment_bp.route("/api/experiment/check-completion", methods=["GET"])
@token_required
def check_experiment_completion():

    """
    Lock user out from retrying experiment
    """

    user_id = g.user.get('user', {}).get('id')
    
    completion = QuizCompletion.query.filter_by(
        user_id=user_id, 
        quiz_name='experiment'
    ).first()
    
    return jsonify({"completed": completion is not None}), 200 

@experiment_bp.route("/api/experiment/has-started", methods=["GET"])
@token_required
def has_started_experiment():
    """
    Whether the user has any experiment activity at all — used to route a
    re-logged-in user straight back into the experiment instead of survey/tests.
    """
    user_id = g.user.get('user', {}).get('id')
    started = ExperimentHistory.query.filter_by(user_id=user_id).first() is not None
    return jsonify({"started": started}), 200

@experiment_bp.route("/api/experiment/advance-round", methods=["POST"])
@token_required
def advance_round():

    """
    Handle round advacement - deduct 3 tokens
    """
    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found."}), 400

    data = request.get_json()
    current_round = data.get("current_round")
    
    if not current_round or not isinstance(current_round, int):
        return jsonify({"error": "Invalid current round provided."}), 400

    # Check if user has enough tokens for round advancement
    tokens_remaining = calculate_remaining_tokens(user_id)
    if tokens_remaining < 3:
        return jsonify({"error": "Insufficient tokens to advance to next round."}), 400

    # Get current round
    new_round = current_round + 1
    
    # Add history entry for round advancement
    history_entry = ExperimentHistory(
        user_id=user_id,
        round=new_round,
        action_type='round_advancement',
        tokens_spent=3,  # Deduct 3 token for round advancement
        timestamp=datetime.utcnow()
    )
    db.session.add(history_entry)
    
    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"Database error: {e}")
        return jsonify({"error": f"Database error: {str(e)}"}), 500

    # Calculate new total tokens available
    total_tokens_available = calculate_remaining_tokens(user_id)

    return jsonify({
        "new_round": new_round,
        "tokens_remaining": total_tokens_available,
        "message": f"Advanced to round {new_round}. 1 token deducted."
    })

@experiment_bp.route("/api/experiment/delete-user-data", methods=["DELETE"])
@token_required
def delete_user_data():
    """
    Delete all data related to the user to allow retrying for testing. 
    MUST BE REMOVED BEFORE FINAL RELEASE!
    """
    print("DELETE /api/experiment/delete-user-data endpoint called")
    user_id = g.user.get('user', {}).get('id')
    print(f"User ID: {user_id}")
    if not user_id:
        return jsonify({"error": "User ID not found."}), 400

    try:
        print("Starting deletion of user data...")
        # Delete all records for the user from all tables
        # Equity plan tables
        db.session.execute(db.text("DELETE FROM equity_plan WHERE user_id = :user_id"), {"user_id": user_id})
        print("Deleted from equity_plan")
        
        # Sandbox tables
        db.session.execute(db.text("DELETE FROM sandbox_launch WHERE user_id = :user_id"), {"user_id": user_id})
        db.session.execute(db.text("DELETE FROM sandbox_history WHERE user_id = :user_id"), {"user_id": user_id})
        db.session.execute(db.text("DELETE FROM sandbox_signals WHERE user_id = :user_id"), {"user_id": user_id})
        db.session.execute(db.text("DELETE FROM sandbox_subscription_tokens WHERE user_id = :user_id"), {"user_id": user_id})
        print("Deleted from sandbox tables")
        
        # Experiment tables
        db.session.execute(db.text("DELETE FROM experiment_equity_plan WHERE user_id = :user_id"), {"user_id": user_id})
        db.session.execute(db.text("DELETE FROM experiment_history WHERE user_id = :user_id"), {"user_id": user_id})
        db.session.execute(db.text("DELETE FROM experiment_launch WHERE user_id = :user_id"), {"user_id": user_id})
        db.session.execute(db.text("DELETE FROM experiment_signals WHERE user_id = :user_id"), {"user_id": user_id})
        db.session.execute(db.text("DELETE FROM experiment_subscription_tokens WHERE user_id = :user_id"), {"user_id": user_id})
        db.session.execute(db.text("DELETE FROM experiment_active_subscription WHERE user_id = :user_id"), {"user_id": user_id})
        print("Deleted from experiment tables")
        
        # Summary tables
        db.session.execute(db.text("DELETE FROM sandbox_summary WHERE user_id = :user_id"), {"user_id": user_id})
        db.session.execute(db.text("DELETE FROM experiment_summary WHERE user_id = :user_id"), {"user_id": user_id})
        print("Deleted from summary tables")
        
        # Quiz completion table
        db.session.execute(db.text("DELETE FROM quiz_completion WHERE user_id = :user_id"), {"user_id": user_id})
        print("Deleted from quiz_completion")
        
        db.session.commit()
        print("Database commit successful")
        
        return jsonify({
            "message": f"Successfully deleted all data for user {user_id}",
            "user_id": user_id
        }), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"Database error: {e}")
        return jsonify({"error": f"Database error: {str(e)}"}), 500 