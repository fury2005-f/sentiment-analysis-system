# Social Media Sentiment Analysis System (CS301 College Project)

Hey prof! This is my semester project for the social media sentiment analysis system. I couldn't get access to the official Twitter/X or Reddit APIs because they charge a lot of money now, so I wrote a data generator script that creates a mock SQLite database of ~250 posts with emojis, slang, and typos to look like real tweets/comments.

The backend uses Python and Flask to serve a simple REST API, and uses NLTK (VADER Lexicon) for sentiment scoring. The frontend is built using React, Tailwind CSS, and GSAP for some cool control-room transitions.

## Project Structure
- `/backend` - Python Flask API and data generator
  - `generate_data.py` - Generates `posts.db` with 250 simulated posts and runs VADER scoring
  - `app.py` - Flask server with endpoints for stats, posts, and custom text analysis
  - `requirements.txt` - Python dependencies (Flask, Flask-CORS, NLTK)
- `/src` - React frontend components (Vite/Tailwind)
  - `App.jsx` - Single page app containing all layout elements, charts, and table
  - `index.css` - Custom styles, SVG noise overlay, and button scaling animations
- `index.html` - Google Font loader (Space Grotesk, DM Serif Display, Space Mono)

## Setup & How to Run

### 1. Run Backend Server
First, install the Python requirements:
```bash
pip install -r backend/requirements.txt
```

Next, run the generator script to create the database:
```bash
python backend/generate_data.py
```
*(If NLTK is offline, it will automatically fall back to my custom rule-based scoring module so it doesn't crash)*

Then start the Flask server:
```bash
python backend/app.py
```
It runs on `http://localhost:5000`.

### 2. Run Frontend Dashboard
Open a new terminal window in the root directory and install node packages:
```bash
npm install
```

Start the Vite development server:
```bash
npm run dev
```
Open the local URL printed in the terminal (usually `http://localhost:5173`).

## Backend API Endpoints
- `GET /api/posts` - Returns list of all posts (add `?topic=iPhone 16` to filter)
- `GET /api/stats` - Returns positive/negative/neutral totals and topic breakdowns
- `GET /api/trending` - Returns most common hashtags and keywords
- `POST /api/analyze` - Receives json `{"text": "your text here"}` and returns VADER score

## Technical Notes
- **Fallback Mechanism**: The React frontend is coded to run on local mock data automatically if the Flask server is offline.
- **Noise overlay**: Implemented an SVG turbulence overlay on the body with 0.05 opacity to give it that grainy texture.
- **Scroll pinning**: The Steps stack on top of each other using GSAP ScrollTrigger.
