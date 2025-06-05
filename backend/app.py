from flask import Flask, request, jsonify, make_response
from flask_cors import CORS
from auth_utils import token_required
from dotenv import load_dotenv
from config import Config
from flask_sqlalchemy import SQLAlchemy
from extensions import db
from models import Survey, RiskAversion
from flask import g
import random
from constants.lottery_table import lottery_table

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
    #print("Survey received:", data) 
    user_id = g.user.get('user', {}).get('id') 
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

@app.route('/api/risk-aversion', methods=['POST'])
@token_required
def submit_selections():
    data = request.get_json()
    selections = data.get('selections')
    user_id = g.user.get('user', {}).get('id') 

    if not selections or len(selections) != 10:
        return jsonify({"error": "Exactly 10 selections are required"}), 400
    
    print("Selections received:", selections) 

    # Get switching point (first "B" or None)
    try:
        switching_point = selections.index("B") + 1  # +1 for 1-based index
    except ValueError:
        switching_point = None  

    # Randomly select a row (1-10)
    selected_row = random.randint(1, 10)
    selected_choice = selections[selected_row - 1]  # A or B

    # Get lottery settings
    selected_lottery = lottery_table[selected_row - 1][selected_choice]
    prob_high = selected_lottery["prob_high"]
    high_payoff = selected_lottery["high"]
    low_payoff = selected_lottery["low"]

    # Simulate lottery draw
    draw = random.random()  # 0.0 to 1.0
    simulated_payment = high_payoff if draw <= prob_high else low_payoff

    risk_entry = RiskAversion(
        user_id=user_id,
        selection_1=selections[0],
        selection_2=selections[1],
        selection_3=selections[2],
        selection_4=selections[3],
        selection_5=selections[4],
        selection_6=selections[5],
        selection_7=selections[6],
        selection_8=selections[7],
        selection_9=selections[8],
        selection_10=selections[9],
        switching_point=switching_point,
        selected_row=selected_row,
        selected_row_choice=selected_choice,
        simulated_payment=simulated_payment 
    )

    db.session.add(risk_entry)
    db.session.commit()

    return jsonify({
        "status": "success",
        "received": selections,
        "switching_point": switching_point,
        "selected_row_for_payment": selected_row,
        "selected_choice": selected_choice,
        "simulated_payment": simulated_payment  
    }), 200

@app.route('/api/crt-quiz-status', methods=['GET'])
def quiz_status():
    completed = request.cookies.get('quiz_completed')
    return jsonify({'completed': completed == 'true'})

@app.route('/api/crt', methods=['POST'])
@token_required
def submit_crt():
    data = request.get_json()


    user_id = g.user.get('user', {}).get('id')  

    if not data or 'crt_answers' not in data:
        return jsonify({"error": "No CRT answers provided"}), 400

    crt_answers = data['crt_answers']

    # TODO: Save crt_answers and user_id to database
    

    response = jsonify({
        "status": "success",
        "user_id": user_id,
        "crt_answers": crt_answers
    })
    response.set_cookie('quiz_completed', 'true', httponly=True, max_age=60 * 60 * 24 * 365)
    
    return response, 200

if __name__ == '__main__':
    app.run(host='localhost',port=5001, debug=True)  