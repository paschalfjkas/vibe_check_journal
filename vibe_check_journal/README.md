# Smart Vibe Check Journal ✨

A beautifully designed, minimalist full-stack digital journal powered by Google Gemini AI. This application allows users to jot down daily reflections, and then uses artificial intelligence to analyze their "vibe"—detecting mood, providing a relevant emoji, an inspiring quote, and a personalized piece of advice. It features full user authentication and database persistence to track journal history.

## Features
- **Premium Aesthetics**: A calming "Deep Pine Green" dark mode with modern frosted glass UI elements (glassmorphism) and smooth, dynamic background floating orbs.
- **AI-Powered Insights**: Integrates with the `gemini-2.5-flash` model to dynamically analyze your journal entry and respond with structured, supportive feedback.
- **User Authentication**: Secure sign-up, login, and forgot password functionality using `werkzeug.security` for password hashing and secure cookies for session management. Features a convenient "eye" toggle for password visibility.
- **Data Persistence & History**: All journal entries are securely saved to a SQLite database. Users can view a beautiful timeline of all their past reflections in the "My History" tab.
- **Secure Admin Dashboard**: Built-in `Flask-Admin` panel that allows authorized administrators to manage users and entries. Protected by strict environment-level email validation.

## Tech Stack
- **Frontend**: Vanilla HTML5, CSS3, and JavaScript (No heavy frameworks!).
- **Backend**: Python with Flask.
- **Database**: SQLite integrated via `Flask-SQLAlchemy`.
- **Admin**: `Flask-Admin` (with secure model views).
- **AI Integration**: Official Google GenAI SDK (`google-genai`).

## Setup and Installation

1. **Navigate to the project directory**.
2. **Install the required Python dependencies**:
   ```bash
   pip install -r requirements.txt
   ```
3. **Set up your Environment Variables**:
   - Open the `.env` file in the root directory (or create one if it doesn't exist).
   - Add your Gemini API key (from [Google AI Studio](https://aistudio.google.com/app/apikey)) and set an admin email:
     ```env
     GEMINI_API_KEY=your_actual_api_key_here
     ADMIN_EMAIL=your_admin_email@example.com
     SECRET_KEY=your_secret_flask_key
     ```

## Running the Application

1. **Start the Flask Server**:
   Run the following command in your terminal:
   ```bash
   python app.py
   ```
2. **Open the App**:
   Navigate to `http://127.0.0.1:5000` in your web browser.
3. **Use the App**:
   Register a new account, write a journal entry, and click **Reflect**. Visit the **My History** tab to view your saved timeline.
4. **Access the Admin Panel**:
   Ensure you register an account using the exact email defined in `ADMIN_EMAIL`. While logged into that account, navigate to `http://127.0.0.1:5000/admin`.

## Project Structure
- `app.py` - The Flask backend server handling API routing, database models, auth, and AI.
- `journal.db` - The SQLite database file (auto-generated).
- `requirements.txt` - Python dependencies.
- `.env` - Secure environment variables.
- `static/` - Contains the frontend files:
  - `index.html` - The HTML structure including navbars and modals.
  - `style.css` - Premium styling and animations.
  - `app.js` - Frontend logic for authentication, state management, and API calls.
