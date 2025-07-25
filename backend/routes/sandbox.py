from flask import Blueprint, request, jsonify, g
from models import db, SandboxSignal, SandboxLaunch, SandboxHistory, EquityPlan, ComprehensionReinforcementQuestion, SandBoxSubscriptionTokens, QuizCompletion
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


FIXED_SIGNALS = {
    "price_market_A":    [65.0, 64.5, 66.0, 65.2, 64.8, 66.1],
    "quality_market_A":  [80.0, 79.5, 81.0, 80.2, 79.8, 81.1],
    "demand_market_A":   [70.0, 69.5, 71.0, 70.2, 69.8, 71.1],
    "price_market_B":    [45.0, 44.5, 46.0, 45.2, 44.8, 46.1],
    "quality_market_B":  [60.0, 59.5, 61.0, 60.2, 59.8, 61.1],
    "demand_market_B":   [50.0, 49.5, 51.0, 50.2, 49.8, 51.1],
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
        revenue_a = max(0, (price_a * 0.5 + quality_a * 0.5) * demand_a / 100)
        cost_a = 4.0 + price_a * 0.1 + quality_a * 0.05  # 4 tokens per market
        profit_a = revenue_a - cost_a
        market_share_a = revenue_a / (demand_a * 1.5)
        
        launch_a = SandboxLaunch(
            user_id=user_id,
            round=round_num,
            market="Market A",
            price=price_a,
            quality=quality_a,
            revenue=revenue_a,
            cost=cost_a,
            profit=profit_a,
            market_share=market_share_a,
            timestamp=datetime.utcnow()
        )
        db.session.add(launch_a)
        
        # Launch in Market B
        true_vals_b = TRUE_MARKET_VALUES.get("Market B")
        if not true_vals_b:
            return jsonify({"error": "Invalid market configuration."}), 400
            
        demand_b = true_vals_b["demand"]
        revenue_b = max(0, (price_b * 0.5 + quality_b * 0.5) * demand_b / 100)
        cost_b = 4.0 + price_b * 0.1 + quality_b * 0.05  
        profit_b = revenue_b - cost_b
        market_share_b = revenue_b / (demand_b * 1.5)
        
        launch_b = SandboxLaunch(
            user_id=user_id,
            round=round_num,
            market="Market B",
            price=price_b,
            quality=quality_b,
            revenue=revenue_b,
            cost=cost_b,
            profit=profit_b,
            market_share=market_share_b,
            timestamp=datetime.utcnow()
        )
        db.session.add(launch_b)
        
        # Calculate totals
        total_revenue = revenue_a + revenue_b
        total_cost = cost_a + cost_b
        total_profit = profit_a + profit_b
        total_market_share = market_share_a + market_share_b
        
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
            profit=total_profit,
            market_share=total_market_share,
            tokens_spent=launch_cost,
            timestamp=datetime.utcnow()
        )
        db.session.add(history_entry)
        
        results = [
            {
                "market": "Market A",
                "revenue": revenue_a,
                "cost": cost_a,
                "profit": profit_a,
                "market_share": market_share_a
            },
            {
                "market": "Market B", 
                "revenue": revenue_b,
                "cost": cost_b,
                "profit": profit_b,
                "market_share": market_share_b
            }
        ]
        
    else:
        # Handle single market launch (existing logic)
        true_vals = TRUE_MARKET_VALUES.get(market)
        if not true_vals:
            return jsonify({"error": "Invalid market."}), 400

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
        
        total_revenue = revenue
        total_cost = cost
        total_profit = profit
        total_market_share = market_share
        
        results = [{
            "market": market,
            "revenue": revenue,
            "cost": cost,
            "profit": profit,
            "market_share": market_share
        }]
    
    db.session.commit()

    return jsonify({
        "results": results,
        "total_revenue": total_revenue,
        "total_cost": total_cost,
        "total_profit": total_profit,
        "tokens_remaining": tokens_remaining - launch_cost,
        "total_market_share": total_market_share
    })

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
            total_profit = sum(l.profit for l in launch_records)
            total_market_share = sum(l.market_share for l in launch_records)
            
            launch_data = {
                "market": "Market A and B",
                "price": launch_records[0].price,  
                "quality": launch_records[0].quality,
                "revenue": total_revenue,
                "cost": total_cost,
                "profit": total_profit,
                "market_share": total_market_share,
                "timestamp": launch_records[0].timestamp.isoformat()
            }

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
                history_item["equity_percentage"] = equity_plan.percentage
                history_item["equity_tokens_earned"] = equity_plan.tokens
        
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

    history_entry = SandboxHistory(
        user_id=user_id,
        round=current_round,
        action_type='sub_purchase',
        tokens_spent=0,  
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