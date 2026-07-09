import os
import sqlite3
import random
from datetime import datetime, timedelta

# Try downloading NLTK VADER lexicon, fallback to local rule-based if offline/fails
try:
    import nltk
    # Check if download is needed
    try:
        nltk.data.find('sentiment/vader_lexicon.zip')
    except LookupError:
        nltk.download('vader_lexicon', quiet=True)
    from nltk.sentiment.vader import SentimentIntensityAnalyzer
    sia = SentimentIntensityAnalyzer()
    use_vader = True
    print("VADER sentiment analyzer initialized successfully.")
except Exception as e:
    use_vader = False
    print(f"Using fallback sentiment analysis due to NLTK issue: {e}")

# Simple fallback sentiment analysis logic based on keywords
def analyze_sentiment_fallback(text):
    text_lower = text.lower()
    pos_words = {
        'love', 'best', 'great', 'awesome', 'amazing', 'hype', 'hyped', 'excited', 'good', 'beautiful', 
        'perfect', 'nice', 'cool', 'win', 'clean', 'upgrade', 'phenomenal', 'fantastic', '🔥', '😍', '👍', '❤️'
    }
    neg_words = {
        'hate', 'worst', 'terrible', 'bad', 'waste', 'disappointed', 'worst', 'trash', 'garbage', 'broken',
        'expensive', 'overpriced', 'fail', 'lose', 'boring', 'ruined', 'annoyed', 'sad', 'angry', '😡', '👎', '😢'
    }
    
    pos_count = sum(1 for w in pos_words if w in text_lower)
    neg_count = sum(1 for w in neg_words if w in text_lower)
    
    score = (pos_count - neg_count) / max((pos_count + neg_count), 1)
    
    if score > 0.1:
        return 'positive', round(score * 0.8 + 0.1, 2)
    elif score < -0.1:
        return 'negative', round(score * 0.8 - 0.1, 2)
    else:
        return 'neutral', 0.0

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

def get_sentiment(text):
    is_sarcastic = detect_sarcasm(text)
    
    if use_vader:
        scores = sia.polarity_scores(text)
        compound = scores['compound']
    else:
        _, compound = analyze_sentiment_fallback(text)
        
    # Adjust compound score if sarcasm is detected (sarcasm is almost always negative/critical)
    if is_sarcastic:
        if compound > 0:
            compound = -compound
        elif compound == 0:
            compound = -0.5
        else:
            compound = max(compound - 0.2, -1.0)
            
    if compound >= 0.05:
        return 'positive', compound
    elif compound <= -0.05:
        return 'negative', compound
    else:
        return 'neutral', compound

