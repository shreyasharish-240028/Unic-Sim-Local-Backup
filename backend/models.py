from extensions import db
from datetime import datetime

class Survey(db.Model):
    __tablename__ = 'surveys'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)

    age = db.Column(db.String, nullable=False)
    gender = db.Column(db.String, nullable=False)
    country = db.Column(db.String, nullable=False)
    education_level = db.Column(db.String, nullable=False)
    experience_field = db.Column(db.String, nullable=False)
    STEM = db.Column(db.String, nullable=False)
    taken_ENTP_course = db.Column(db.String, nullable=False)
    participated_competition = db.Column(db.String, nullable=False)
    started_managed_business = db.Column(db.String, nullable=False)
    decision_comfort_under_uncertainty = db.Column(db.String, nullable=False)
    sought_expert_business_advice = db.Column(db.String, nullable=False)
    
    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)


class RiskAversion(db.Model):
    __tablename__ = 'risk_aversion'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)

    selection_1 = db.Column(db.String, nullable=False)
    selection_2 = db.Column(db.String, nullable=False)
    selection_3 = db.Column(db.String, nullable=False)
    selection_4 = db.Column(db.String, nullable=False)
    selection_5 = db.Column(db.String, nullable=False)
    selection_6 = db.Column(db.String, nullable=False)
    selection_7 = db.Column(db.String, nullable=False)
    selection_8 = db.Column(db.String, nullable=False)
    selection_9 = db.Column(db.String, nullable=False)
    selection_10 = db.Column(db.String, nullable=False)
    switching_point = db.Column(db.Integer, nullable=True)
    selected_row = db.Column(db.Integer, nullable=False) 
    selected_row_choice = db.Column(db.String(1), nullable=False)  
    simulated_payment = db.Column(db.Float, nullable=False)
    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)

class CognitiveReflection(db.Model):
    __tablename__ = 'cognitive_reflection'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)

    question_1 = db.Column(db.String, nullable=False)
    question_2 = db.Column(db.String, nullable=False)
    question_3 = db.Column(db.String, nullable=False)
    total_correct = db.Column(db.String, nullable=False)

    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)

class QuizCompletion(db.Model):
    __tablename__ = 'quiz_completion'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)
    quiz_name = db.Column(db.String, nullable=False)
    completed_at = db.Column(db.DateTime, default=datetime.utcnow)


class OCTQuestion(db.Model):
    __tablename__ = 'oct_questions'
    id = db.Column(db.Integer, primary_key=True)
    question = db.Column(db.Text, nullable=False)
    answer = db.Column(db.Numeric, nullable=False)

class OverConfidenceCT(db.Model):
    __tablename__ = 'overconfidence_ct'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)

    question_id = db.Column(db.Integer, db.ForeignKey('oct_questions.id'),nullable=False)
    lower_bound = db.Column(db.Numeric, nullable=False)
    upper_bound = db.Column(db.Numeric, nullable=False)
    contains_answer = db.Column(db.Boolean, nullable=False)
    attempt = db.Column(db.Integer, nullable=False, default=1)

    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)
    question = db.relationship("OCTQuestion", backref="responses")

class EquityPlan(db.Model):
    __tablename__ = 'equity_plan'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)
    percentage = db.Column(db.Integer, nullable=False)
    tokens = db.Column(db.Float, nullable=False)
    tokens_deducted = db.Column(db.Float, nullable=False, default=0.0)
    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)

class SandboxSignal(db.Model):
    __tablename__ = 'sandbox_signals'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)
    round = db.Column(db.Integer, nullable=False)
    market = db.Column(db.String(50), nullable=False)
    signal_type = db.Column(db.String(20), nullable=False)  # 'price', 'quality', 'demand'
    signal_value = db.Column(db.Float, nullable=True)  
    cost = db.Column(db.Float, nullable=False, default=1.0)
    timestamp = db.Column(db.DateTime, nullable=False)


class SandboxLaunch(db.Model):
    __tablename__ = 'sandbox_launch'
    __table_args__ = (
        db.UniqueConstraint('user_id', 'round', 'market', name='unique_user_round_market_launch'),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)  
    round = db.Column(db.Integer, nullable=False)
    market = db.Column(db.String(50), nullable=False)
    price = db.Column(db.Float, nullable=False)
    quality = db.Column(db.Float, nullable=False)
    revenue = db.Column(db.Float, nullable=False)
    cost = db.Column(db.Float, nullable=False)
    profit = db.Column(db.Float, nullable=False)
    market_share = db.Column(db.Float, nullable=False)
    timestamp = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)


