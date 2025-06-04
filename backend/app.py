from flask import Flask, request, jsonify, make_response
from flask_cors import CORS
from auth_utils import token_required
from dotenv import load_dotenv
from config import Config
from flask_sqlalchemy import SQLAlchemy
from extensions import db
from models import Survey

load_dotenv()

app = Flask(__name__)
app.config.from_object(Config)
db.init_app(app)

CORS(app, 
     resources={r"/*": {
         "origins": "*",
         "methods": ["GET", "POST", "OPTIONS"],
         "allow_headers": ["Content-Type", "Authorization", "Accept"],
         "expose_headers": ["Content-Type", "Authorization"],
         "supports_credentials": True,
         "max_age": 3600
     }})

@app.route('/')
def index():
    return "Flask Auth API Connected"

@app.route('/api/check-session', methods=['GET', 'OPTIONS'])
@token_required
def check_session():
    return jsonify(message="Session valid"), 200

@app.route('/api/signup', methods=['POST', 'OPTIONS'])
def signup():
    if request.method == 'OPTIONS':
        return '', 200  
    data = request.json
    from wordpress_api import wp_signup
    response, status = wp_signup(data.get('username'), data.get('email'), data.get('password'))
    return jsonify(response), status

@app.route('/api/login', methods=['POST', 'OPTIONS'])
def login():
    if request.method == 'OPTIONS':
        return '', 200  
    data = request.json
    from wordpress_api import wp_login
    response, status = wp_login(data.get('username'), data.get('password'))

    token = response.get('token')
    if not token:
        return jsonify({"error": "Login failed"}), status
    
    user_id = response.get('data',{}).get('user',{}).get('id')

    resp = make_response(jsonify({'message': 'Login successful', 'user_id': user_id}))
    resp.set_cookie(
        'access_token',
        value=token,
        httponly=True,
        secure=False,  # Set to True after switching to  HTTPS
        samesite='Lax',  # Adjust as needed
        max_age=3600  # 1 hour
    )
    return resp, status

@app.route('/api/forgot-password', methods=['POST', 'OPTIONS'])
def reset_password():
    if request.method == 'OPTIONS':
        return '', 200
    data = request.json
    from wordpress_api import wp_forgot_password
    response, status = wp_forgot_password(data.get('email'))
    return jsonify(response), status

@app.route('/api/survey', methods=['POST'])
@token_required
def submit_survey():
    data = request.json
    print("Survey received:", data) 
    print("Survey from user ID:", request.user['data']['user']['id'])
    user_id = request.user.get('user', {}).get('id') 
    survey = Survey(
        user_id=user_id,
        age=data.get('age'),
        gender=data.get('gender'),
        country=data.get('country'),
        education_level=data.get('education_level'),
        experience_field=data.get('experience_field'),
        STEM=data.get('STEM'),
        taken_ENTP_course=data.get('taken_ENTP_course'),
        participated_competition=data.get('participated_competition'),
        started_managed_business=data.get('started_managed_business'),
        decision_comfort_under_uncertainty=data.get('decision_comfort_under_uncertainty'),
        sought_expert_business_advice=data.get('sought_expert_business_advice')
    )
    db.session.add(survey)
    db.session.commit()
    return jsonify({"message": "Survey submitted"}), 200

@app.route('/api/submit-selections', methods=['POST'])
def submit_selections():
    data = request.get_json()
    selections = data.get('selections')
    print("Received selections:", selections)
    
    
    return jsonify({"status": "success", "received": selections})

if __name__ == '__main__':
    app.run(host='localhost',port=5001)
