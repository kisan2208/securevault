import os
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

load_dotenv()

def get_db_connection():
    db_url = os.environ.get('DATABASE_URL')
    if not db_url:
        raise ValueError("DATABASE_URL environment variable is not set.")
    
    try:
        conn = psycopg2.connect(db_url, cursor_factory=RealDictCursor)
        return conn
    except psycopg2.Error as e:
        # Fallback if libpq on host/server does not support channel_binding
        if 'channel_binding' in db_url:
            clean_url = db_url.replace('&channel_binding=require', '').replace('?channel_binding=require', '').replace('channel_binding=require', '')
            conn = psycopg2.connect(clean_url, cursor_factory=RealDictCursor)
            return conn
        raise e

def init_db():
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Users Table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                username TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT NOW()
            )
        ''')
        
        # Files Table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS files (
                id SERIAL PRIMARY KEY,
                user_id INTEGER NOT NULL,
                filename TEXT NOT NULL,
                original_filename TEXT NOT NULL,
                file_type TEXT,
                comment TEXT,
                uploaded_at TIMESTAMP DEFAULT NOW(),
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
        ''')
        
        # Quick Shares Table (Send-Anywhere style)
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS quick_shares (
                id SERIAL PRIMARY KEY,
                share_key TEXT UNIQUE NOT NULL,
                filename TEXT NOT NULL,
                original_filename TEXT NOT NULL,
                file_type TEXT,
                uploaded_at TIMESTAMP DEFAULT NOW()
            )
        ''')
        
        # Promotions Table (Only one row expected for simplicity)
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS promotions (
                id SERIAL PRIMARY KEY,
                image_url TEXT NOT NULL,
                link_url TEXT NOT NULL
            )
        ''')
        
        # Insert a default promotion if empty
        cursor.execute("SELECT COUNT(*) AS cnt FROM promotions")
        if cursor.fetchone()['cnt'] == 0:
            cursor.execute('''
                INSERT INTO promotions (image_url, link_url) 
                VALUES ('https://via.placeholder.com/600x150?text=Your+Ad+Here', 'https://example.com')
            ''')

        conn.commit()
        conn.close()
        print("Database initialized successfully.")
    except Exception as e:
        print("[DB Init Error]:", e)

if __name__ == '__main__':
    init_db()

