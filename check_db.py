from src.app import create_app
from src.extensions import db
from sqlalchemy import inspect

app = create_app()

with app.app_context():
    print("DB URI:", app.config["SQLALCHEMY_DATABASE_URI"])
    print("Engine URL:", db.engine.url)
    print("Tables:", inspect(db.engine).get_table_names())