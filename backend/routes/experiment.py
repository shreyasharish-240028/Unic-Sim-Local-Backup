from flask import Blueprint, request, jsonify, g
from models import db, ExperimentSignal, ExperimentLaunch, ExperimentHistory, ExperimentEquityPlan, ExperimentSubscriptionTokens, QuizCompletion, ExperimentSummary
import numpy as np
from datetime import datetime
from auth_utils import token_required

experiment_bp = Blueprint('experiment', __name__)

FIXED_SIGNALS = {
    "price_market_A":    [59.4, 57.8, 59.6, 59.0, 59.5, 61.3, 61.2, 58.3, 57.6, 64.4, 56.3, 63.4],
    "quality_market_A":  [82.2, 78.3, 80.9, 81.9, 77.0, 79.4, 79.9, 82.1, 77.9, 80.2, 79.1, 78.3],
    "price_market_B": [38.6, 38.8, 38.6, 43.7, 42.5, 39.0, 40.6, 41.9, 38.8, 37.7, 40.1, 40.9],
    "quality_market_B": [63.2, 58.7, 59.0, 61.8, 60.9, 58.0, 59.1, 61.4, 59.0, 62.2, 57.6, 61.1],
}

TRUE_MARKET_VALUES = {
    "Market A": {"price": 60, "quality": 80, "demand": 7},
    "Market B": {"price": 40, "quality": 60, "demand": 4},
}

INITIAL_TOKENS = 30
TOTAL_ROUNDS = 10

def calculate_remaining_tokens(user_id: int) -> int:

    total_tokens_used_signals = db.session.query(db.func.sum(ExperimentSignal.cost)).filter_by(
        user_id=user_id
    ).scalar() or 0
    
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
    """Handle a request to purchase a signal for a given round and market."""

    # Extract and validate request data 
    data = request.get_json()
    round_num = data.get("round")
    market = data.get("market")
    signal_type = data.get("signal_type")
    plan_type = data.get("plan_type")  

    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found in context."}), 400

    if not (round_num and market and signal_type):
        return jsonify({"error": "Missing required fields."}), 400

    # Determine plan type from user_id 
    if plan_type is None:
        plan_type = int(user_id) % 3

    # Get purchase history and subscription info 
    # Count how many signals have already been purchased this round 
    signals_this_round = ExperimentSignal.query.filter_by(
        user_id=user_id,
        round=round_num
    ).count()

    # Get subscription tokens
    subscription = ExperimentSubscriptionTokens.query.filter_by(user_id=user_id).first()
    subscription_tokens = subscription.subscription_tokens if subscription else 0

    tokens_remaining = calculate_remaining_tokens(user_id)
    
    # Handle subscription plan users (plan_type === 0)
    if plan_type == 0:
        # For subscription plan users, only use subscription tokens
        if subscription_tokens <= 0:
            return jsonify({
                "error": "Insufficient subscription tokens.",
                "required": 1,
                "available": subscription_tokens
            }), 400
        
        # Deduct from subscription tokens 
        subscription.subscription_tokens -= 1
        cost = 1.0
        cost_from_regular = 0.0
    else:
        # For equity plan users (plan_type === 1) and no plan users (plan_type === 2)
        n = signals_this_round + 1  
        cost = 0.1 * n * n + 0.9 * n

        cost_from_regular = cost

        if tokens_remaining < cost:
            return jsonify({
                "error": "Insufficient tokens.",
                "required": cost,
                "available": tokens_remaining
            }), 400

    # Retrieve the fixed signal value for this type and round 
    fixed_values = FIXED_SIGNALS.get(signal_type)
    if not fixed_values or round_num < 1 or round_num > TOTAL_ROUNDS:
        return jsonify({"error": "Invalid signal type or round."}), 400
    signal_value = fixed_values[round_num - 1] # round_num is 1-indexed

    new_signal = ExperimentSignal(
        user_id=user_id,
        round=round_num,
        market=market,
        signal_type=signal_type,
        signal_value=signal_value,
        cost=cost_from_regular,  
        timestamp=datetime.utcnow()
    )
    db.session.add(new_signal)
    
    history_entry = ExperimentHistory(
        user_id=user_id,
        round=round_num,
        action_type='signal_purchase',
        market=market,
        signal_type=signal_type,
        signal_value=signal_value,  
        tokens_spent=cost,  
        timestamp=datetime.utcnow()
    )
    db.session.add(history_entry)
    
    # Commit transaction to DB
    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return jsonify({"error": f"Database error: {str(e)}"}), 500

    return jsonify({
        "signal_value": signal_value,
        "tokens_remaining": tokens_remaining - cost_from_regular,
        "cost": cost
    })