class SandboxHistory(db.Model):
    __tablename__ = 'sandbox_history'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)
    round = db.Column(db.Integer, nullable=False)
    action_type = db.Column(db.String(20), nullable=False)  # 'signal_purchase', 'product_launch'
    market = db.Column(db.String(50), nullable=True)  # nullable for some actions
    signal_type = db.Column(db.String(20), nullable=True)  # nullable for launch actions

    signal_value = db.Column(db.Float, nullable=True) 
    price = db.Column(db.Float, nullable=True)  # nullable for signal actions
    quality = db.Column(db.Float, nullable=True)  # nullable for signal actions
    # Dual market launch fields
    price_a = db.Column(db.Float, nullable=True)  # Market A price for dual launches
    quality_a = db.Column(db.Float, nullable=True)  # Market A quality for dual launches
    price_b = db.Column(db.Float, nullable=True)  # Market B price for dual launches
    quality_b = db.Column(db.Float, nullable=True)  # Market B quality for dual launches
    revenue = db.Column(db.Float, nullable=True)
    cost = db.Column(db.Float, nullable=True, default=0.0)
    profit = db.Column(db.Float, nullable=True)
    market_share = db.Column(db.Float, nullable=True)
    tokens_spent = db.Column(db.Float, nullable=False, default=0.0)
    timestamp = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

class ComprehensionReinforcementQuestion(db.Model):
    __tablename__ = 'comprehension_reinforcement_question'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)
    answer = db.Column(db.String(100), nullable=False)
    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)

class SandBoxSubscriptionTokens(db.Model):
    __tablename__ = 'sandbox_subscription_tokens'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)
    subscription_tokens = db.Column(db.Float, nullable=False)
    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)

class SandboxSummary(db.Model):
    __tablename__ = 'sandbox_summary'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)
    total_revenue = db.Column(db.Float, nullable=False)
    final_tokens = db.Column(db.Float, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

# Experiment-specific tables
class ExperimentSignal(db.Model):
    __tablename__ = 'experiment_signals'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)
    round = db.Column(db.Integer, nullable=False)
    market = db.Column(db.String(50), nullable=False)
    signal_type = db.Column(db.String(20), nullable=False)  # 'price', 'quality', 'demand'
    signal_value = db.Column(db.Float, nullable=True)  
    cost = db.Column(db.Float, nullable=False, default=1.0)
    timestamp = db.Column(db.DateTime, nullable=False)


class ExperimentLaunch(db.Model):
    __tablename__ = 'experiment_launch'
    __table_args__ = (
        db.UniqueConstraint('user_id', 'round', 'market', name='unique_experiment_user_round_market_launch'),
    )

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)  
    round = db.Column(db.Integer, nullable=False)
    market = db.Column(db.String(50), nullable=False)
    price = db.Column(db.Float, nullable=False)
    quality = db.Column(db.Float, nullable=False)
    revenue = db.Column(db.Float, nullable=False)
    cost = db.Column(db.Float, nullable=False)
    profit = db.Column(db.Float, nullable=False)
    market_share = db.Column(db.Float, nullable=False)
    timestamp = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)


class ExperimentHistory(db.Model):
    __tablename__ = 'experiment_history'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)
    round = db.Column(db.Integer, nullable=False)
    action_type = db.Column(db.String(20), nullable=False)  # 'signal_purchase', 'product_launch'
    market = db.Column(db.String(50), nullable=True)  
    signal_type = db.Column(db.String(20), nullable=True)  
    signal_value = db.Column(db.Float, nullable=True)  
    price = db.Column(db.Float, nullable=True) 
    quality = db.Column(db.Float, nullable=True)  
    # Dual market launch fields
    price_a = db.Column(db.Float, nullable=True)  # Market A price for dual launches
    quality_a = db.Column(db.Float, nullable=True)  # Market A quality for dual launches
    price_b = db.Column(db.Float, nullable=True)  # Market B price for dual launches
    quality_b = db.Column(db.Float, nullable=True)  # Market B quality for dual launches
    revenue = db.Column(db.Float, nullable=True)
    revenue_a = db.Column(db.Float, nullable = True) # Revenue earned from Market A
    revenue_b = db.Column(db.Float, nullable = True) # Revenue earned from Market B
    cost = db.Column(db.Float, nullable=True, default=0.0)
    profit = db.Column(db.Float, nullable=True)
    market_share = db.Column(db.Float, nullable=True)
    tokens_spent = db.Column(db.Float, nullable=False, default=0.0)
    timestamp = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

class ExperimentSubscriptionTokens(db.Model):
    __tablename__ = 'experiment_subscription_tokens'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)
    subscription_tokens = db.Column(db.Float, nullable=False)
    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)


class ExperimentActiveSubscription(db.Model):
    __tablename__ = 'experiment_active_subscription'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)
    start_round = db.Column(db.Integer, nullable=False)
    duration_rounds = db.Column(db.Integer, nullable=False)
    signals_per_round = db.Column(db.Integer, nullable=False)
    tokens_paid = db.Column(db.Float, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class ExperimentEquityPlan(db.Model):
    __tablename__ = 'experiment_equity_plan'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)
    percentage = db.Column(db.Integer, nullable=False)
    tokens = db.Column(db.Float, nullable=False)
    tokens_deducted = db.Column(db.Float, nullable=False, default=0.0)
    submitted_at = db.Column(db.DateTime, default=datetime.utcnow)

class ExperimentSummary(db.Model):
    __tablename__ = 'experiment_summary'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, nullable=False)
    total_revenue = db.Column(db.Float, nullable=False)
    final_tokens = db.Column(db.Float, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    


   
