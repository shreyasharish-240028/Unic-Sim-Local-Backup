from flask import Blueprint, request, jsonify, g
from models import db, SandboxSignal, SandboxLaunch, SandboxHistory, EquityPlan, ComprehensionReinforcementQuestion, SandBoxSubscriptionTokens, QuizCompletion, SandboxSummary
import numpy as np
from datetime import datetime
from auth_utils import token_required

sandbox_bp = Blueprint('sandbox', __name__)


def calculate_remaining_tokens(user_id: int) -> int:

    total_tokens_used_signals = db.session.query(db.func.sum(SandboxSignal.cost)).filter_by(
        user_id=user_id
    ).scalar() or 0
    
    total_tokens_used_launches = db.session.query(db.func.sum(SandboxHistory.tokens_spent)).filter_by(
        user_id=user_id,
        action_type='product_launch'
    ).scalar() or 0
    
    # Get tokens spent on subscription purchases
    total_tokens_used_subscriptions = db.session.query(db.func.sum(SandboxHistory.tokens_spent)).filter_by(
        user_id=user_id,
        action_type='sub_purchase'
    ).scalar() or 0
    
    # Get tokens spent on round advancement
    total_tokens_used_round_advancement = db.session.query(db.func.sum(SandboxHistory.tokens_spent)).filter_by(
        user_id=user_id,
        action_type='round_advancement'
    ).scalar() or 0
    
    # Get tokens from equity plan
    equity_tokens = db.session.query(db.func.sum(EquityPlan.tokens)).filter_by(
        user_id=user_id
    ).scalar() or 0

    total_revenue_earned = db.session.query(db.func.sum(SandboxHistory.revenue)).filter_by(
        user_id=user_id,
        action_type='product_launch'
    ).scalar() or 0
    
    total_tokens_used = total_tokens_used_signals + total_tokens_used_launches + total_tokens_used_subscriptions + total_tokens_used_round_advancement
    total_tokens_available = INITIAL_TOKENS + equity_tokens + total_revenue_earned
    return max(total_tokens_available - total_tokens_used, 0)


TRUE_MARKET_VALUES = {
    "Market A": {"price": 65, "quality": 80, "demand": 7},
    "Market B": {"price": 45, "quality": 60, "demand": 5},
}


FIXED_SIGNALS = {
    "price_market_A":    [65.3, 64.5, 66.0, 65.2],
    "quality_market_A":  [80.5, 79.5, 81.0, 80.2],
    "demand_market_A":   [7.3, 6.5, 7.2, 7.1],
    "price_market_B":    [45.8, 44.5, 46.0, 45.2],
    "quality_market_B":  [60.9, 59.5, 61.0, 60.2],
    "demand_market_B":   [5.2, 4.5, 5.1, 5.2],
}


