"""Simple load test with Locust: many customers browsing the menu at once,
some of them logging in and placing an order.

IMPORTANT: run it against your LOCAL server, not the live Render site.
The free Render plan is small, and a load test on it looks like an attack.

1. Start the API locally (terminal 1):
       flask --app "src.app:create_app()" db upgrade
       python seed_menu.py
       flask --app "src.app:create_app()" run
2. Run the load test (terminal 2) - 20 users for 30 seconds:
       locust -f load_tests/locustfile.py --host http://127.0.0.1:5000 --headless -u 20 -r 5 -t 30s
   Or without --headless and open http://localhost:8089 to see live charts.

What to look at in the summary table:
- "# Fails" should be 0.
- The 95% column (milliseconds) should stay low, e.g. under 500 ms for the menu.
"""
import random
import uuid

from locust import HttpUser, between, task


class Browser(HttpUser):
    """A visitor who only looks at the menu (most real traffic)."""

    weight = 4
    wait_time = between(1, 3)

    @task(3)
    def view_menu(self):
        self.client.get("/api/menu/dishes")

    @task(1)
    def view_categories(self):
        self.client.get("/api/menu/categories")

    @task(1)
    def search_menu(self):
        self.client.get("/api/menu/dishes?search=a", name="/api/menu/dishes?search=")

    @task(1)
    def health(self):
        self.client.get("/health")


class Customer(HttpUser):
    """A visitor who registers, logs in, orders and checks their orders."""

    weight = 1
    wait_time = between(2, 5)

    def on_start(self):
        email = f"load-{uuid.uuid4().hex[:10]}@example.com"
        password = "Password123"
        self.client.post(
            "/api/auth/register",
            json={"name": "Load Test", "email": email, "password": password},
        )
        response = self.client.post(
            "/api/auth/login", json={"email": email, "password": password}
        )
        token = response.json().get("access_token", "")
        self.headers = {"Authorization": f"Bearer {token}"}
        self.dish_ids = [d["id"] for d in self.client.get("/api/menu/dishes").json()]

    @task(2)
    def place_order(self):
        if not self.dish_ids:
            return
        items = [
            {"dish_id": dish_id, "quantity": random.randint(1, 3)}
            for dish_id in random.sample(self.dish_ids, k=min(2, len(self.dish_ids)))
        ]
        with self.client.post(
            "/api/orders/",
            json={"items": items, "order_type": random.choice(["pickup", "delivery"])},
            headers=self.headers,
            catch_response=True,
        ) as response:
            if response.status_code != 201:
                response.failure(f"Order failed: {response.status_code} {response.text[:100]}")

    @task(1)
    def my_orders(self):
        self.client.get("/api/orders/", headers=self.headers)
