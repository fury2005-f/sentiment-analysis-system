import os
import re
import sqlite3
from collections import Counter
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)  # Enable CORS so our React frontend can query the API

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'posts.db')

# Setup VADER or custom fallback
try:
    import nltk
    import tempfile
    # serverless hosts only allow writes to the temp folder
    nltk_dir = os.path.join(tempfile.gettempdir(), 'nltk_data')
    nltk.data.path.append(nltk_dir)
    try:
        nltk.data.find('sentiment/vader_lexicon.zip')
    except LookupError:
        nltk.download('vader_lexicon', download_dir=nltk_dir, quiet=True)
    from nltk.sentiment.vader import SentimentIntensityAnalyzer
    sia = SentimentIntensityAnalyzer()
    use_vader = True
except Exception:
    use_vader = False

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def detect_sarcasm(text):
    text_lower = text.lower()
    
    # 1. Direct sarcastic hashtags/markers
    sarcastic_markers = [
        '#sarcasm', '#sarcastic', '#irony', '#yeahright', ' /s', '🙄', '😒', 'wow, just wow'
    ]
    if any(m in text_lower for m in sarcastic_markers):
        return True
        
    # 2. Sarcastic phrase patterns (mock enthusiasm + negative words)
    mock_enthusiasm = [
        'oh great', 'so thrilled', 'so happy', 'absolutely love when', 'my favorite thing',
        'nothing better than', 'what a joy', 'can\'t wait to', 'truly wonderful', 'best upgrade'
    ]
    negative_context = [
        'broken', 'lag', 'ruined', 'expensive', 'late', 'fail', 'drain', 'overprice', 'cancelled', 'delay', 'leak'
    ]
    
    has_mock = any(phrase in text_lower for phrase in mock_enthusiasm)
    has_neg = any(word in text_lower for word in negative_context)
    if has_mock and has_neg:
        return True
        
    # 3. Contradictions
    contradictions = [
        'makes perfect sense', 'makes total sense', 'so helpful'
    ]
    if any(phrase in text_lower for phrase in contradictions) and ('?' in text or '🙄' in text or '😒' in text or 'not' in text_lower):
        return True
        
    return False

def analyze_text(text):
    if not text:
        return 'neutral', 0.0, False
        
    is_sarcastic = detect_sarcasm(text)
    
    if use_vader:
        scores = sia.polarity_scores(text)
        compound = scores['compound']
    else:
        # Fallback keyword analyzer
        text_lower = text.lower()
        pos_words = {'love', 'best', 'great', 'awesome', 'amazing', 'hype', 'good', 'perfect', 'cool', '🔥', '😍'}
        neg_words = {'hate', 'worst', 'terrible', 'bad', 'waste', 'disappointed', 'trash', 'broken', '😡', '👎'}
        
        pos_count = sum(1 for w in pos_words if w in text_lower)
        neg_count = sum(1 for w in neg_words if w in text_lower)
        
        score = (pos_count - neg_count) / max((pos_count + neg_count), 1)
        compound = round(score, 2)
        
    # Adjust score if sarcasm detected
    if is_sarcastic:
        if compound > 0:
            compound = -compound
        elif compound == 0:
            compound = -0.5
        else:
            compound = max(compound - 0.2, -1.0)
            
    if compound >= 0.05:
        return 'positive', compound, is_sarcastic
    elif compound <= -0.05:
        return 'negative', compound, is_sarcastic
    else:
        return 'neutral', compound, is_sarcastic

@app.route('/api/posts', methods=['GET'])
def get_posts():
    topic = request.args.get('topic')
    
    conn = get_db_connection()
    cursor = conn.cursor()
    
    if topic:
        cursor.execute('SELECT * FROM posts WHERE topic = ? ORDER BY timestamp DESC', (topic,))
    else:
        cursor.execute('SELECT * FROM posts ORDER BY timestamp DESC')
        
    rows = cursor.fetchall()
    conn.close()
    
    posts = []
    for r in rows:
        posts.append({
            'id': r['id'],
            'username': r['username'],
            'content': r['content'],
            'topic': r['topic'],
            'sentiment': r['sentiment'],
            'compound_score': r['compound_score'],
            'timestamp': r['timestamp'],
            'likes': r['likes'],
            'retweets': r['retweets']
        })
        
    return jsonify(posts)

