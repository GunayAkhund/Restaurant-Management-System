"""Browser tests for the customer's "My Orders" page (orders.html + orders.js)."""
from playwright.sync_api import expect


def place_order(api, token, dish_id=1, quantity=1, order_type="pickup"):
    response = api.post(
        "/api/orders/",
        json={"items": [{"dish_id": dish_id, "quantity": quantity}], "order_type": order_type},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert response.status_code == 201
    return response.json["order"]["id"]


def test_guest_sees_login_screen(page, site_url):
    page.goto(f"{site_url}/orders.html")

    expect(page.locator("#accessScreen")).to_be_visible()
    expect(page.locator("#ordersPage")).to_be_hidden()
    expect(page.locator("#loginLink")).to_be_visible()


def test_customer_with_no_orders_sees_empty_state(page, site_url, login_as):
    login_as("customer@example.com")
    page.goto(f"{site_url}/orders.html")

    expect(page.locator("#customerName")).to_contain_text("Carla Customer")
    expect(page.locator("#emptyState")).to_be_visible()
    expect(page.locator("#totalOrders")).to_have_text("0")


def test_customer_sees_own_orders_only(page, site_url, login_as, api, token_for):
    place_order(api, token_for("customer@example.com"), dish_id=1, quantity=2)
    place_order(api, token_for("customer@example.com"), dish_id=4, order_type="delivery")
    place_order(api, token_for("staff@example.com"), dish_id=2)  # someone else's

    login_as("customer@example.com")
    page.goto(f"{site_url}/orders.html")

    expect(page.locator("#orderList .order-card")).to_have_count(2)
    expect(page.locator("#totalOrders")).to_have_text("2")
    expect(page.locator("#orderList")).to_contain_text("Feijoada")
    expect(page.locator("#orderList")).not_to_contain_text("Coxinha")


def test_customer_cancels_pending_order(page, site_url, login_as, api, token_for):
    token = token_for("customer@example.com")
    order_id = place_order(api, token)

    login_as("customer@example.com")
    page.goto(f"{site_url}/orders.html")
    page.locator(f'[data-cancel-id="{order_id}"]').click()
    expect(page.locator("#cancelModal")).to_be_visible()
    page.locator("#confirmCancelBtn").click()

    expect(page.locator("#cancelledOrders")).to_have_text("1")
    expect(page.locator(f'[data-cancel-id="{order_id}"]')).to_have_count(0)
    order = api.get(f"/api/orders/{order_id}", headers={"Authorization": f"Bearer {token}"}).json["order"]
    assert order["status"] == "cancelled"


def test_keep_order_button_does_not_cancel(page, site_url, login_as, api, token_for):
    token = token_for("customer@example.com")
    order_id = place_order(api, token)

    login_as("customer@example.com")
    page.goto(f"{site_url}/orders.html")
    page.locator(f'[data-cancel-id="{order_id}"]').click()
    page.locator("#keepOrderBtn").click()

    expect(page.locator("#cancelModal")).to_be_hidden()
    order = api.get(f"/api/orders/{order_id}", headers={"Authorization": f"Bearer {token}"}).json["order"]
    assert order["status"] == "pending"
