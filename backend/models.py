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
