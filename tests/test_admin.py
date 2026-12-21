"""Tests for the admin endpoints under /api/admin (categories and dishes)."""
from decimal import Decimal

import pytest

from src.extensions import db
from src.models.category import Category
from src.models.dish import Dish
from src.models.order import Order
from src.models.order_item import OrderItem

CATEGORIES_URL = "/api/admin/categories"
DISHES_URL = "/api/admin/dishes"


# ---------- access control ----------

@pytest.mark.parametrize(
    "method, url",
    [
        ("post", CATEGORIES_URL),
        ("put", f"{CATEGORIES_URL}/1"),
        ("delete", f"{CATEGORIES_URL}/1"),
        ("get", DISHES_URL),
        ("post", DISHES_URL),
        ("get", f"{DISHES_URL}/1"),
        ("put", f"{DISHES_URL}/1"),
        ("delete", f"{DISHES_URL}/1"),
        ("patch", f"{DISHES_URL}/1/availability"),
    ],
)
def test_admin_routes_require_login(client, method, url):
    response = getattr(client, method)(url, json={})

    assert response.status_code == 401


@pytest.mark.parametrize("who", ["customer_headers", "staff_headers"])
def test_non_admins_get_403(client, menu, request, who):
    headers = request.getfixturevalue(who)

    response = client.post(CATEGORIES_URL, json={"name": "Soups"}, headers=headers)
    assert response.status_code == 403

    response = client.get(DISHES_URL, headers=headers)
    assert response.status_code == 403


# ---------- categories ----------

def test_create_category(client, admin_headers):
    response = client.post(
        CATEGORIES_URL,
        json={"name": "  Soups ", "description": " Hot soups "},
        headers=admin_headers,
    )

    assert response.status_code == 201
    category = response.json["category"]
    assert category["name"] == "Soups"
    assert category["description"] == "Hot soups"
    assert db.session.get(Category, category["id"]) is not None


def test_create_category_without_name(client, admin_headers):
    response = client.post(CATEGORIES_URL, json={"name": "   "}, headers=admin_headers)

    assert response.status_code == 400


def test_create_category_bad_description(client, admin_headers):
    response = client.post(
        CATEGORIES_URL, json={"name": "Soups", "description": 5}, headers=admin_headers
    )

    assert response.status_code == 400


def test_create_category_no_body(client, admin_headers):
    response = client.post(CATEGORIES_URL, headers=admin_headers)

    assert response.status_code == 400


def test_create_duplicate_category(client, admin_headers, menu):
    response = client.post(CATEGORIES_URL, json={"name": "Mains"}, headers=admin_headers)

    assert response.status_code == 409


def test_update_category(client, admin_headers, menu):
    response = client.put(
        f"{CATEGORIES_URL}/{menu['drinks'].id}",
        json={"name": "Beverages", "description": "Cold drinks"},
        headers=admin_headers,
    )

    assert response.status_code == 200
    assert response.json["category"]["name"] == "Beverages"
    assert response.json["category"]["description"] == "Cold drinks"


def test_update_category_to_existing_name(client, admin_headers, menu):
    response = client.put(
        f"{CATEGORIES_URL}/{menu['drinks'].id}",
        json={"name": "Mains"},
        headers=admin_headers,
    )

    assert response.status_code == 409


def test_update_missing_category(client, admin_headers):
    response = client.put(f"{CATEGORIES_URL}/999", json={"name": "X"}, headers=admin_headers)

    assert response.status_code == 404


def test_delete_empty_category(client, admin_headers):
    category = Category(name="Empty")
    db.session.add(category)
    db.session.commit()

    response = client.delete(f"{CATEGORIES_URL}/{category.id}", headers=admin_headers)

    assert response.status_code == 200
    assert db.session.get(Category, category.id) is None


def test_cannot_delete_category_with_dishes(client, admin_headers, menu):
    response = client.delete(f"{CATEGORIES_URL}/{menu['mains'].id}", headers=admin_headers)

    assert response.status_code == 409


