"""Smoke tests for the LIVE deployment on Render.

These tests call the real website over the internet, so they are NOT part of
the normal `pytest` run (which only looks in tests/). Run them after every
deploy and after every rollback:

    pytest smoke_tests -v

To test another URL (for example a local server):

    set BASE_URL=http://127.0.0.1:5000        (Windows CMD)
    $env:BASE_URL="http://127.0.0.1:5000"     (Windows PowerShell)
    export BASE_URL=http://127.0.0.1:5000     (Mac / Linux)

The tests only READ data (plus one failed login), so they never change the
live database.
"""
import json
import os
import urllib.error
import urllib.request

import pytest

BASE_URL = os.getenv(
    "BASE_URL", "https://restaurant-management-system-v4si.onrender.com"
).rstrip("/")

# Render's free plan "sleeps" after inactivity; the first request can take ~1 min.
TIMEOUT = int(os.getenv("SMOKE_TIMEOUT", "90"))


def call(path, method="GET", body=None):
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(
        BASE_URL + path,
        data=data,
        method=method,
        headers={"Content-Type": "application/json"} if data else {},
    )
    try:
        with urllib.request.urlopen(request, timeout=TIMEOUT) as response:
            return response.status, json.loads(response.read() or b"null")
    except urllib.error.HTTPError as error:
        return error.code, json.loads(error.read() or b"null")


@pytest.fixture(scope="session", autouse=True)
def wake_up_server():
    """First call wakes the server up if Render put it to sleep."""
    call("/health")


def test_health_endpoint_is_up():
    status, body = call("/health")

    assert status == 200
    assert body == {"status": "healthy"}


def test_home_endpoint():
    status, body = call("/")

    assert status == 200
    assert body["status"] == "running"


def test_menu_categories_load():
    status, body = call("/api/menu/categories")

    assert status == 200
    assert isinstance(body, list)
    assert len(body) > 0, "No categories - did the seed script run on startup?"


def test_menu_dishes_load_from_database():
    status, body = call("/api/menu/dishes")

    assert status == 200
    assert len(body) > 0, "No dishes - did the seed script run on startup?"
    first = body[0]
    for field in ["id", "name", "price", "category"]:
        assert field in first


def test_unknown_dish_returns_404():
    status, _ = call("/api/menu/dishes/999999")

    assert status == 404


def test_login_rejects_wrong_password():
    status, body = call(
        "/api/auth/login",
        method="POST",
        body={"email": "smoke-test@example.com", "password": "wrong-password"},
    )

    assert status == 401
    assert "error" in body


def test_protected_route_requires_token():
    status, _ = call("/api/orders/")

    assert status == 401