# Content templates for generating realistic mock posts
topics_data = {
    "iPhone 16": {
        "pos": [
            "Just got my new iPhone 16 Pro and the camera control button is actually elite! 😍 #Apple #iPhone16",
            "This battery life on the iPhone 16 is crazy good compared to my old 12. Worth the upgrade for sure.",
            "Screen on the iPhone 16 looks so smooth. Apple cooked with this display!",
            "Honestly the new Ultramarine color looks stunning in person. So glad I picked this one! 🔥",
            "Siri is actually getting smarter with the new update. iPhone 16 feels like the future already.",
            "The camera upgrades are phenomenal. Cinematic mode is so clean now! #iPhone16",
            "Upgraded to iPhone 16 today. The transition was so seamless, love it!",
            "Apple really nailed the thermal design this year. Doesn't overheat at all while gaming! 👍"
        ],
        "neg": [
            "Why is the iPhone 16 so expensive? Almost no changes from the 15... absolute ripoff. 😡 #Apple",
            "Extremely disappointed with the iPhone 16. Camera control button is laggy and hard to click.",
            "My iPhone 16 is already draining battery so fast. Is anyone else having this issue?? 😢",
            "No 120Hz on the base iPhone 16 in 2024 is actually a joke. Do not buy this garbage.",
            "The camera bump is too big. Can't even lay it flat on a table without a massive case. #fail",
            "iOS 18 on the iPhone 16 is super buggy. Apps keep crashing constantly. Worst upgrade ever.",
            "Wait, why does the screen feel so cheap compared to last year's Pro? Disappointed.",
            "Charging speed is still slow. Apple is lagging way behind competitors. #overpriced",
            "Oh great, another iPhone that looks exactly like the last five. Absolutely thrilled to spend $1200 on this. 🙄 #Apple",
            "Love it when my battery drains in 3 hours. Best upgrade ever! #iPhone16"
        ],
        "neu": [
            "Just unboxed the iPhone 16. Let's see how it goes over the next few weeks.",
            "Comparing the iPhone 16 side-by-side with the iPhone 15. The size is identical.",
            "Does anyone know if the iPhone 16 cases fit the 15? Asking for a friend.",
            "Saw the iPhone 16 review online today. Looks like a standard yearly refresh.",
            "Thinking about upgrading to the iPhone 16, but my 14 is still working fine. What do you think?",
            "Just received the iOS update on my new phone. Setting it up now.",
            "Here is a spec comparison of the iPhone 16 vs the Pixel 9. Very similar on paper.",
            "Just another phone launch. Nothing revolutionary, but it works."
        ]
    },
    "Election2024": {
        "pos": [
            "So excited to vote! Let's make our voices heard and bring positive change for our country! 🇺🇸 #Election2024",
            "The turnout at the early voting stations is incredible! Democracy in action is beautiful.",
            "Great speech by the candidate tonight. Real plans, clear vision, and total leadership. 👏",
            "Finally, a candidate speaking about local economic growth and lower taxes. Very optimistic!",
            "So proud of all the volunteers working long hours to keep the polls running smoothly. Thank you!",
            "This debate was a win! Clear answers, respectful tone, and actual policy discussion. Let's go!",
            "I'm voting for a better future. The candidate's platform makes complete sense for families.",
            "Positive energy at the campaign rally today. Hope is back! #Hope #Election2024"
        ],
        "neg": [
            "Honestly, both candidates are awful. This election is a complete circus. 😡 #Election2024 #politics",
            "Tired of all the political ads on TV. They are so toxic and full of lies. Make it stop!",
            "The voting lines are literally 3 hours long. This is blatant voter suppression! Disgusting.",
            "Debate was absolute trash. Just shouting and personal insults, no actual policies. We deserve better.",
            "Inflation is ruining the economy and neither party has a real plan. Utterly disappointed. 👎",
            "Scandal after scandal. It's impossible to trust any of these politicians anymore. #corrupt",
            "The state of politics is so depressing. Just constant fighting and division.",
            "Another policy debate, another round of empty promises that won't be kept. So tired of this."
        ],
        "neu": [
            "Make sure you are registered to vote before the deadline next Tuesday! #Election2024",
            "Reading through the ballot measures today. It's a lot of legal text to parse.",
            "Polling booths open at 7:00 AM and close at 8:00 PM in my district.",
            "Political commentators are debating the latest poll numbers. Seems like a tight race.",
            "Just watched the news broadcast summarizing both candidates' tax proposals.",
            "Voting registration forms are available online or at the local library.",
            "Here is the schedule for the upcoming presidential debates.",
            "Let's see what the final voting percentage turns out to be this year."
        ]
    },
    "New Marvel Movie": {
        "pos": [
            "Omg the new Marvel movie was an absolute masterpiece! The CGI and cameos were insane! 😱🎬 #MCU",
            "That post-credit scene literally blew my mind. Marvel is back baby! 🔥 #Marvel",
            "Best movie I've seen in years. Action sequences were 10/10 and the soundtrack hit hard.",
            "I cried, I laughed, I cheered. What a emotional rollercoaster. Absolutely loved it!",
            "The chemistry between the main characters was so perfect. Kudos to the cast! 👍",
            "Highly recommend watching it on IMAX if you can. The visuals are stunning.",
            "Wow! They finally got the storytelling right. Best phase 5 movie by far. 😍",
            "Left the theater with a huge smile. Marvel cooked and served a feast!"
        ],
        "neg": [
            "Save your money. The new Marvel movie is generic, boring, and full of terrible CGI. 🤢 #MCU #disappointed",
            "Marvel has officially lost the plot. Cringe jokes every 5 seconds, no actual story. Trash.",
            "The pacing was horrible and the villain had zero motivation. Worst movie of the year. 😡",
            "Honestly fell asleep halfway through. It's just endless explosions and bad green screens.",
            "They ruined my favorite character. The writing was so lazy and cheap. #Marvelisdead",
            "Another 3-hour movie that could have been 90 minutes. Absolute waste of time.",
            "The humor was so forced, and the plot was full of holes. Not worth the ticket price.",
            "Marvel keeps milking the same formula and it's just getting painful to watch now."
        ],
        "neu": [
            "Just got my tickets for the Marvel movie this weekend. Hope it's decent.",
            "The running time for the new Marvel movie is confirmed to be 2 hours and 35 minutes.",
            "Reading some non-spoiler reviews before deciding if I should go watch it.",
            "Here is the timeline of how this movie fits into the rest of the MCU.",
            "The director of the new Marvel movie did an interview about the production challenges.",
            "Ticket sales have opened online. Seating is filling up fast.",
            "Just saw a trailer for the Marvel movie. Looks like a standard superhero setup.",
            "It's interesting how they are connecting this storyline to the comics."
        ]
    },
    "Local Weather": {
        "pos": [
            "Absolutely beautiful weather today! Perfect day for a walk in the park. ☀️🕶️ #Sunny",
            "The rain has finally stopped and we have a gorgeous rainbow! Beautiful afternoon.",
            "Perfect autumn breeze today. Not too hot, not too cold. Love this time of year! 🍂",
            "Clear blue skies and 75 degrees. Couldn't ask for a better weekend! 😎",
            "Finally some cooler weather after that brutal heatwave. Feels amazing outside!",
            "Enjoying a lovely sunset. The sky is a beautiful orange and purple today.",
            "Great day to sit outside and read a book. The weather is absolutely perfect.",
            "Refreshing spring rain today. The garden is going to look so green! 🌸"
        ],
        "neg": [
            "It has been raining for 5 days straight. I am so tired of this depressing weather. 🌧️😢",
            "It is literally 100 degrees outside with 90% humidity. I'm sweating just standing still. 🥵",
            "Another winter storm warning. The roads are covered in ice and driving is a nightmare. 😡 #traffic",
            "The wind is blowing so hard it knocked down our fence. Absolute garbage weather today.",
            "Freezing cold and cloudy. I hate winter, wishing for summer already. ❄️",
            "This humidity is making my hair go crazy. Worst weather ever.",
            "Too hot to do anything. Staying indoors with the AC blasted all day.",
            "Heavy fog this morning, literally can't see two feet in front of me. Super dangerous."
        ],
        "neu": [
            "Weather forecast says 50% chance of light showers in the afternoon. Bring an umbrella.",
            "Currently 65 degrees outside with a light wind from the east.",
            "Checking the 10-day weather forecast to plan our weekend trip.",
            "The humidity level is currently at 55% according to the local weather station.",
            "Sunrise was at 6:15 AM today and sunset will be at 7:45 PM.",
            "We might see some clouds rolling in later this evening.",
            "Temperature is expected to drop slightly after sunset.",
            "Standard weather patterns for this time of the year. Normal temps."
        ]
    }
}