def test_delete_missing_category(client, admin_headers):
    response = client.delete(f"{CATEGORIES_URL}/999", headers=admin_headers)

    assert response.status_code == 404


# ---------- dishes ----------

def dish_payload(category_id, **overrides):
    payload = {
        "name": "Coxinha",
        "description": "Chicken croquettes",
        "price": "28.50",
        "category_id": category_id,
        "image_url": "images/coxinha.jpg",
    }
    payload.update(overrides)
    return payload


def test_create_dish(client, admin_headers, menu):
    response = client.post(
        DISHES_URL, json=dish_payload(menu["mains"].id), headers=admin_headers
    )

    assert response.status_code == 201
    dish = response.json["dish"]
    assert dish["name"] == "Coxinha"
    assert dish["price"] == "28.50"
    assert dish["is_available"] is True
    assert dish["category"]["name"] == "Mains"


def test_create_dish_accepts_numeric_price(client, admin_headers, menu):
    response = client.post(
        DISHES_URL, json=dish_payload(menu["mains"].id, price=12), headers=admin_headers
    )

    assert response.status_code == 201
    assert response.json["dish"]["price"] == "12.00"


@pytest.mark.parametrize("price", [0, -5, "abc", None, True, "NaN", "Infinity"])
def test_create_dish_rejects_bad_price(client, admin_headers, menu, price):
    response = client.post(
        DISHES_URL, json=dish_payload(menu["mains"].id, price=price), headers=admin_headers
    )

    assert response.status_code == 400


@pytest.mark.parametrize("category_id", ["1", None, True, 1.5])
def test_create_dish_rejects_bad_category_id(client, admin_headers, menu, category_id):
    response = client.post(
        DISHES_URL, json=dish_payload(category_id), headers=admin_headers
    )

    assert response.status_code == 400


def test_create_dish_unknown_category(client, admin_headers, menu):
    response = client.post(DISHES_URL, json=dish_payload(999), headers=admin_headers)

    assert response.status_code == 404


def test_create_dish_requires_name(client, admin_headers, menu):
    response = client.post(
        DISHES_URL, json=dish_payload(menu["mains"].id, name=""), headers=admin_headers
    )

    assert response.status_code == 400


def test_create_dish_rejects_non_bool_availability(client, admin_headers, menu):
    response = client.post(
        DISHES_URL,
        json=dish_payload(menu["mains"].id, is_available="yes"),
        headers=admin_headers,
    )

    assert response.status_code == 400


def test_admin_lists_all_dishes_including_hidden(client, admin_headers, menu):
    response = client.get(DISHES_URL, headers=admin_headers)

    assert response.status_code == 200
    names = [d["name"] for d in response.json["dishes"]]
    assert "Secret Special" in names
    assert len(names) == 4


def test_admin_gets_hidden_dish(client, admin_headers, menu):
    response = client.get(f"{DISHES_URL}/{menu['hidden'].id}", headers=admin_headers)

    assert response.status_code == 200
    assert response.json["dish"]["is_available"] is False


def test_update_dish_partial(client, admin_headers, menu):
    response = client.put(
        f"{DISHES_URL}/{menu['feijoada'].id}",
        json={"price": "60.00", "category_id": menu["drinks"].id},
        headers=admin_headers,
    )

    assert response.status_code == 200
    dish = response.json["dish"]
    assert dish["name"] == "Feijoada"  # unchanged
    assert dish["price"] == "60.00"
    assert dish["category"]["name"] == "Drinks"


def test_update_dish_rejects_bad_price(client, admin_headers, menu):
    response = client.put(
        f"{DISHES_URL}/{menu['feijoada'].id}", json={"price": -1}, headers=admin_headers
    )

    assert response.status_code == 400
    assert db.session.get(Dish, menu["feijoada"].id).price == Decimal("54.00")


def test_update_missing_dish(client, admin_headers):
    response = client.put(f"{DISHES_URL}/999", json={"name": "X"}, headers=admin_headers)

    assert response.status_code == 404