@experiment_bp.route("/api/experiment/launch-product", methods=["POST"])
@token_required
def launch_product():
    data = request.get_json()
    round_num = data.get("round")
    market = data.get("market")
    price = data.get("price")
    quality = data.get("quality")
    
    # Dual market launch parameters
    price_a = data.get("price_a")
    quality_a = data.get("quality_a")
    price_b = data.get("price_b")
    quality_b = data.get("quality_b")

    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found."}), 400

    if market == "Market A and B":
        if not all([round_num, price_a is not None, quality_a is not None, price_b is not None, quality_b is not None]):
            return jsonify({"error": "Please fill in all required fields for both Market A and Market B."}), 400
        
        # Check if already launched this round
        existing_launches = ExperimentLaunch.query.filter_by(
            user_id=user_id, round=round_num
        ).count()
        if existing_launches > 0:
            return jsonify({"error": "You have already launched a product in this round."}), 400

        tokens_remaining = calculate_remaining_tokens(user_id)
        launch_cost = 8.0  # 4 tokens per market, total 8 for dual

        if tokens_remaining < launch_cost:
            return jsonify({
                "error": f"Insufficient tokens to launch. You need {launch_cost} tokens but only have {tokens_remaining} tokens remaining.",
                "required": launch_cost,
                "available": tokens_remaining
            }), 400

        # Launch in Market A
        true_vals_a = TRUE_MARKET_VALUES.get("Market A")
        if not true_vals_a:
            return jsonify({"error": "Invalid Market A."}), 400

        demand_a = true_vals_a["demand"]
        idealprice_a = true_vals_a["price"]
        idealquality_a = true_vals_a["quality"]
        revenue_a = float(demand_a * np.exp(-0.05 * (price_a - idealprice_a) ** 2) * np.exp(-0.05 * (quality_a - idealquality_a) ** 2))
        cost_a = 4.0  # 4 tokens per market
        
        # Check if revenue is too small
        if revenue_a < 0.01:
            revenue_a = 0.0
        
        launch_a = ExperimentLaunch(
            user_id=user_id,
            round=round_num,
            market="Market A",
            price=price_a,
            quality=quality_a,
            revenue=revenue_a,
            cost=cost_a,
            profit=0,  # Not calculated
            market_share=0,  # Not calculated
            timestamp=datetime.utcnow()
        )
        db.session.add(launch_a)
        
        # Launch in Market B
        true_vals_b = TRUE_MARKET_VALUES.get("Market B")
        if not true_vals_b:
            return jsonify({"error": "Invalid market configuration."}), 400
            
        demand_b = true_vals_b["demand"]
        idealprice_b = true_vals_b["price"]
        idealquality_b = true_vals_b["quality"]
        revenue_b = float(demand_b * np.exp(-0.05 * (price_b - idealprice_b) ** 2) * np.exp(-0.05 * (quality_b - idealquality_b) ** 2))
        cost_b = 4.0  # 4 tokens per market
        
        # Check if revenue is too small
        if revenue_b < 0.01:
            revenue_b = 0.0
        
        launch_b = ExperimentLaunch(
            user_id=user_id,
            round=round_num,
            market="Market B",
            price=price_b,
            quality=quality_b,
            revenue=revenue_b,
            cost=cost_b,
            profit=0,  # Not calculated
            market_share=0,  # Not calculated
            timestamp=datetime.utcnow()
        )
        db.session.add(launch_b)

        # Calculate total revenue only
        total_revenue = revenue_a + revenue_b
        total_cost = cost_a + cost_b

        # Check if total revenue is too small
        revenue_message = None
        if total_revenue < 0.01:
            revenue_message = "Product configuration too far from ideal. Revenue too small."
            total_revenue = 0.0

        # Add history entry for dual market launch
        history_entry = ExperimentHistory(
            user_id=user_id,
            round=round_num,
            action_type='product_launch',
            market="Market A and B",
            price_a=price_a,  # Market A price
            quality_a=quality_a,  # Market A quality
            price_b=price_b,  # Market B price
            quality_b=quality_b,  # Market B quality
            revenue=total_revenue,
            revenue_a = revenue_a,
            revenue_b = revenue_b,
            cost=total_cost,
            profit=0,  # Not calculated
            market_share=0,  # Not calculated
            tokens_spent=launch_cost,
            timestamp=datetime.utcnow()
        )
        db.session.add(history_entry)

        try:
            db.session.commit()
        except Exception as e:
            db.session.rollback()
            print(f"Database error: {e}")  # Debug line
            return jsonify({"error": f"Database error: {str(e)}"}), 500

        response_data = {
            "revenue": total_revenue,
            "cost": total_cost,
            "market_a_revenue": revenue_a,
            "market_b_revenue": revenue_b
        }
        
        if revenue_message:
            response_data["message"] = revenue_message
        
        return jsonify(response_data)

    else:
        # Single market launch
        if not all([round_num, market, price is not None, quality is not None]):
            return jsonify({"error": "Please fill in all required fields for the launch."}), 400

        # Check if already launched this round
        existing_launch = ExperimentLaunch.query.filter_by(
            user_id=user_id, round=round_num
        ).count()
        if existing_launch > 0:
            return jsonify({"error": "You have already launched a product in this round."}), 400

        # Calculate remaining tokens using helper function
        tokens_remaining = calculate_remaining_tokens(user_id)
        launch_cost = 4.0  # 4 tokens for single market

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

        demand = true_vals["demand"]
        idealprice = true_vals["price"]
        idealquality = true_vals["quality"]
        revenue = float(demand * np.exp(-0.05 * (price - idealprice) ** 2) * np.exp(-0.05 * (quality - idealquality) ** 2))
        cost = launch_cost
        profit = 0  # Not calculated
        market_share = 0  # Not calculated

        # Check if revenue is too small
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
            cost=cost,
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
            cost=cost,
            profit=profit,
            market_share=market_share,
            tokens_spent=launch_cost,
            timestamp=datetime.utcnow()
        )
        db.session.add(history_entry)
        
        total_revenue = revenue
        total_cost = cost
        
        results = [{
            "market": market,
            "revenue": revenue,
            "cost": cost
        }]
        
        try:
            db.session.commit()
        except Exception as e:
            db.session.rollback()
            print(f"Database error: {e}")  # Debug line
            return jsonify({"error": f"Database error: {str(e)}"}), 500

        response_data = {
            "results": results,
            "total_revenue": total_revenue,
            "total_cost": total_cost
        }
        
        if revenue_message:
            response_data["message"] = revenue_message
        
        return jsonify(response_data)

