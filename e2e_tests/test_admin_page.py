"""Browser tests for the admin dashboard (admin.html + admin.js)."""
import pytest
from playwright.sync_api import expect


@pytest.fixture
def accept_dialogs(page):
    """admin.js asks "Are you sure?" with window.confirm - click OK."""
    page.on("dialog", lambda dialog: dialog.accept())


def open_admin(page, site_url):
    page.goto(f"{site_url}/admin.html")


def test_guest_is_blocked(page, site_url):
    open_admin(page, site_url)

    expect(page.locator("#accessScreen")).to_be_visible()
    expect(page.locator("#adminApp")).to_be_hidden()


def test_customer_is_blocked(page, site_url, login_as):
    login_as("customer@example.com")
    open_admin(page, site_url)

    expect(page.locator("#accessMessage")).to_contain_text("Access denied")
    expect(page.locator("#adminApp")).to_be_hidden()


def test_admin_dashboard_shows_counts(page, site_url, login_as):
    login_as("admin@example.com")
    open_admin(page, site_url)

    expect(page.locator("#adminApp")).to_be_visible()
    expect(page.locator("#adminRole")).to_have_text("admin")
    expect(page.locator("#dishCount")).to_have_text("5")
    expect(page.locator("#availableCount")).to_have_text("4")


def test_staff_sees_orders_but_not_menu_management(page, site_url, login_as):
    login_as("staff@example.com")
    open_admin(page, site_url)

    expect(page.locator("#adminRole")).to_have_text("staff")
    expect(page.locator('.nav-btn[data-page="orders"]')).to_be_visible()
    expect(page.locator('.nav-btn[data-page="dishes"]')).to_be_hidden()


def test_admin_adds_dish_and_it_appears_on_menu(page, site_url, login_as, api):
    login_as("admin@example.com")
    open_admin(page, site_url)
    page.locator('.nav-btn[data-page="dishes"]').click()
    page.locator("#addDishBtn").click()

    page.locator("#dishName").fill("Pão de Queijo")
    page.locator("#dishDescription").fill("Cheese bread")
    page.locator("#dishPrice").fill("22")
    page.locator("#dishCategory").select_option(label="Snacks")
    page.locator("#dishForm button[type=submit]").click()

    expect(page.locator("#dishModal")).to_be_hidden()
    expect(page.locator("#dishTable")).to_contain_text("Pão de Queijo")
    public_menu = [d["name"] for d in api.get("/api/menu/dishes").json]
    assert "Pão de Queijo" in public_menu


def test_dish_form_rejects_bad_price(page, site_url, login_as, api):
    login_as("admin@example.com")
    open_admin(page, site_url)
    page.locator('.nav-btn[data-page="dishes"]').click()
    page.locator("#addDishBtn").click()

    page.locator("#dishName").fill("Free Food")
    page.locator("#dishPrice").fill("0")
    page.locator("#dishCategory").select_option(label="Snacks")
    page.locator("#dishForm button[type=submit]").click()

    expect(page.locator("#dishModal")).to_be_visible()
    assert "Free Food" not in [d["name"] for d in api.get("/api/menu/dishes").json]


def test_admin_hides_dish_from_menu(page, site_url, login_as, api, accept_dialogs):
    login_as("admin@example.com")
    open_admin(page, site_url)
    page.locator('.nav-btn[data-page="dishes"]').click()

    row = page.locator("#dishTable tr", has_text="Caipirinha")
    row.locator('button[data-action="toggle"]').click()

    expect(row).to_contain_text("Unavailable")
    assert "Caipirinha" not in [d["name"] for d in api.get("/api/menu/dishes").json]


def test_admin_adds_category(page, site_url, login_as, api):
    login_as("admin@example.com")
    open_admin(page, site_url)
    page.locator('.nav-btn[data-page="categories"]').click()
    page.locator("#addCategoryBtn").click()

    page.locator("#categoryName").fill("Soups")
    page.locator("#categoryForm button[type=submit]").click()

    expect(page.locator("#categoryTable")).to_contain_text("Soups")
    assert "Soups" in [c["name"] for c in api.get("/api/menu/categories").json]


def test_staff_moves_order_through_kitchen(page, site_url, login_as, api, token_for):
    token = token_for("customer@example.com")
    order_id = api.post(
        "/api/orders/",
        json={"items": [{"dish_id": 1, "quantity": 1}], "order_type": "pickup"},
        headers={"Authorization": f"Bearer {token}"},
    ).json["order"]["id"]

    login_as("staff@example.com")
    open_admin(page, site_url)
    page.locator('.nav-btn[data-page="orders"]').click()

    for status in ["confirmed", "preparing", "ready", "completed"]:
        page.locator(f'button[data-order-id="{order_id}"][data-status="{status}"]').click()
        expect(page.locator("#orderList .order-card", has_text=f"Order #{order_id}")).to_contain_text(status)

    order = api.get(f"/api/orders/{order_id}", headers={"Authorization": f"Bearer {token}"}).json["order"]
    assert order["status"] == "completed"
