
from flask import Flask, jsonify
from dotenv import load_dotenv

from src.config import Config
from src.extensions import db, migrate, bcrypt, jwt
from src import models

def create_app():
    load_dotenv()

    app = Flask(__name__)
    app.config.from_object(Config)

    db.init_app(app)
    migrate.init_app(app, db)
    bcrypt.init_app(app)
    jwt.init_app(app)

    @app.route("/", methods=["GET"])
    def home():
        return jsonify({
            "message": "Welcome to Saborê API!",
            "status": "running"
        }), 200

    @app.route("/health", methods=["GET"])
    def health():
        return jsonify({
            "status": "healthy"
        }), 200

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(debug=True)
