from src.app import create_app
from src.extensions import db
from src.models.user import User

app = create_app()

TEST_USERS = [
    ("Admin User", "admin@sabore.test", "Admin123!", "admin"),
    ("Staff User", "staff@sabore.test", "Staff123!", "staff"),
    ("Customer User", "customer@sabore.test", "Customer123!", "customer"),
]

with app.app_context():
    created = 0
    for name, email, password, role in TEST_USERS:
        if not User.query.filter_by(email=email).first():
            user = User(name=name, email=email, role=role)
            user.set_password(password)
            db.session.add(user)
            created += 1
    db.session.commit()
    print(f"Seeded {created} test user(s).")