@app.route('/api/stats', methods=['GET'])
def get_stats():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Get total stats
    cursor.execute('SELECT sentiment, COUNT(*) as count FROM posts GROUP BY sentiment')
    sentiment_rows = cursor.fetchall()
    
    # Get topic breakdowns
    cursor.execute('SELECT topic, sentiment, COUNT(*) as count FROM posts GROUP BY topic, sentiment')
    topic_rows = cursor.fetchall()
    conn.close()
    
    # Format total stats
    sentiment_counts = {'positive': 0, 'neutral': 0, 'negative': 0}
    total_posts = 0
    for r in sentiment_rows:
        sentiment = r['sentiment']
        count = r['count']
        if sentiment in sentiment_counts:
            sentiment_counts[sentiment] = count
            total_posts += count
            
    # Format topic breakdowns
    topic_breakdown = {}
    for r in topic_rows:
        topic = r['topic']
        sentiment = r['sentiment']
        count = r['count']
        
        if topic not in topic_breakdown:
            topic_breakdown[topic] = {
                'total': 0,
                'positive': 0,
                'neutral': 0,
                'negative': 0
            }
            
        topic_breakdown[topic][sentiment] = count
        topic_breakdown[topic]['total'] += count
        
    return jsonify({
        'total': total_posts,
        'sentiment_counts': sentiment_counts,
        'topic_breakdown': topic_breakdown
    })

@app.route('/api/analyze', methods=['POST'])
def analyze_custom_text():
    from datetime import datetime
    data = request.get_json() or {}
    text = data.get('text', '').strip()
    
    if not text:
        return jsonify({'error': 'No text provided'}), 400
        
    sentiment, score, is_sarcastic = analyze_text(text)
    
    # Store custom query into SQLite database
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        timestamp_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        cursor.execute('''
            INSERT INTO posts (username, content, topic, sentiment, compound_score, timestamp, likes, retweets)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ''', ('@live_demo', text, 'Custom Query', sentiment, score, timestamp_str, 0, 0))
        conn.commit()
        conn.close()
    except Exception as e:
        print(f"Error storing custom demo query in database: {e}")
        
    return jsonify({
        'text': text,
        'sentiment': sentiment,
        'compound_score': score,
        'sarcasm_detected': is_sarcastic
    })

@app.route('/api/trending', methods=['GET'])
def get_trending():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT content FROM posts')
    rows = cursor.fetchall()
    conn.close()
    
    hashtags = []
    keywords = []
    
    # Basic English stopwords
    stopwords = {
        'the', 'and', 'a', 'to', 'of', 'in', 'is', 'it', 'you', 'that', 'he', 'was', 'for', 'on', 'are', 
        'as', 'with', 'his', 'they', 'i', 'at', 'be', 'this', 'have', 'from', 'or', 'one', 'had', 'by', 
        'word', 'but', 'not', 'what', 'all', 'were', 'we', 'when', 'your', 'can', 'said', 'there', 'use', 
        'an', 'each', 'which', 'she', 'do', 'how', 'their', 'if', 'will', 'up', 'other', 'about', 'out', 
        'many', 'then', 'them', 'these', 'so', 'some', 'her', 'would', 'make', 'like', 'him', 'into', 
        'time', 'has', 'look', 'two', 'more', 'write', 'go', 'see', 'no', 'way', 'could', 'my', 'than', 
        'first', 'been', 'its', 'who', 'now', 'people', 'just', 'get', 'also', 'new', 'after', 'back'
    }
    
    for r in rows:
        content = r['content']
        # Extract hashtags
        found_tags = re.findall(r'#\w+', content.lower())
        hashtags.extend(found_tags)
        
        # Clean text to extract keywords
        clean_content = re.sub(r'[^\w\s]', '', content.lower())
        words = clean_content.split()
        for w in words:
            if len(w) > 3 and w not in stopwords and not w.startswith('http'):
                keywords.append(w)
                
    tag_counter = Counter(hashtags)
    word_counter = Counter(keywords)
    
    # Format results
    trending_hashtags = [{'hashtag': tag, 'count': count} for tag, count in tag_counter.most_common(10)]
    trending_keywords = [{'keyword': word, 'count': count} for word, count in word_counter.most_common(10)]
    
    return jsonify({
        'hashtags': trending_hashtags,
        'keywords': trending_keywords
    })

if __name__ == '__main__':
    # Make sure database exists, if not generate it
    if not os.path.exists(DB_PATH):
        print("Database not found. Generating mock database first...")
        from generate_data import populate_database
        populate_database(DB_PATH, 250)
        
    print("Starting Flask API server on http://localhost:5000")
    app.run(host='0.0.0.0', port=5000, debug=True)
