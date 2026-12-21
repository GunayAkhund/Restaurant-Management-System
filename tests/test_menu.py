"""Tests for the public menu endpoints under /api/menu."""


def test_categories_sorted_by_name(client, menu):
    response = client.get("/api/menu/categories")

    assert response.status_code == 200
    assert [c["name"] for c in response.json] == ["Drinks", "Mains"]


def test_categories_empty_menu(client):
    response = client.get("/api/menu/categories")

    assert response.status_code == 200
    assert response.json == []


def test_dishes_lists_only_available(client, menu):
    response = client.get("/api/menu/dishes")

    assert response.status_code == 200
    names = [d["name"] for d in response.json]
    assert names == ["Caipirinha", "Feijoada", "Picanha na Chapa"]
    assert "Secret Special" not in names


def test_dish_has_expected_shape(client, menu):
    dish = client.get("/api/menu/dishes").json[1]

    assert dish["name"] == "Feijoada"
    assert dish["price"] == 54.0
    assert dish["is_available"] is True
    assert dish["category"] == {"id": menu["mains"].id, "name": "Mains"}


def test_dishes_search_is_case_insensitive(client, menu):
    response = client.get("/api/menu/dishes?search=FEIJ")

    assert [d["name"] for d in response.json] == ["Feijoada"]


def test_dishes_search_no_match(client, menu):
    response = client.get("/api/menu/dishes?search=pizza")

    assert response.status_code == 200
    assert response.json == []


def test_dishes_filter_by_category(client, menu):
    response = client.get(f"/api/menu/dishes?category_id={menu['drinks'].id}")

    assert [d["name"] for d in response.json] == ["Caipirinha"]


def test_dishes_search_and_category_combined(client, menu):
    response = client.get(
        f"/api/menu/dishes?category_id={menu['mains'].id}&search=pic"
    )

    assert [d["name"] for d in response.json] == ["Picanha na Chapa"]


def test_dishes_invalid_category_id_is_ignored(client, menu):
    response = client.get("/api/menu/dishes?category_id=abc")

    assert response.status_code == 200
    assert len(response.json) == 3


def test_get_single_dish(client, menu):
    response = client.get(f"/api/menu/dishes/{menu['picanha'].id}")

    assert response.status_code == 200
    assert response.json["name"] == "Picanha na Chapa"
    assert response.json["price"] == 79.0


def test_get_unavailable_dish_returns_404(client, menu):
    response = client.get(f"/api/menu/dishes/{menu['hidden'].id}")

    assert response.status_code == 404


def test_get_missing_dish_returns_404(client, menu):
    response = client.get("/api/menu/dishes/9999")

    assert response.status_code == 404
