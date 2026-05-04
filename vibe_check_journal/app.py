import os
from dotenv import load_dotenv

# Explicitly load .env from the script directory
dotenv_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env')
load_dotenv(dotenv_path)

import json
from datetime import datetime, timezone
from flask import Flask, request, jsonify, send_from_directory, session
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from flask_admin import Admin, AdminIndexView, expose
from flask_admin.contrib.sqla import ModelView
from google import genai
from google.genai import types

app = Flask(__name__, static_folder='static', static_url_path='')
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'default-dev-secret-key-change-me')
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///journal.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

# --- Models ---
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    entries = db.relationship('Entry', backref='author', lazy=True)

class Entry(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    text = db.Column(db.Text, nullable=False)
    mood = db.Column(db.String(50), nullable=False)
    emoji = db.Column(db.String(10), nullable=False)
    quote = db.Column(db.Text, nullable=False)
    advice = db.Column(db.Text, nullable=False)
    timestamp = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

# Create tables
with app.app_context():
    db.create_all()

# --- Admin Security ---
class SecureModelView(ModelView):
    def is_accessible(self):
        user_id = session.get('user_id')
        if not user_id:
            return False
        user = User.query.get(user_id)
        admin_email = os.environ.get('ADMIN_EMAIL')
        if user and admin_email and user.email == admin_email:
            return True
        return False

    def inaccessible_callback(self, name, **kwargs):
        return "Access Denied: You are not authorized to view this page. Please log in with the admin account.", 403

class SecureAdminIndexView(AdminIndexView):
    @expose('/')
    def index(self):
        user_id = session.get('user_id')
        if not user_id:
            return "Access Denied: You must be logged in as an admin to view the dashboard.", 403
        user = User.query.get(user_id)
        admin_email = os.environ.get('ADMIN_EMAIL')
        if user and admin_email and user.email == admin_email:
            return super(SecureAdminIndexView, self).index()
        return "Access Denied: You are not authorized to view this page.", 403

# Initialize Admin Panel
admin = Admin(app, name='Vibe Check Admin', template_mode='bootstrap4', index_view=SecureAdminIndexView())
admin.add_view(SecureModelView(User, db.session))
admin.add_view(SecureModelView(Entry, db.session))

# --- AI Setup ---
try:
    api_key = os.environ.get('GEMINI_API_KEY')
    if not api_key:
        print("WARNING: GEMINI_API_KEY is not set in environment!")
        client = None
    else:
        client = genai.Client(api_key=api_key)
except Exception as e:
    client = None
    print(f"Failed to initialize Gemini client: {e}")

# --- Routes ---
@app.route('/')
def serve_index():
    return send_from_directory('static', 'index.html')

# Auth Routes
@app.route('/api/register', methods=['POST'])
def register():
    data = request.json
    email = data.get('email')
    password = data.get('password')
    
    if not email or not password:
        return jsonify({'error': 'Email and password are required.'}), 400
        
    if User.query.filter_by(email=email).first():
        return jsonify({'error': 'Email is already registered.'}), 400
        
    hashed_pw = generate_password_hash(password)
    new_user = User(email=email, password_hash=hashed_pw)
    db.session.add(new_user)
    db.session.commit()
    
    session['user_id'] = new_user.id
    return jsonify({'message': 'Registration successful.', 'user': {'id': new_user.id, 'email': new_user.email}})

@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    email = data.get('email')
    password = data.get('password')
    
    user = User.query.filter_by(email=email).first()
    if user and check_password_hash(user.password_hash, password):
        session['user_id'] = user.id
        return jsonify({'message': 'Login successful.', 'user': {'id': user.id, 'email': user.email}})
    
    return jsonify({'error': 'Invalid email or password.'}), 401

@app.route('/api/reset_password', methods=['POST'])
def reset_password():
    data = request.json
    email = data.get('email')
    new_password = data.get('new_password')
    
    if not email or not new_password:
        return jsonify({'error': 'Email and new password are required.'}), 400
        
    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({'error': 'No account found with that email.'}), 404
        
    user.password_hash = generate_password_hash(new_password)
    db.session.commit()
    
    return jsonify({'message': 'Password reset successful.'})

@app.route('/api/logout', methods=['POST'])
def logout():
    session.pop('user_id', None)
    return jsonify({'message': 'Logged out.'})

@app.route('/api/me', methods=['GET'])
def get_me():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'user': None})
    user = User.query.get(user_id)
    if not user:
        session.pop('user_id', None)
        return jsonify({'user': None})
    return jsonify({'user': {'id': user.id, 'email': user.email}})

@app.route('/api/entries', methods=['GET'])
def get_entries():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401
        
    entries = Entry.query.filter_by(user_id=user_id).order_by(Entry.timestamp.desc()).all()
    result = []
    for e in entries:
        result.append({
            'id': e.id,
            'text': e.text,
            'mood': e.mood,
            'emoji': e.emoji,
            'quote': e.quote,
            'advice': e.advice,
            'timestamp': e.timestamp.isoformat()
        })
    return jsonify({'entries': result})


@app.route('/api/analyze', methods=['POST'])
def analyze_journal():
    data = request.json
    entry = data.get('entry', '')
    
    if not entry.strip():
        return jsonify({'error': 'Journal entry is empty.'}), 400

    if not client:
        return jsonify({'error': 'Gemini API is not configured. Please check your .env file.'}), 500

    prompt = f"""
    You are an empathetic, insightful, and encouraging AI journal companion.
    Read the user's journal entry below and analyze their vibe.
    You must respond strictly in JSON format with exactly the following four keys:
    - "mood": A single word or short phrase capturing their primary emotion (e.g., Joyful, Anxious, Reflective).
    - "emoji": A single appropriate emoji that represents the mood.
    - "quote": An inspiring or comforting quote relevant to their entry.
    - "advice": 1-2 sentences of thoughtful, personalized reflection or advice based on what they wrote.

    Journal Entry:
    "{entry}"
    """

    try:
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
            )
        )
        
        raw_text = response.text.strip()
        
        # Strip markdown JSON formatting if present
        if raw_text.startswith('```json'):
            raw_text = raw_text[7:]
        elif raw_text.startswith('```'):
            raw_text = raw_text[3:]
            
        if raw_text.endswith('```'):
            raw_text = raw_text[:-3]
            
        raw_text = raw_text.strip()

        # The response.text should be valid JSON as per response_mime_type
        result = json.loads(raw_text)
        
        # Add a quick fallback if Gemini misses a key
        if 'mood' not in result or 'emoji' not in result or 'quote' not in result or 'advice' not in result:
             raise ValueError(f"Incomplete JSON response from model: {result}")

        # Save to Database if user is logged in
        user_id = session.get('user_id')
        if user_id:
            new_entry = Entry(
                user_id=user_id,
                text=entry,
                mood=result['mood'],
                emoji=result['emoji'],
                quote=result['quote'],
                advice=result['advice']
            )
            db.session.add(new_entry)
            db.session.commit()

        return jsonify(result)

    except Exception as e:
        import traceback
        traceback_str = traceback.format_exc()
        app.logger.error(f"Error during Gemini API call:\n{traceback_str}")
        return jsonify({'error': 'Failed to analyze journal entry using AI.'}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)

# touch
