"""Browser (end-to-end) tests for the website pages: index.html, orders.html
and admin.html.

How it works:
- A real Flask API server is started on this computer with a temporary
  SQLite database (it never touches the live database).
- The HTML/JS/CSS files are served by a small local web server.
- The JavaScript files call the LIVE Render URL. Playwright catches those
  requests in the browser and sends them to the local Flask server instead.
- Every other outside request (Google Fonts, WhatsApp, ...) is blocked, so
  the tests work offline and never change anything on the real site.

Run:  pytest e2e_tests -v            (add --headed to watch the browser)
"""
import functools
import http.server
import os
import tempfile
import threading
from decimal import Decimal
from pathlib import Path

# Must be set before src is imported (Config reads the environment on import).
_DB_FILE = Path(tempfile.gettempdir()) / "rms_e2e_test.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_DB_FILE.as_posix()}"
os.environ["JWT_SECRET_KEY"] = "e2e-jwt-secret-key-that-is-long-enough-for-hs256"

import pytest  # noqa: E402
from werkzeug.serving import make_server  # noqa: E402

from src.app import create_app  # noqa: E402
from src.extensions import bcrypt, db  # noqa: E402
from src.models.category import Category  # noqa: E402
from src.models.dish import Dish  # noqa: E402
from src.models.user import User  # noqa: E402

LIVE_API = "https://restaurant-management-system-v4si.onrender.com"
ROOT = Path(__file__).resolve().parent.parent
PASSWORD = "Password123"


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def _start_thread(server):
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server


@pytest.fixture(scope="session")
def flask_app():
    app = create_app()
    app.config.update(TESTING=True)
    bcrypt._log_rounds = 4
    return app


@pytest.fixture(scope="session")
def api_url(flask_app):
    server = _start_thread(make_server("127.0.0.1", 0, flask_app, threaded=True))
    yield f"http://127.0.0.1:{server.server_port}"
    server.shutdown()


@pytest.fixture(scope="session")
def site_url():
    handler = functools.partial(_QuietHandler, directory=str(ROOT))
    server = _start_thread(http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler))
    yield f"http://127.0.0.1:{server.server_port}"
    server.shutdown()


@pytest.fixture(autouse=True)
def data(flask_app):
    """Fresh database for every test: 4 categories, 5 dishes, 3 users."""
    with flask_app.app_context():
        db.drop_all()
        db.create_all()

        cats = {name: Category(name=name) for name in ["Mains", "Snacks", "Desserts", "Drinks"]}
        db.session.add_all(cats.values())
        db.session.flush()

        dishes = [
            Dish(name="Feijoada", description="Black beans and pork", price=Decimal("54.00"), category_id=cats["Mains"].id),
            Dish(name="Coxinha (6)", description="Chicken croquettes", price=Decimal("28.00"), category_id=cats["Snacks"].id),
            Dish(name="Pudim de Leite", description="Flan", price=Decimal("20.00"), category_id=cats["Desserts"].id),
            Dish(name="Caipirinha", description="Lime and cachaça", price=Decimal("30.00"), category_id=cats["Drinks"].id),
            Dish(name="Sold Out Special", description="Hidden", price=Decimal("99.00"), category_id=cats["Mains"].id, is_available=False),
        ]
        db.session.add_all(dishes)

        for name, email, role in [
            ("Carla Customer", "customer@example.com", "customer"),
            ("Sam Staff", "staff@example.com", "staff"),
            ("Ana Admin", "admin@example.com", "admin"),
        ]:
            user = User(name=name, email=email, role=role)
            user.set_password(PASSWORD)
            db.session.add(user)

        db.session.commit()
        yield
        db.session.remove()


@pytest.fixture
def api(flask_app):
    """A test client for checking the database through the API."""
    return flask_app.test_client()


@pytest.fixture
def token_for(api):
    def _token(email):
        response = api.post("/api/auth/login", json={"email": email, "password": PASSWORD})
        return response.json["access_token"]
    return _token


@pytest.fixture
def page(page, api_url):
    """Playwright page whose calls to the live API go to the local test server."""

    def to_local_api(route):
        url = route.request.url.replace(LIVE_API, api_url, 1)
        response = route.fetch(url=url)
        route.fulfill(response=response)

    def block_outside(route):
        route.abort()

    page.route(f"{LIVE_API}/**", to_local_api)
    page.route("http*://*/**", lambda route: (
        route.fallback() if route.request.url.startswith(("http://127.0.0.1", LIVE_API))
        else block_outside(route)
    ))
    page.set_default_timeout(10_000)
    return page


@pytest.fixture
def login_as(page, token_for):
    """Put a login token in localStorage, like the site does after logging in."""
    def _login(email):
        token = token_for(email)
        page.add_init_script(
            f"window.localStorage.setItem('comida-access-token', '{token}');"
        )
    return _login
