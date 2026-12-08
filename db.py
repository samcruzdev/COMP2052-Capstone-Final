import os

from onlymaps import connect

db = connect(os.environ.get("DATABASE_URL", "sqlite:///app.db"), pooling=True)
db.open()
db.exec("""
    CREATE TABLE IF NOT EXISTS books (
        id INTEGER PRIMARY KEY,
        title TEXT NOT NULL,
        author TEXT NOT NULL,
        quantity INTEGER NOT NULL CHECK (quantity >= 0)
    )
""")