INITIAL_TOKENS = 10
TOTAL_ROUNDS = 4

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

    
    # Count signals paid with regular tokens in this round 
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

    # Count how many signals have already been purchased this round (including this one)
    signals_this_round = SandboxSignal.query.filter_by(
        user_id=user_id,
        round=round_num
    ).count()
    idx = signals_this_round  # 0-based index for the signal being purchased now

    subscription = SandBoxSubscriptionTokens.query.filter_by(user_id=user_id).first()
    subscription_tokens = subscription.subscription_tokens if subscription else 0

    tokens_remaining = calculate_remaining_tokens(user_id)
    
    # Calculate cost using the frontend formula
    if idx < subscription_tokens:
        cost = 1.0
        cost_from_subscription = 1.0
        cost_from_regular = 0.0
    else:
        n = idx - subscription_tokens + 1
        cost = 0.1 * n * n + 0.9 * n
        cost_from_subscription = 0.0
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

    # Get the fixed value for this signal type and round
    # round_num is 1-indexed, so subtract 1 for list index
    fixed_values = FIXED_SIGNALS.get(signal_type)
    if not fixed_values or round_num < 1 or round_num > 6:
        return jsonify({"error": "Invalid signal type or round."}), 400
    signal_value = fixed_values[round_num - 1]

    new_signal = SandboxSignal(
        user_id=user_id,
        round=round_num,
        market=market,
        signal_type=signal_type,
        signal_value=signal_value,  # Store the signal value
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
        signal_value=signal_value,  # Store the signal value in history
        tokens_spent=cost, 
        timestamp=datetime.utcnow()
    )
    db.session.add(history_entry)
    
    db.session.commit()

    return jsonify({
        "signal_value": signal_value,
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

    price_a = data.get("price_a")
    quality_a = data.get("quality_a")
    price_b = data.get("price_b")
    quality_b = data.get("quality_b")

    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found."}), 400

    # Check if already launched this round
    existing_launches = SandboxLaunch.query.filter_by(
        user_id=user_id, round=round_num
    ).count()
    
    if market == "Market A and B":
        # For dual market, check if there are already 2 launches
        if existing_launches >= 2:
            return jsonify({"error": "You have already launched products in both markets this round."}), 400
    else:
        # For single market, check if there are any existing launches
        if existing_launches > 0:
            return jsonify({"error": "You have already launched a product in this round."}), 400


    tokens_remaining = calculate_remaining_tokens(user_id)
    

    if market == "Market A and B":
        launch_cost = 8.0
        
        # Validate dual market data
        if not all([round_num, price_a is not None, quality_a is not None, price_b is not None, quality_b is not None]):
            return jsonify({"error": "Please fill in all required fields for both Market A and Market B."}), 400
    else:
        launch_cost = 4.0
        
        # Validate single market data
        if not all([round_num, market, price is not None, quality is not None]):
            return jsonify({"error": "Please fill in all required fields for the launch."}), 400

    if tokens_remaining < launch_cost:
        return jsonify({
            "error": f"Insufficient tokens to launch. You need {launch_cost} tokens but only have {tokens_remaining} tokens remaining.",
            "required": launch_cost,
            "available": tokens_remaining
        }), 400

    if market == "Market A and B":
        # Handle dual market launch
        results = []
        total_revenue = 0
        total_cost = 0
        total_profit = 0
        total_market_share = 0
        
        # Launch in Market A
        true_vals_a = TRUE_MARKET_VALUES.get("Market A")
        if not true_vals_a:
            return jsonify({"error": "Invalid market configuration."}), 400
            
        demand_a = true_vals_a["demand"]
        idealprice_a = true_vals_a["price"]
        idealquality_a = true_vals_a["quality"]
        revenue_a = float(demand_a * np.exp(-0.05 * (price_a - idealprice_a) ** 2) * np.exp(-0.05 * (quality_a - idealquality_a) ** 2))
        cost_a = 4.0  # 4 tokens per market
        
        # Check if revenue is too small
        if revenue_a < 0.01:
            revenue_a = 0.0
        
        launch_a = SandboxLaunch(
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
        
        launch_b = SandboxLaunch(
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
        history_entry = SandboxHistory(
            user_id=user_id,
            round=round_num,
            action_type='product_launch',
            market="Market A and B",
            price_a=price_a,  # Market A price
            quality_a=quality_a,  # Market A quality
            price_b=price_b,  # Market B price
            quality_b=quality_b,  # Market B quality
            revenue=total_revenue,
            cost=total_cost,
            profit=0,  # Not calculated
            market_share=0,  # Not calculated
            tokens_spent=launch_cost,
            timestamp=datetime.utcnow()
        )
        db.session.add(history_entry)
        
        results = [
            {
                "market": "Market A",
                "revenue": revenue_a,
                "cost": cost_a
            },
            {
                "market": "Market B", 
                "revenue": revenue_b,
                "cost": cost_b
            }
        ]
        
        response_data = {
            "results": results,
            "total_revenue": total_revenue,
            "total_cost": total_cost
        }
        
        if revenue_message:
            response_data["message"] = revenue_message
        
        db.session.commit()
        
        return jsonify(response_data)
        
    else:
        # Handle single market launch (existing logic)
        true_vals = TRUE_MARKET_VALUES.get(market)
        if not true_vals:
            return jsonify({"error": "Invalid market."}), 400

        demand = true_vals["demand"]
        idealprice = true_vals["price"]
        idealquality = true_vals["quality"]
        revenue = float(demand * np.exp(-0.05 * (price - idealprice) ** 2) * np.exp(-0.05 * (quality - idealquality) ** 2))
        cost = launch_cost  # Just the launch cost, no additional production costs

        # Check if revenue is too small
        revenue_message = None
        if revenue < 0.01:
            revenue_message = "Product configuration too far from ideal. Revenue too small."
            revenue = 0.0

        launch = SandboxLaunch(
            user_id=user_id,
            round=round_num,
            market=market,
            price=price,
            quality=quality,
            revenue=revenue,
            cost=cost,
            profit=0,  # Not calculated
            market_share=0,  # Not calculated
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
            profit=0,  # Not calculated
            market_share=0,  # Not calculated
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
        
        response_data = {
            "results": results,
            "total_revenue": total_revenue,
            "total_cost": total_cost
        }
        
        if revenue_message:
            response_data["message"] = revenue_message
        
        db.session.commit()
        
        return jsonify(response_data)

@sandbox_bp.route("/api/sandbox/status", methods=["GET"])
@token_required
def sandbox_status():
    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found."}), 400

    round_num = request.args.get("round", type=int)
    
    if not round_num:
        # Find latest round with any activity for the user, else default to 1
        last_signal = db.session.query(db.func.max(SandboxSignal.round)).filter_by(user_id=user_id).scalar()
        last_launch = db.session.query(db.func.max(SandboxLaunch.round)).filter_by(user_id=user_id).scalar()
        round_num = max(last_signal or 0, last_launch or 0, 1)
    
    tokens_remaining = calculate_remaining_tokens(user_id)

    subscription = SandBoxSubscriptionTokens.query.filter_by(user_id=user_id).first()
    subscription_tokens = subscription.subscription_tokens if subscription else 0

    # Check if user has submitted an equity plan
    equity_plan = EquityPlan.query.filter_by(user_id=user_id).first()
    equity_plan_submitted = equity_plan is not None

    # Get signals bought this round
    signals = SandboxSignal.query.filter_by(user_id=user_id, round=round_num).all()
    signals_data = [{
        "signal_type": s.signal_type,
        "market": s.market,
        "signal_value": s.signal_value,
        "cost": s.cost
    } for s in signals]

    launch_data = None
    launch_records = SandboxLaunch.query.filter_by(user_id=user_id, round=round_num).all()
    if launch_records:
        if len(launch_records) == 1:
            # Single market launch
            launch_record = launch_records[0]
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
        else:
            # Dual market launch - aggregate the data
            total_revenue = sum(l.revenue for l in launch_records)
            total_cost = sum(l.cost for l in launch_records)
            
            launch_data = {
                "market": "Market A and B",
                "price": launch_records[0].price,  
                "quality": launch_records[0].quality,
                "revenue": total_revenue,
                "cost": total_cost,
                "profit": 0,  # Not calculated
                "market_share": 0,  # Not calculated
                "timestamp": launch_records[0].timestamp.isoformat()
            }

    history = SandboxHistory.query.filter_by(user_id=user_id).order_by(SandboxHistory.timestamp.asc()).all()
    history_data = []
    
    for h in history:
        
        if h.action_type == 'equity_plan' and h.round == 0:
            h.round = 1
            db.session.commit()
        
        if h.action_type == 'product_launch':
            pass
        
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
                history_item["equity_tokens_received"] = equity_plan.tokens
                history_item["equity_tokens_deducted"] = equity_plan.tokens_deducted
        
        history_data.append(history_item)

    return jsonify({
        "round": round_num,
        "user_id": user_id,
        "tokens_remaining": tokens_remaining,
        "subscription_tokens": subscription_tokens,
        "equity_plan_submitted": equity_plan_submitted,
        "signals": signals_data,
        "launch": launch_data,
        "history": history_data,
        "total_rounds": TOTAL_ROUNDS
    })

@sandbox_bp.route("/api/sandbox/equity-plan", methods=["POST"])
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

    # Check if user already has an equity plan
    existing_plan = EquityPlan.query.filter_by(user_id=user_id).first()
    if existing_plan:
        return jsonify({"error": "Equity plan already submitted."}), 400

    # Get current round
    current_round = 1  # Default to round 1
    last_signal = db.session.query(db.func.max(SandboxSignal.round)).filter_by(user_id=user_id).scalar()
    last_launch = db.session.query(db.func.max(SandboxLaunch.round)).filter_by(user_id=user_id).scalar()
    if last_signal or last_launch:
        current_round = max(last_signal or 0, last_launch or 0, 1)

    equity_plan = EquityPlan(
        user_id=user_id,
        percentage=tokens_received,  # Store tokens_received in percentage field for backward compatibility
        tokens=tokens_received,
        tokens_deducted=tokens_deducted,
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
    
    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"Database error: {e}")  # Debug line
        return jsonify({"error": f"Database error: {str(e)}"}), 500

    # Calculate new total tokens available
    total_tokens_available = calculate_remaining_tokens(user_id)

    return jsonify({
        "tokens_received": tokens_received,
        "tokens_deducted": tokens_deducted,
        "total_tokens_available": total_tokens_available,
        "message": f"Successfully submitted equity plan. You received {tokens_received} tokens."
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
    

    launches_by_round = {}
    for launch in launches:
        if launch.round not in launches_by_round:
            launches_by_round[launch.round] = []
        launches_by_round[launch.round].append(launch)
    
    total_tokens_spent_launches = 0
    for round_launches in launches_by_round.values():
        if len(round_launches) == 2:
            # Dual market launch - cost 4 tokens
            total_tokens_spent_launches += 4
        else:
            # Single market launch - cost 2 tokens
            total_tokens_spent_launches += 2

    # Get tokens spent on round advancements
    round_advancements = SandboxHistory.query.filter_by(
        user_id=user_id, 
        action_type='round_advancement'
    ).all()
    total_tokens_spent_round_advancements = sum(advancement.tokens_spent for advancement in round_advancements)

    # Get equity plan if exists
    equity_plan = EquityPlan.query.filter_by(user_id=user_id).first()
    equity_tokens_earned = 0
    equity_tokens_deducted = 0
    if equity_plan:
        equity_tokens_earned = equity_plan.tokens
        equity_tokens_deducted = equity_plan.tokens_deducted

    # Calculate final revenue (no equity percentage deduction)
    final_revenue = total_revenue

    # Calculate total tokens spent and remaining (including equity deduction)
    total_tokens_spent = total_tokens_spent_signals + total_tokens_spent_launches + total_tokens_spent_round_advancements
    total_tokens_available = INITIAL_TOKENS + equity_tokens_earned +total_revenue
    remaining_tokens = total_tokens_available - total_tokens_spent - equity_tokens_deducted

    # Calculate final tokens: Total tokens - Tokens Spent - Equity Deductions
    final_tokens = total_tokens_available - total_tokens_spent - equity_tokens_deducted

    # Store summary data in database
    existing_summary = SandboxSummary.query.filter_by(user_id=user_id).first()
    if existing_summary:
        # Update existing summary
        existing_summary.total_revenue = total_revenue
        existing_summary.final_tokens = final_tokens
    else:
        # Create new summary
        new_summary = SandboxSummary(
            user_id=user_id,
            total_revenue=total_revenue,
            final_tokens=final_tokens
        )
        db.session.add(new_summary)
    
    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"Error saving sandbox summary: {e}")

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
    subscription = SandBoxSubscriptionTokens.query.filter_by(user_id=user_id).first()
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

    # Check if user has enough tokens
    tokens_remaining = calculate_remaining_tokens(user_id)
    if tokens_remaining < tokens:
        return jsonify({"error": "Insufficient tokens to purchase subscription."}), 400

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

    history_entry = SandboxHistory(
        user_id=user_id,
        round=current_round,
        action_type='sub_purchase',
        tokens_spent=tokens,  # Deduct the actual cost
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

@sandbox_bp.route("/api/sandbox/signal-history", methods=["GET"])
@token_required
def get_signal_history():
    user_id = g.user.get('user', {}).get('id')
    if not user_id:
        return jsonify({"error": "User ID not found in context."}), 400

    # Get all signals for the user
    signals = SandboxSignal.query.filter_by(user_id=user_id).order_by(
        SandboxSignal.round, SandboxSignal.market, SandboxSignal.signal_type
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

@sandbox_bp.route("/api/sandbox/check-completion", methods=["GET"])
@token_required
def check_sandbox_completion():
    user_id = g.user.get('user', {}).get('id')
    
    completion = QuizCompletion.query.filter_by(
        user_id=user_id, 
        quiz_name='sandbox'
    ).first()
    
    return jsonify({"completed": completion is not None}), 200

@sandbox_bp.route("/api/sandbox/advance-round", methods=["POST"])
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
    if tokens_remaining < 1:
        return jsonify({"error": "Insufficient tokens to advance to next round."}), 400

    # Get current round
    new_round = current_round + 1
    
    # Add history entry for round advancement
    history_entry = SandboxHistory(
        user_id=user_id,
        round=new_round,
        action_type='round_advancement',
        tokens_spent=1,  # Deduct 1 token for round advancement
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