@experiment_bp.route("/api/experiment/status", methods=["GET"])
@token_required
def experiment_status():
    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found."}), 400

    # Get round from query string
    round_num = request.args.get("round", type=int)
    
    if not round_num:
        # Find latest round with any activity for the user, else default to 1
        last_signal = db.session.query(db.func.max(ExperimentSignal.round)).filter_by(user_id=user_id).scalar()
        last_launch = db.session.query(db.func.max(ExperimentLaunch.round)).filter_by(user_id=user_id).scalar()
        round_num = max(last_signal or 0, last_launch or 0, 1)

    tokens_remaining = calculate_remaining_tokens(user_id)

    subscription = ExperimentSubscriptionTokens.query.filter_by(user_id=user_id).first()
    subscription_tokens = subscription.subscription_tokens if subscription else 0

    # Check if user has submitted an equity plan
    equity_plan = ExperimentEquityPlan.query.filter_by(user_id=user_id).first()
    equity_plan_submitted = equity_plan is not None

    # Get signals bought this round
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
            "profit": 0,  # Not calculated
            "market_share": 0,  # Not calculated
            "timestamp": launch_record.timestamp.isoformat()
        }

    # Get history for all rounds in chronological order
    history = ExperimentHistory.query.filter_by(user_id=user_id).order_by(ExperimentHistory.timestamp.asc()).all()
    history_data = []
    
    for h in history:
        # Update equity plan entries that have round=0 to round=1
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
            "price_a": h.price_a,  # Market A price for dual launches
            "quality_a": h.quality_a,  # Market A quality for dual launches
            "price_b": h.price_b,  # Market B price for dual launches
            "quality_b": h.quality_b,  # Market B quality for dual launches
            "revenue": h.revenue,
            "revenue_a": h.revenue_a,
            "revenue_b": h.revenue_b,
            "cost": h.cost,
            "profit": h.profit,
            "market_share": h.market_share,
            "tokens_spent": h.tokens_spent,
            "timestamp": h.timestamp.isoformat()
        }
        
        # Add equity plan specific data
        if h.action_type == 'equity_plan':
            equity_plan = ExperimentEquityPlan.query.filter_by(user_id=user_id).first()
            if equity_plan:
                history_item["equity_tokens_received"] = equity_plan.tokens
                history_item["equity_tokens_deducted"] = equity_plan.tokens_deducted
        
        history_data.append(history_item)


    plan_type = int(user_id) % 3

    return jsonify({
        "round": round_num,
        "user_id": user_id,
        "tokens_remaining": tokens_remaining,
        "subscription_tokens": subscription_tokens,
        "equity_plan_submitted": equity_plan_submitted,
        "plan_type": plan_type,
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
    total_tokens_spent_launches = total_launches * 4  # Each launch costs 4 tokens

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

    # Calculate final revenue (no equity percentage deduction)
    final_revenue = total_revenue

    # Calculate total tokens spent and remaining (including equity deduction)
    total_tokens_spent = total_tokens_spent_signals + total_tokens_spent_launches + total_tokens_spent_round_advancements
    total_tokens_available = INITIAL_TOKENS + equity_tokens_earned + total_revenue
    remaining_tokens = total_tokens_available - total_tokens_spent - equity_tokens_deducted

    # Calculate final tokens: total_tokens + Revenue - Tokens Spent - Equity Deductions
    final_tokens = total_tokens_available - total_tokens_spent - equity_tokens_deducted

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

    # Get subscription tokens
    subscription = ExperimentSubscriptionTokens.query.filter_by(user_id=user_id).first()
    subscription_tokens = subscription.subscription_tokens if subscription else 0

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
            "subscription_tokens": subscription_tokens,
            "final_tokens": round(final_tokens, 2)
        }
    })



