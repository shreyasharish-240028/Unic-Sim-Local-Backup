from flask import Flask, request, jsonify, make_response
from flask_cors import CORS
from auth_utils import token_required
from dotenv import load_dotenv
from config import Config
from extensions import db
from models import Survey, RiskAversion, CognitiveReflection, OCTQuestion, OverConfidenceCT, QuizCompletion
from flask import g
import random
from constants.lottery_table import lottery_table
from routes.sandbox import sandbox_bp
from routes.experiment import experiment_bp

load_dotenv()

app = Flask(__name__)
app.config.from_object(Config)

app.register_blueprint(sandbox_bp)
app.register_blueprint(experiment_bp)

db.init_app(app)

CORS(app, resources={
    r"/*": {
        "origins": [
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "https://unicsim.unicgate.org",
        ],
        "methods": ["GET", "POST", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization", "Accept"],
        "expose_headers": ["Content-Type", "Authorization"],
        "supports_credentials": True,
        "max_age": 3600
    }
})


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

    try:
        data = request.get_json(silent=True) or {}

        username = data.get('username')
        email = data.get('email')
        password = data.get('password')

        if not username or not email or not password:
            return jsonify({"error": "Username, email, and password are required"}), 400

        from wordpress_api import wp_signup
        response, status = wp_signup(username, email, password)

        return jsonify(response), status

    except Exception as e:
        print("SIGNUP SERVER ERROR:", str(e))
        return jsonify({
            "error": "Server signup error",
            "details": str(e)
        }), 500


@app.route('/api/login', methods=['POST', 'OPTIONS'])
def login():
    if request.method == 'OPTIONS':
        return '', 200

    try:
        data = request.get_json(silent=True) or {}

        email = data.get('email')
        password = data.get('password')

        print("LOGIN REQUEST EMAIL:", email)

        if not email or not password:
            return jsonify({
                "error": "Email and password are required"
            }), 400

        from wordpress_api import wp_login
        response, status = wp_login(email, password)

        print("WORDPRESS LOGIN STATUS:", status)
        print("WORDPRESS LOGIN RESPONSE:", response)

        if not isinstance(response, dict):
            return jsonify({
                "error": "Invalid response from WordPress",
                "details": str(response)
            }), 500

        token = response.get('token')

        if not token:
            return jsonify({
                "error": "Login failed",
                "details": response
            }), status if status else 401

        user_id = response.get('data', {}).get('user', {}).get('id')

        resp = make_response(jsonify({
            "message": "Login successful",
            "user_id": user_id
        }))

        resp.set_cookie(
            "access_token",
            value=token,
            httponly=True,
            secure=True,
            samesite="None",
            max_age=3600
        )

        return resp, 200

    except Exception as e:
        print("LOGIN SERVER ERROR:", str(e))
        return jsonify({
            "error": "Server login error",
            "details": str(e)
        }), 500


@app.route('/api/forgot-password', methods=['POST', 'OPTIONS'])
def reset_password():
    if request.method == 'OPTIONS':
        return '', 200

    try:
        data = request.get_json(silent=True) or {}
        email = data.get('email')

        if not email:
            return jsonify({"error": "Email is required"}), 400

        from wordpress_api import wp_forgot_password
        response, status = wp_forgot_password(email)

        return jsonify(response), status

    except Exception as e:
        print("FORGOT PASSWORD SERVER ERROR:", str(e))
        return jsonify({
            "error": "Server forgot-password error",
            "details": str(e)
        }), 500


@app.route('/api/survey', methods=['POST'])
@token_required
def submit_survey():
    data = request.json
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

    existing_completion = QuizCompletion.query.filter_by(
        user_id=user_id,
        quiz_name='risk-aversion'
    ).first()

    if existing_completion:
        return jsonify({"error": "You have already submitted this quiz."}), 409

    if not selections or len(selections) != 10:
        return jsonify({"error": "Exactly 10 selections are required"}), 400

    print("Selections received:", selections)

    try:
        switching_point = selections.index("B") + 1
    except ValueError:
        switching_point = None

    selected_row = random.randint(1, 10)
    selected_choice = selections[selected_row - 1]

    selected_lottery = lottery_table[selected_row - 1][selected_choice]
    prob_high = selected_lottery["prob_high"]
    high_payoff = selected_lottery["high"]
    low_payoff = selected_lottery["low"]

    draw = random.random()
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

    completion_entry = QuizCompletion(
        user_id=user_id,
        quiz_name='risk-aversion'
    )

    db.session.add(risk_entry)
    db.session.add(completion_entry)
    db.session.commit()

    return jsonify({
        "status": "success",
        "received": selections,
        "switching_point": switching_point,
        "selected_row_for_payment": selected_row,
        "selected_choice": selected_choice,
        "simulated_payment": simulated_payment
    }), 200


@app.route('/api/quiz-status/<quiz_name>', methods=['GET'])
@token_required
def check_quiz_completion(quiz_name):
    user_id = g.user.get('user', {}).get('id')

    completed = QuizCompletion.query.filter_by(
        user_id=user_id,
        quiz_name=quiz_name
    ).first()

    return jsonify({'completed': completed is not None}), 200


@app.route('/api/crt-questions', methods=['GET'])
def get_crt_questions():
    questions = [
        "A bat and a ball cost $1.10 in total. The bat costs $1.00 more than the ball. How much does the ball cost?",
        "If it takes 5 machines 5 minutes to make 5 widgets, how long would it take 100 machines to make 100 widgets?",
        "In a lake, a patch of lily pads doubles in size every day. If it takes 48 days to cover the lake, how long to cover half the lake?"
    ]

    options = [
        ["1 cent", "5 cents", "9 cents", "10 cents"],
        ["5 minutes", "20 minutes", "100 minutes", "500 minutes"],
        ["12 days", "24 days", "36 days", "47 days"]
    ]

    return jsonify({
        "questions": questions,
        "options": options
    }), 200


@app.route('/api/crt', methods=['POST'])
@token_required
def submit_crt():
    data = request.get_json()
    user_id = g.user.get('user', {}).get('id')

    if not data or 'answers' not in data:
        return jsonify({"error": "No CRT answers provided"}), 400

    existing_completion = QuizCompletion.query.filter_by(
        user_id=user_id,
        quiz_name='crt'
    ).first()

    if existing_completion:
        return jsonify({"error": "You have already submitted this quiz."}), 409

    answers = [a.strip().lower() for a in data['answers']]
    correct_answers = ["5 cents", "5 minutes", "47 days"]

    correct_count = sum(
        1 for i, ans in enumerate(answers)
        if ans == correct_answers[i]
    )

    crt_entry = CognitiveReflection(
        user_id=user_id,
        question_1=answers[0],
        question_2=answers[1],
        question_3=answers[2],
        total_correct=correct_count
    )

    completion_entry = QuizCompletion(
        user_id=user_id,
        quiz_name='crt'
    )

    db.session.add(crt_entry)
    db.session.add(completion_entry)
    db.session.commit()

    return jsonify({
        "status": "success",
        "user_id": user_id,
        "crt_answers": answers,
        "correct_count": correct_count
    }), 200


@app.route('/api/oct_questions', methods=['GET'])
def get_oct_questions():
    questions = OCTQuestion.query.all()

    if not questions:
        return jsonify({"error": "No OCT questions found"}), 404

    question_list = [
        {
            "id": q.id,
            "question": q.question
        }
        for q in questions
    ]

    return jsonify(question_list), 200


@app.route('/api/overconfidence-ct', methods=['POST'])
@token_required
def submit_overconfidence_ct():
    data = request.get_json()
    user_id = g.user.get('user', {}).get('id')

    if not data or 'answers' not in data:
        return jsonify({"error": "No responses provided"}), 400

    existing_completion = QuizCompletion.query.filter_by(
        user_id=user_id,
        quiz_name='oct'
    ).first()

    if existing_completion:
        return jsonify({"error": "You have already submitted this quiz."}), 409

    answers = data['answers']

    for ans in answers:
        question_id = ans.get('question_id')
        lower_bound = ans.get('lower_bound')
        upper_bound = ans.get('upper_bound')

        if None in (question_id, lower_bound, upper_bound):
            continue

        question = db.session.get(OCTQuestion, question_id)

        if not question:
            continue

        true_value = float(question.answer)
        lower_bound = float(lower_bound)
        upper_bound = float(upper_bound)

        contains_answer = lower_bound <= true_value <= upper_bound

        response = OverConfidenceCT(
            user_id=user_id,
            question_id=question_id,
            lower_bound=lower_bound,
            upper_bound=upper_bound,
            contains_answer=contains_answer
        )

        db.session.add(response)

    completion = QuizCompletion(
        user_id=user_id,
        quiz_name='oct'
    )

    db.session.add(completion)
    db.session.commit()

    return jsonify({
        "message": "Overconfidence responses submitted successfully"
    }), 200


@app.route('/api/quiz-results', methods=['GET'])
@token_required
def get_quiz_results():
    user_id = g.user.get('user', {}).get('id')

    risk = RiskAversion.query.filter_by(
        user_id=user_id
    ).order_by(RiskAversion.submitted_at.desc()).first()

    risk_result = {
        'simulated_payment': risk.simulated_payment
    } if risk else None

    oct_responses = OverConfidenceCT.query.filter_by(
        user_id=user_id
    ).order_by(OverConfidenceCT.submitted_at.desc()).all()

    oct_by_q = {}

    for resp in oct_responses:
        qid = resp.question_id
        if qid not in oct_by_q:
            oct_by_q[qid] = resp

    correct_ranges = sum(
        1 for resp in oct_by_q.values()
        if resp.contains_answer
    )

    oct_result = {
        'correct_ranges': correct_ranges,
        'total_questions': 3
    } if oct_by_q else None

    crt = CognitiveReflection.query.filter_by(
        user_id=user_id
    ).order_by(CognitiveReflection.submitted_at.desc()).first()

    crt_result = {
        'total_correct': int(crt.total_correct),
        'total_questions': 3
    } if crt else None

    return jsonify({
        'risk_aversion': risk_result,
        'oct': oct_result,
        'crt': crt_result
    }), 200


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5002, debug=False)