usernames = [
    "@tech_guru", "@gadget_guy", "@apple_fanboy", "@pixel_lover", "@byte_sized",
    "@politics_now", "@citizen_joe", "@democracy_watch", "@liberty_bell", "@state_of_union",
    "@cinephile_99", "@movie_buff", "@popcorn_time", "@screen_critic", "@marvel_nerd",
    "@weather_track", "@sky_watcher", "@storm_chaser", "@sunny_side", "@climate_today",
    "@daily_rambler", "@random_coder", "@student_life", "@coffee_addict", "@city_wanderer"
]

def generate_typos_and_slang(text):
    # Randomly introduce a typo or slang word to make it look realistic/student-made
    typos = {
        " the ": [" teh ", " th ", " the "],
        " and ": [" nd ", " & ", " and "],
        " just ": [" jst ", " just "],
        " with ": [" w/ ", " with "],
        " people ": [" ppl ", " people "],
        " camera ": [" camara ", " camera "],
        " worth ": [" wrth ", " worth "],
        " government ": [" gov ", " government "],
        " debate ": [" deb8 ", " debate "],
        " graphics ": [" gfx ", " graphics "],
        " weather ": [" wether ", " weather "]
    }
    
    for word, replacements in typos.items():
        if word in text and random.random() < 0.25:
            text = text.replace(word, random.choice(replacements), 1)
            
    # Add some slang or trailing letters sometimes
    if random.random() < 0.15:
        text += " lol"
    elif random.random() < 0.10:
        text += " smh"
    elif random.random() < 0.05:
        text += " fr fr"
        
    return text

def populate_database(db_path, count=250):
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Create table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS posts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            content TEXT NOT NULL,
            topic TEXT NOT NULL,
            sentiment TEXT NOT NULL,
            compound_score REAL NOT NULL,
            timestamp TEXT NOT NULL,
            likes INTEGER NOT NULL,
            retweets INTEGER NOT NULL
        )
    ''')
    
    # Clear existing data to make it clean
    cursor.execute('DELETE FROM posts')
    
    start_time = datetime.now() - timedelta(days=2)
    
    inserted = 0
    topics = list(topics_data.keys())
    
    for i in range(count):
        topic = random.choice(topics)
        # Determine raw sentiment category to pick from
        sent_cat = random.choice(['pos', 'neg', 'neu'])
        raw_text = random.choice(topics_data[topic][sent_cat])
        
        # Apply typo/slang generator to make it realistic
        processed_text = generate_typos_and_slang(raw_text)
        
        # Calculate sentiment score using vader/fallback
        sentiment_label, compound_score = get_sentiment(processed_text)
        
        username = random.choice(usernames)
        
        # Randomize timestamp slightly
        random_minutes = random.randint(0, 2880) # within 2 days
        post_time = start_time + timedelta(minutes=random_minutes)
        timestamp_str = post_time.strftime("%Y-%m-%d %H:%M:%S")
        
        likes = random.randint(0, 1500)
        retweets = random.randint(0, 400)
        
        cursor.execute('''
            INSERT INTO posts (username, content, topic, sentiment, compound_score, timestamp, likes, retweets)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ''', (username, processed_text, topic, sentiment_label, compound_score, timestamp_str, likes, retweets))
        inserted += 1
        
    conn.commit()
    conn.close()
    print(f"Database successfully populated with {inserted} mock posts at {db_path}.")

if __name__ == '__main__':
    db_file = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'posts.db')
    populate_database(db_file, 250)