@experiment_bp.route("/api/experiment/buy-subscription", methods=["POST"])
@token_required
def buy_subscription():
    data = request.get_json()
    tokens = data.get("tokens")
    user_id = g.user.get('user', {}).get('id')

    if not tokens or not isinstance(tokens, int):
        return jsonify({"error": "Invalid number of tokens provided."}), 400

    # Check if user has enough tokens
    tokens_remaining = calculate_remaining_tokens(user_id)
    if tokens_remaining < tokens:
        return jsonify({"error": "Insufficient tokens to purchase subscription."}), 400

    # Determine plan name based on tokens
    plan_names = {2: 'Basic', 4: 'Standard', 6: 'Premium'}
    plan_name = plan_names.get(tokens, 'Custom')

    plan_rewards = {'Basic': 2, "Standard": 5, "Premium": 9}
    tokens_granted = plan_rewards.get(plan_name, tokens)

    subscription = ExperimentSubscriptionTokens.query.filter_by(user_id=user_id).first()

    if subscription:
        subscription.subscription_tokens += tokens_granted
    else:
        subscription = ExperimentSubscriptionTokens(
            user_id=user_id,
            subscription_tokens=tokens_granted
        )
        db.session.add(subscription)

    # Get current round
    current_round = 1  # Default to round 1
    last_signal = db.session.query(db.func.max(ExperimentSignal.round)).filter_by(user_id=user_id).scalar()
    last_launch = db.session.query(db.func.max(ExperimentLaunch.round)).filter_by(user_id=user_id).scalar()
    if last_signal or last_launch:
        current_round = max(last_signal or 0, last_launch or 0, 1)

    # Add entry to ExperimentHistory with plan details
    history_entry = ExperimentHistory(
        user_id=user_id,
        round=current_round,
        action_type='sub_purchase',
        tokens_spent=tokens,  # Deduct the actual cost
        timestamp=datetime.utcnow()
    )
    db.session.add(history_entry)
    
    history_entry.signal_type = f"{plan_name}_{tokens_granted}"
    
    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"Database error: {e}")  # Debug line
        return jsonify({"error": f"Database error: {str(e)}"}), 500

    return jsonify({
        "message": f"Successfully purchased {tokens_granted} tokens.",
        "total_subscription_tokens": subscription.subscription_tokens
    }), 200

@experiment_bp.route("/api/experiment/mark-completion", methods=["POST"])
@token_required
def mark_experiment_completion():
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
        print(f"Database error: {e}")  # Debug line
        return jsonify({"error": f"Database error: {str(e)}"}), 500
    
    return jsonify({"message": "Experiment marked as completed"}), 200

@experiment_bp.route("/api/experiment/signal-history", methods=["GET"])
@token_required
def get_signal_history():
    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found in context."}), 400

    # Get all signals for the user
    signals = ExperimentSignal.query.filter_by(user_id=user_id).order_by(
        ExperimentSignal.round, ExperimentSignal.market, ExperimentSignal.signal_type
    ).all()

    signal_history = []
    for signal in signals:
        # Convert signal_type from backend format to display format
        signal_type_display = signal.signal_type.replace('_', ' ').title()
        if signal_type_display.startswith('Price '):
            signal_type_display = 'Price Signal'
        elif signal_type_display.startswith('Quality '):
            signal_type_display = 'Quality Signal'
        elif signal_type_display.startswith('Demand '):
            signal_type_display = 'Demand Signal'

        signal_history.append({
            "round": signal.round,
            "market": signal.market,
            "signal_type": signal_type_display,
            "signal_value": signal.signal_value
        })

    return jsonify({"signal_history": signal_history}), 200

@experiment_bp.route("/api/experiment/check-completion", methods=["GET"])
@token_required
def check_experiment_completion():
    user_id = g.user.get('user', {}).get('id')
    
    completion = QuizCompletion.query.filter_by(
        user_id=user_id, 
        quiz_name='experiment'
    ).first()
    
    return jsonify({"completed": completion is not None}), 200 

@experiment_bp.route("/api/experiment/advance-round", methods=["POST"])
@token_required
def advance_round():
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