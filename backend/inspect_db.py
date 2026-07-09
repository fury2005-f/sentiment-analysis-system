import sqlite3
import os

db_path = os.path.join(os.path.dirname(__file__), 'posts.db')
conn = sqlite3.connect(db_path)
cur = conn.cursor()

# Get counts
cur.execute("SELECT COUNT(*) FROM posts WHERE topic != 'Custom Query'")
mock_count = cur.fetchone()[0]

cur.execute("SELECT COUNT(*) FROM posts WHERE topic = 'Custom Query'")
custom_count = cur.fetchone()[0]

print("\n==========================================")
print("DATABASE AUDIT METRICS:")
print(f"  - Mock Social Posts stored: {mock_count}")
print(f"  - Live Demo Custom Queries stored: {custom_count}")
print("==========================================\n")

# Show custom queries if they exist
if custom_count > 0:
    print("--- LIVE DEMO QUERIES TYPED BY JUDGES/USERS ---")
    cur.execute("SELECT content, sentiment, compound_score, timestamp FROM posts WHERE topic = 'Custom Query' ORDER BY timestamp DESC")
    for r in cur.fetchall():
        print(f"\n[{r[3]}]")
        print(f"Query: \"{r[0]}\"")
        print(f"Sentiment: {r[1].upper()} (Score: {r[2]})")
    print("------------------------------------------------\n")
else:
    print("No custom queries entered yet. Go to the web app console, type a sentence to analyze it, then run this script again!\n")

conn.close()