def test_toggle_availability_hides_dish_from_menu(client, admin_headers, menu):
    dish_id = menu["feijoada"].id

    response = client.patch(
        f"{DISHES_URL}/{dish_id}/availability",
        json={"is_available": False},
        headers=admin_headers,
    )

    assert response.status_code == 200
    assert response.json["dish"]["is_available"] is False
    assert client.get(f"/api/menu/dishes/{dish_id}").status_code == 404


@pytest.mark.parametrize("body", [{}, {"is_available": "false"}])
def test_toggle_availability_validation(client, admin_headers, menu, body):
    response = client.patch(
        f"{DISHES_URL}/{menu['feijoada'].id}/availability",
        json=body,
        headers=admin_headers,
    )

    assert response.status_code == 400


def test_delete_dish(client, admin_headers, menu):
    dish_id = menu["caipirinha"].id

    response = client.delete(f"{DISHES_URL}/{dish_id}", headers=admin_headers)

    assert response.status_code == 200
    assert db.session.get(Dish, dish_id) is None


def test_cannot_delete_dish_that_was_ordered(client, admin_headers, menu, customer):
    dish = menu["feijoada"]
    order = Order(user_id=customer.id, order_type="pickup", total_price=dish.price)
    order.items.append(OrderItem(dish_id=dish.id, quantity=1, unit_price=dish.price))
    db.session.add(order)
    db.session.commit()

    response = client.delete(f"{DISHES_URL}/{dish.id}", headers=admin_headers)

    assert response.status_code == 409


@pytest.mark.parametrize(
    "body",
    [
        {"name": "  "},
        {"price": None},
        {"price": "abc"},
        {"price": 0},
        {"description": 5},
        {"image_url": 5},
        {"category_id": "1"},
        {"is_available": "yes"},
    ],
)
def test_update_dish_validation(client, admin_headers, menu, body):
    response = client.put(
        f"{DISHES_URL}/{menu['feijoada'].id}", json=body, headers=admin_headers
    )

    assert response.status_code == 400


def test_update_dish_unknown_category(client, admin_headers, menu):
    response = client.put(
        f"{DISHES_URL}/{menu['feijoada'].id}", json={"category_id": 999}, headers=admin_headers
    )

    assert response.status_code == 404


def test_update_dish_all_fields(client, admin_headers, menu):
    response = client.put(
        f"{DISHES_URL}/{menu['feijoada'].id}",
        json={
            "name": " Feijoada Completa ",
            "description": " With everything ",
            "image_url": " images/f.jpg ",
            "is_available": False,
        },
        headers=admin_headers,
    )

    dish = response.json["dish"]
    assert response.status_code == 200
    assert dish["name"] == "Feijoada Completa"
    assert dish["description"] == "With everything"
    assert dish["image_url"] == "images/f.jpg"
    assert dish["is_available"] is False


@pytest.mark.parametrize(
    "body",
    [{"name": ""}, {"description": 3}],
)
def test_update_category_validation(client, admin_headers, menu, body):
    response = client.put(
        f"{CATEGORIES_URL}/{menu['drinks'].id}", json=body, headers=admin_headers
    )

    assert response.status_code == 400


@pytest.mark.parametrize("body", [{"description": 5}, {"image_url": 5}])
def test_create_dish_rejects_non_string_text_fields(client, admin_headers, menu, body):
    response = client.post(
        DISHES_URL, json=dish_payload(menu["mains"].id, **body), headers=admin_headers
    )

    assert response.status_code == 400


def test_get_missing_dish_as_admin(client, admin_headers):
    assert client.get(f"{DISHES_URL}/999", headers=admin_headers).status_code == 404
    assert client.delete(f"{DISHES_URL}/999", headers=admin_headers).status_code == 404
    assert client.patch(
        f"{DISHES_URL}/999/availability", json={"is_available": True}, headers=admin_headers
    ).status_code == 404


def test_deleted_user_token_is_rejected(client, admin, admin_headers):
    db.session.delete(admin)
    db.session.commit()

    response = client.get(DISHES_URL, headers=admin_headers)

    assert response.status_code == 404
