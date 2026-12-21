FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && pip install --no-cache-dir gunicorn

COPY . .


ENV PORT=5000
EXPOSE 5000

ENV FLASK_APP="src.app:create_app()"

CMD ["sh", "-c", "flask db upgrade && python seed_menu.py && python seed_users.py && gunicorn --bind 0.0.0.0:${PORT:-5000} 'src.app:create_app()'"]
