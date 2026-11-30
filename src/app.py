from flask import Flask, jsonify


def create_app():
    app = Flask(__name__)

    @app.route("/", methods=["GET"])
    def home():
        return jsonify({
            "message": "Welcome to DineFlow API!",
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