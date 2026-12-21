"""Tests for /api/auth: register, login and the current-user endpoint."""
import pytest

from src.models.user import User

REGISTER_URL = "/api/auth/register"
LOGIN_URL = "/api/auth/login"
ME_URL = "/api/auth/me"


def register(client, **overrides):
    payload = {
        "name": "Jane Doe",
        "email": "jane@example.com",
        "password": "Password123",
    }
    payload.update(overrides)
    return client.post(REGISTER_URL, json=payload)


# ---------- register ----------

def test_register_creates_customer(client):
    response = register(client)

    assert response.status_code == 201
    user = response.json["user"]
    assert user["name"] == "Jane Doe"
    assert user["email"] == "jane@example.com"
    assert user["role"] == "customer"
    assert "password" not in user and "password_hash" not in user


def test_register_stores_hashed_password(client):
    register(client)

    user = User.query.filter_by(email="jane@example.com").one()
    assert user.password_hash != "Password123"
    assert user.check_password("Password123")


def test_register_normalises_email(client):
    response = register(client, email="  Jane@Example.COM ")

    assert response.status_code == 201
    assert response.json["user"]["email"] == "jane@example.com"


def test_register_cannot_choose_role(client):
    response = register(client, role="admin")

    assert response.status_code == 201
    assert response.json["user"]["role"] == "customer"


def test_register_duplicate_email_returns_409(client):
    register(client)
    response = register(client, email="JANE@example.com")

    assert response.status_code == 409
    assert response.json["error"] == "Email already registered"


@pytest.mark.parametrize("missing", ["name", "email", "password"])
def test_register_missing_field_returns_400(client, missing):
    response = register(client, **{missing: ""})

    assert response.status_code == 400
    assert response.json["error"] == "All fields are required"


def test_register_short_password_returns_400(client):
    response = register(client, password="short")

    assert response.status_code == 400
    assert "at least 8" in response.json["error"]


def test_register_empty_body_returns_400(client):
    response = client.post(REGISTER_URL, json={})

    assert response.status_code == 400


# Bug #1 (fixed): non-text values used to crash the server with 500.
@pytest.mark.parametrize("field", ["name", "email", "password"])
def test_register_non_string_field_returns_400(client, field):
    response = register(client, **{field: 12345678})

    assert response.status_code == 400
    assert "must be text" in response.json["error"]


@pytest.mark.parametrize("field", ["email", "password"])
def test_login_non_string_field_returns_400(client, customer, field):
    payload = {"email": customer.email, "password": "Password123"}
    payload[field] = 12345678

    response = client.post(LOGIN_URL, json=payload)

    assert response.status_code == 400


@pytest.mark.xfail(strict=True, reason="BUG #3: register strips spaces from the password but login does not, so the user can't log in")
def test_password_with_spaces_can_log_in(client):
    register(client, password="  Password123  ")

    response = client.post(
        LOGIN_URL, json={"email": "jane@example.com", "password": "  Password123  "}
    )

    assert response.status_code == 200


# ---------- login ----------

def test_login_returns_token(client, customer):
    response = client.post(
        LOGIN_URL, json={"email": customer.email, "password": "Password123"}
    )

    assert response.status_code == 200
    assert response.json["access_token"]
    assert response.json["user"]["email"] == customer.email


def test_login_is_case_insensitive_on_email(client, customer):
    response = client.post(
        LOGIN_URL, json={"email": "CUSTOMER@example.com", "password": "Password123"}
    )

    assert response.status_code == 200


def test_login_wrong_password_returns_401(client, customer):
    response = client.post(
        LOGIN_URL, json={"email": customer.email, "password": "WrongPassword"}
    )

    assert response.status_code == 401
    assert response.json["error"] == "Invalid email or password"


def test_login_unknown_email_returns_same_401(client):
    response = client.post(
        LOGIN_URL, json={"email": "nobody@example.com", "password": "Password123"}
    )

    # Same message as a wrong password, so attackers can't tell which emails exist.
    assert response.status_code == 401
    assert response.json["error"] == "Invalid email or password"


def test_login_missing_fields_returns_400(client):
    response = client.post(LOGIN_URL, json={"email": "", "password": ""})

    assert response.status_code == 400


# ---------- /me ----------

def test_me_returns_current_user(client, customer, customer_headers):
    response = client.get(ME_URL, headers=customer_headers)

    assert response.status_code == 200
    assert response.json["email"] == customer.email
    assert response.json["role"] == "customer"


def test_me_without_token_returns_401(client):
    response = client.get(ME_URL)

    assert response.status_code == 401


def test_me_with_garbage_token_is_rejected(client):
    response = client.get(ME_URL, headers={"Authorization": "Bearer not-a-real-token"})

    assert response.status_code in (401, 422)


def test_full_register_login_me_flow(client):
    register(client)
    login = client.post(
        LOGIN_URL, json={"email": "jane@example.com", "password": "Password123"}
    )
    token = login.json["access_token"]

    me = client.get(ME_URL, headers={"Authorization": f"Bearer {token}"})

    assert me.status_code == 200
    assert me.json["name"] == "Jane Doe"
