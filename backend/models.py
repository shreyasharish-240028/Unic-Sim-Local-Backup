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

   
