"""Tests for /api/orders: placing, viewing, cancelling and managing orders."""
import pytest

ORDERS_URL = "/api/orders/"


def place_order(client, headers, items, order_type="pickup"):
    return client.post(
        ORDERS_URL, json={"items": items, "order_type": order_type}, headers=headers
    )


# ---------- placing orders ----------

def test_place_order_calculates_total(client, customer_headers, menu):
    response = place_order(
        client,
        customer_headers,
        [
            {"dish_id": menu["feijoada"].id, "quantity": 2},
            {"dish_id": menu["caipirinha"].id, "quantity": 1},
        ],
        order_type="delivery",
    )

    assert response.status_code == 201
    order = response.json["order"]
    assert order["status"] == "pending"
    assert order["order_type"] == "delivery"
    assert order["total_price"] == 54.0 * 2 + 30.0
    assert order["items"][0]["subtotal"] == 108.0
    assert order["items"][0]["dish_name"] == "Feijoada"


def test_order_type_is_case_insensitive(client, customer_headers, menu):
    response = place_order(
        client, customer_headers, [{"dish_id": menu["feijoada"].id, "quantity": 1}], " PICKUP "
    )

    assert response.status_code == 201
    assert response.json["order"]["order_type"] == "pickup"


def test_order_price_is_locked_at_time_of_order(client, customer_headers, admin_headers, menu):
    dish_id = menu["feijoada"].id
    order_id = place_order(
        client, customer_headers, [{"dish_id": dish_id, "quantity": 1}]
    ).json["order"]["id"]

    client.put(f"/api/admin/dishes/{dish_id}", json={"price": "99.00"}, headers=admin_headers)

    order = client.get(f"{ORDERS_URL}{order_id}", headers=customer_headers).json["order"]
    assert order["total_price"] == 54.0
    assert order["items"][0]["unit_price"] == 54.0


def test_place_order_requires_login(client, menu):
    response = client.post(
        ORDERS_URL, json={"items": [{"dish_id": 1, "quantity": 1}], "order_type": "pickup"}
    )

    assert response.status_code == 401


@pytest.mark.parametrize("items", [[], None, "feijoada", {"dish_id": 1}])
def test_place_order_rejects_bad_items(client, customer_headers, menu, items):
    response = place_order(client, customer_headers, items)

    assert response.status_code == 400


def test_place_order_rejects_bad_order_type(client, customer_headers, menu):
    response = place_order(
        client, customer_headers, [{"dish_id": menu["feijoada"].id, "quantity": 1}], "dine-in"
    )

    assert response.status_code == 400


@pytest.mark.parametrize("quantity", [0, -1, 1.5, "2", True, None])
def test_place_order_rejects_bad_quantity(client, customer_headers, menu, quantity):
    response = place_order(
        client, customer_headers, [{"dish_id": menu["feijoada"].id, "quantity": quantity}]
    )

    assert response.status_code == 400


def test_place_order_rejects_unknown_dish(client, customer_headers, menu):
    response = place_order(client, customer_headers, [{"dish_id": 9999, "quantity": 1}])

    assert response.status_code == 400


def test_place_order_rejects_unavailable_dish(client, customer_headers, menu):
    response = place_order(
        client, customer_headers, [{"dish_id": menu["hidden"].id, "quantity": 1}]
    )

    assert response.status_code == 400
    assert "not available" in response.json["error"]


def test_failed_order_is_not_saved(client, customer_headers, menu):
    place_order(
        client,
        customer_headers,
        [
            {"dish_id": menu["feijoada"].id, "quantity": 1},
            {"dish_id": 9999, "quantity": 1},
        ],
    )

    response = client.get(ORDERS_URL, headers=customer_headers)
    assert response.json["orders"] == []


# Bug #2 (fixed): a number as order_type used to crash the server with 500.
@pytest.mark.parametrize("order_type", [1, None, ["pickup"]])
def test_place_order_non_string_order_type_returns_400(client, customer_headers, menu, order_type):
    response = place_order(
        client, customer_headers, [{"dish_id": menu["feijoada"].id, "quantity": 1}], order_type
    )

    assert response.status_code == 400


# ---------- viewing orders ----------

def test_customer_sees_only_own_orders(
    client, customer_headers, other_customer_headers, menu
):
    place_order(client, customer_headers, [{"dish_id": menu["feijoada"].id, "quantity": 1}])
    place_order(client, other_customer_headers, [{"dish_id": menu["picanha"].id, "quantity": 1}])

    response = client.get(ORDERS_URL, headers=customer_headers)

    assert response.status_code == 200
    orders = response.json["orders"]
    assert len(orders) == 1
    assert orders[0]["items"][0]["dish_name"] == "Feijoada"


def test_get_own_order_by_id(client, customer_headers, menu):
    order_id = place_order(
        client, customer_headers, [{"dish_id": menu["feijoada"].id, "quantity": 3}]
    ).json["order"]["id"]

    response = client.get(f"{ORDERS_URL}{order_id}", headers=customer_headers)

    assert response.status_code == 200
    assert response.json["order"]["total_price"] == 162.0


def test_cannot_view_someone_elses_order(
    client, customer_headers, other_customer_headers, menu
):
    order_id = place_order(
        client, customer_headers, [{"dish_id": menu["feijoada"].id, "quantity": 1}]
    ).json["order"]["id"]

    response = client.get(f"{ORDERS_URL}{order_id}", headers=other_customer_headers)

    assert response.status_code == 404


# ---------- cancelling ----------

