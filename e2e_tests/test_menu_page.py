"""Browser tests for the main website (index.html + script.js)."""
import re

from playwright.sync_api import expect


def open_home(page, site_url):
    page.goto(f"{site_url}/index.html")
    expect(page.locator("#grid .card")).to_have_count(4)


def test_menu_shows_dishes_from_api(page, site_url):
    open_home(page, site_url)

    names = page.locator("#grid .card h3").all_inner_texts()
    assert "Feijoada" in names
    assert "Sold Out Special" not in names  # unavailable dishes are hidden


def test_category_tabs_filter_the_menu(page, site_url):
    open_home(page, site_url)

    expect(page.locator("#tabs .tab")).to_have_count(5)  # All + 4 categories
    page.locator('#tabs .tab[data-c="Drinks"]').click()

    expect(page.locator("#grid .card")).to_have_count(1)
    expect(page.locator("#grid .card h3")).to_have_text("Caipirinha")

    page.locator('#tabs .tab[data-c="All"]').click()
    expect(page.locator("#grid .card")).to_have_count(4)


def test_add_to_cart_updates_count_and_total(page, site_url):
    open_home(page, site_url)

    card = page.locator("#grid .card", has_text="Feijoada")
    card.locator("button.add").click()
    card.locator("button.add").click()
    page.locator("#grid .card", has_text="Caipirinha").locator("button.add").click()

    expect(page.locator("#count")).to_have_text("3")
    expect(page.locator("#total")).to_contain_text("138")  # 2 x 54 + 30


def test_cart_plus_and_minus_buttons(page, site_url):
    open_home(page, site_url)
    page.locator("#grid .card", has_text="Feijoada").locator("button.add").click()
    page.locator("#open").click()

    page.locator("#items [data-p]").click()
    expect(page.locator("#count")).to_have_text("2")

    page.locator("#items [data-m]").click()
    page.locator("#items [data-m]").click()
    expect(page.locator("#count")).to_have_text("0")
    expect(page.locator("#items .empty")).to_be_visible()
    expect(page.locator("#checkout")).to_be_disabled()


def test_checkout_asks_guest_to_log_in(page, site_url, api):
    open_home(page, site_url)
    page.locator("#grid .card", has_text="Feijoada").locator("button.add").click()
    page.locator("#open").click()

    page.locator("#checkout").click()

    expect(page.locator("#authModal")).to_be_visible()
    expect(page.locator("#loginForm")).to_be_visible()
    expect(page.locator("#authMessage")).not_to_be_empty()


def test_register_from_the_website(page, site_url, api):
    open_home(page, site_url)
    page.locator("#authOpen").click()
    page.locator("#showRegister").click()

    page.locator("#registerName").fill("New Person")
    page.locator("#registerEmail").fill("new@example.com")
    page.locator("#registerPassword").fill("Password123")
    page.locator("#registerSubmit").click()

    # After registering, the site asks the new user to log in.
    expect(page.locator("#authMessage")).to_contain_text("Account created")
    expect(page.locator("#loginEmail")).to_have_value("new@example.com")
    login = api.post("/api/auth/login", json={"email": "new@example.com", "password": "Password123"})
    assert login.status_code == 200


def test_login_with_wrong_password_shows_error(page, site_url):
    open_home(page, site_url)
    page.locator("#authOpen").click()

    page.locator("#loginEmail").fill("customer@example.com")
    page.locator("#loginPassword").fill("WrongPassword")
    page.locator("#loginSubmit").click()

    expect(page.locator("#authMessage")).not_to_be_empty()
    expect(page.locator("#ordersOpen")).to_be_hidden()


def test_logged_in_customer_places_an_order(page, site_url, api, token_for):
    open_home(page, site_url)
    page.locator("#authOpen").click()
    page.locator("#loginEmail").fill("customer@example.com")
    page.locator("#loginPassword").fill("Password123")
    page.locator("#loginSubmit").click()
    expect(page.locator("#ordersOpen")).to_be_visible()
    if page.locator("#authModal").is_visible():
        page.keyboard.press("Escape")

    page.locator("#grid .card", has_text="Feijoada").locator("button.add").click()
    page.locator("#grid .card", has_text="Feijoada").locator("button.add").click()
    page.locator("#open").click()

    with page.expect_request(re.compile(r".*/api/orders/$")):
        page.locator("#checkout").click()

    headers = {"Authorization": f"Bearer {token_for('customer@example.com')}"}
    def saved_orders():
        return api.get("/api/orders/", headers=headers).json["orders"]

    expect_poll(saved_orders, lambda orders: len(orders) == 1)
    order = saved_orders()[0]
    assert order["total_price"] == 108.0
    assert order["order_type"] == "pickup"
    assert order["items"][0]["quantity"] == 2


def test_admin_button_only_for_admin_and_staff(page, site_url, login_as):
    login_as("admin@example.com")
    open_home(page, site_url)

    expect(page.locator("#adminOpen")).to_be_visible()


def test_customer_does_not_see_admin_button(page, site_url, login_as):
    login_as("customer@example.com")
    open_home(page, site_url)

    expect(page.locator("#ordersOpen")).to_be_visible()
    expect(page.locator("#adminOpen")).to_be_hidden()


def expect_poll(get, check, timeout=5.0):
    import time
    end = time.time() + timeout
    while time.time() < end:
        if check(get()):
            return
        time.sleep(0.1)
    assert check(get())
