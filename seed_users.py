import os
from src.app import create_app
from src.extensions import db
from src.models.user import User

app = create_app()

TEST_USERS = [
    ("Admin User", "admin@sabore.test", os.environ.get("SEED_ADMIN_PASSWORD"), "admin"),
    ("Staff User", "staff@sabore.test", os.environ.get("SEED_STAFF_PASSWORD"), "staff"),
    ("Customer User", "customer@sabore.test", os.environ.get("SEED_CUSTOMER_PASSWORD"), "customer"),
]

with app.app_context():
    updated = 0
    for name, email, password, role in TEST_USERS:
        if not password:
            continue
        user = User.query.filter_by(email=email).first()
        if not user:
            user = User(name=name, email=email, role=role)
            db.session.add(user)
        user.set_password(password)
        updated += 1
    db.session.commit()
    print(f"Seeded/updated {updated} test user(s).")
