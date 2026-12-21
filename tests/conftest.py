"""Shared pytest fixtures for the Restaurant Management System API.

Every test gets a fresh in-memory SQLite database, so tests never touch
comida.db and never depend on each other.
"""
import os

# These must be set before the app (and src.config) is imported,
# because Config reads the environment at import time.
os.environ["DATABASE_URL"] = "sqlite://"
os.environ["SECRET_KEY"] = "test-secret-key"
os.environ["JWT_SECRET_KEY"] = "test-jwt-secret-key-that-is-long-enough-for-hs256"

from decimal import Decimal  # noqa: E402

import pytest  # noqa: E402

from src.app import create_app  # noqa: E402
from src.extensions import bcrypt, db  # noqa: E402
from src.models.category import Category  # noqa: E402
from src.models.dish import Dish  # noqa: E402
from src.models.user import User  # noqa: E402

PASSWORD = "Password123"


@pytest.fixture
def app():
    app = create_app()
    app.config.update(TESTING=True)
    # Cheap password hashing keeps the suite fast; real cost is unchanged in prod.
    bcrypt._log_rounds = 4

    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()
        db.engine.dispose()


@pytest.fixture
def client(app):
    return app.test_client()


def _create_user(name, email, role="customer", password=PASSWORD):
    user = User(name=name, email=email, role=role)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()
    return user


def _token_for(client, email, password=PASSWORD):
    response = client.post(
        "/api/auth/login", json={"email": email, "password": password}
    )
    assert response.status_code == 200, response.json
    return response.json["access_token"]


def _auth(token):
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def customer(app):
    return _create_user("Customer One", "customer@example.com")


@pytest.fixture
def other_customer(app):
    return _create_user("Customer Two", "customer2@example.com")


@pytest.fixture
def staff(app):
    return _create_user("Staff Member", "staff@example.com", role="staff")


@pytest.fixture
def admin(app):
    return _create_user("Admin User", "admin@example.com", role="admin")


@pytest.fixture
def customer_headers(client, customer):
    return _auth(_token_for(client, customer.email))


@pytest.fixture
def other_customer_headers(client, other_customer):
    return _auth(_token_for(client, other_customer.email))


@pytest.fixture
def staff_headers(client, staff):
    return _auth(_token_for(client, staff.email))


@pytest.fixture
def admin_headers(client, admin):
    return _auth(_token_for(client, admin.email))


@pytest.fixture
def menu(app):
    """A small menu: two categories, three available dishes, one hidden."""
    mains = Category(name="Mains", description="Main dishes")
    drinks = Category(name="Drinks")
    db.session.add_all([mains, drinks])
    db.session.flush()

    feijoada = Dish(name="Feijoada", price=Decimal("54.00"), category_id=mains.id)
    picanha = Dish(name="Picanha na Chapa", price=Decimal("79.00"), category_id=mains.id)
    caipirinha = Dish(name="Caipirinha", price=Decimal("30.00"), category_id=drinks.id)
    hidden = Dish(
        name="Secret Special",
        price=Decimal("99.00"),
        category_id=mains.id,
        is_available=False,
    )
    db.session.add_all([feijoada, picanha, caipirinha, hidden])
    db.session.commit()

    return {
        "mains": mains,
        "drinks": drinks,
        "feijoada": feijoada,
        "picanha": picanha,
        "caipirinha": caipirinha,
        "hidden": hidden,
    }