def test_customer_can_cancel_pending_order(client, customer_headers, menu):
    order_id = place_order(
        client, customer_headers, [{"dish_id": menu["feijoada"].id, "quantity": 1}]
    ).json["order"]["id"]

    response = client.patch(f"{ORDERS_URL}{order_id}/cancel", headers=customer_headers)

    assert response.status_code == 200
    assert response.json["order"]["status"] == "cancelled"


def test_cannot_cancel_twice(client, customer_headers, menu):
    order_id = place_order(
        client, customer_headers, [{"dish_id": menu["feijoada"].id, "quantity": 1}]
    ).json["order"]["id"]
    client.patch(f"{ORDERS_URL}{order_id}/cancel", headers=customer_headers)

    response = client.patch(f"{ORDERS_URL}{order_id}/cancel", headers=customer_headers)

    assert response.status_code == 400


def test_cannot_cancel_confirmed_order(client, customer_headers, staff_headers, menu):
    order_id = place_order(
        client, customer_headers, [{"dish_id": menu["feijoada"].id, "quantity": 1}]
    ).json["order"]["id"]
    client.patch(f"{ORDERS_URL}{order_id}/status", json={"status": "confirmed"}, headers=staff_headers)

    response = client.patch(f"{ORDERS_URL}{order_id}/cancel", headers=customer_headers)

    assert response.status_code == 400


def test_cannot_cancel_someone_elses_order(
    client, customer_headers, other_customer_headers, menu
):
    order_id = place_order(
        client, customer_headers, [{"dish_id": menu["feijoada"].id, "quantity": 1}]
    ).json["order"]["id"]

    response = client.patch(f"{ORDERS_URL}{order_id}/cancel", headers=other_customer_headers)

    assert response.status_code == 404


# ---------- staff: status updates ----------

@pytest.fixture
def order_id(client, customer_headers, menu):
    return place_order(
        client, customer_headers, [{"dish_id": menu["feijoada"].id, "quantity": 1}]
    ).json["order"]["id"]


def set_status(client, headers, order_id, status):
    return client.patch(
        f"{ORDERS_URL}{order_id}/status", json={"status": status}, headers=headers
    )


def test_full_order_lifecycle(client, staff_headers, customer_headers, order_id):
    for status in ["confirmed", "preparing", "ready", "completed"]:
        response = set_status(client, staff_headers, order_id, status)
        assert response.status_code == 200, response.json
        assert response.json["order"]["status"] == status

    order = client.get(f"{ORDERS_URL}{order_id}", headers=customer_headers).json["order"]
    assert order["status"] == "completed"


def test_admin_can_update_status(client, admin_headers, order_id):
    response = set_status(client, admin_headers, order_id, "Confirmed")

    assert response.status_code == 200
    assert response.json["order"]["status"] == "confirmed"


@pytest.mark.parametrize(
    "path, bad_next",
    [
        ([], "ready"),                       # pending -> ready skips steps
        ([], "completed"),
        (["confirmed"], "pending"),          # no going backwards
        (["confirmed", "preparing"], "cancelled"),  # too late to cancel
        (["cancelled"], "confirmed"),        # cancelled is final
        (["confirmed", "preparing", "ready", "completed"], "pending"),
    ],
)
def test_illegal_status_transitions(client, staff_headers, order_id, path, bad_next):
    for status in path:
        assert set_status(client, staff_headers, order_id, status).status_code == 200

    response = set_status(client, staff_headers, order_id, bad_next)

    assert response.status_code == 400


@pytest.mark.parametrize("status", ["shipped", "", 5, None])
def test_invalid_status_value(client, staff_headers, order_id, status):
    response = set_status(client, staff_headers, order_id, status)

    assert response.status_code == 400


def test_customer_cannot_update_status(client, customer_headers, order_id):
    response = set_status(client, customer_headers, order_id, "confirmed")

    assert response.status_code == 403


def test_update_status_missing_order(client, staff_headers):
    response = set_status(client, staff_headers, 9999, "confirmed")

    assert response.status_code == 404


# ---------- staff: all orders ----------

def test_staff_sees_all_orders(
    client, staff_headers, customer_headers, other_customer_headers, menu
):
    place_order(client, customer_headers, [{"dish_id": menu["feijoada"].id, "quantity": 1}])
    place_order(client, other_customer_headers, [{"dish_id": menu["picanha"].id, "quantity": 1}])

    response = client.get(f"{ORDERS_URL}all", headers=staff_headers)

    assert response.status_code == 200
    orders = response.json["orders"]
    assert len(orders) == 2
    assert {o["customer"]["email"] for o in orders} == {
        "customer@example.com",
        "customer2@example.com",
    }


def test_staff_filters_all_orders_by_status(
    client, staff_headers, customer_headers, menu
):
    first = place_order(
        client, customer_headers, [{"dish_id": menu["feijoada"].id, "quantity": 1}]
    ).json["order"]["id"]
    place_order(client, customer_headers, [{"dish_id": menu["picanha"].id, "quantity": 1}])
    set_status(client, staff_headers, first, "confirmed")

    response = client.get(f"{ORDERS_URL}all?status=confirmed", headers=staff_headers)

    assert [o["id"] for o in response.json["orders"]] == [first]


def test_all_orders_rejects_unknown_status_filter(client, staff_headers):
    response = client.get(f"{ORDERS_URL}all?status=lost", headers=staff_headers)

    assert response.status_code == 400


def test_customer_cannot_list_all_orders(client, customer_headers):
    response = client.get(f"{ORDERS_URL}all", headers=customer_headers)

    assert response.status_code == 403
