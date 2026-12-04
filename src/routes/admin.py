from flask import Blueprint, jsonify, request

from src.extensions import db
from src.models.category import Category
from src.routes.permissions import role_required

from decimal import Decimal, InvalidOperation

from src.models.dish import Dish

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.route("/categories", methods=["POST"])
@role_required("admin")
def create_category():
    data = request.get_json(silent=True)

    if not data:
        return jsonify({
            "error": "Request body must contain JSON data"
        }), 400

    name = data.get("name")

    if not isinstance(name, str) or not name.strip():
        return jsonify({
            "error": "Category name is required"
        }), 400

    name = name.strip()

    description = data.get("description")

    if description is not None and not isinstance(description, str):
        return jsonify({
            "error": "Description must be a string"
        }), 400

    existing_category = Category.query.filter_by(name=name).first()

    if existing_category:
        return jsonify({
            "error": "Category already exists"
        }), 409

    category = Category(
        name=name,
        description=description.strip() if description else None
    )

    db.session.add(category)
    db.session.commit()

    return jsonify({
        "message": "Category created successfully",
        "category": {
            "id": category.id,
            "name": category.name,
            "description": category.description
        }
    }), 201


@admin_bp.route("/categories/<int:category_id>", methods=["PUT"])
@role_required("admin")
def update_category(category_id):
    category = db.session.get(Category, category_id)

    if not category:
        return jsonify({
            "error": "Category not found"
        }), 404

    data = request.get_json(silent=True)

    if not data:
        return jsonify({
            "error": "Request body must contain JSON data"
        }), 400

    name = data.get("name", category.name)

    if not isinstance(name, str) or not name.strip():
        return jsonify({
            "error": "Category name cannot be empty"
        }), 400

    name = name.strip()

    description = data.get("description", category.description)

    if description is not None and not isinstance(description, str):
        return jsonify({
            "error": "Description must be a string"
        }), 400

    existing_category = Category.query.filter(
        Category.name == name,
        Category.id != category_id
    ).first()

    if existing_category:
        return jsonify({
            "error": "Category already exists"
        }), 409

    category.name = name
    category.description = description.strip() if description else None

    db.session.commit()

    return jsonify({
        "message": "Category updated successfully",
        "category": {
            "id": category.id,
            "name": category.name,
            "description": category.description
        }
    }), 200

@admin_bp.route("/categories/<int:category_id>", methods=["DELETE"])
@role_required("admin")
def delete_category(category_id):
    category = db.session.get(Category, category_id)

    if not category:
        return jsonify({
            "error": "Category not found"
        }), 404

    if category.dishes:
        return jsonify({
            "error": "Cannot delete category because it has dishes"
        }), 409

    db.session.delete(category)
    db.session.commit()

    return jsonify({
        "message": "Category deleted successfully"
    }), 200



@admin_bp.route("/dishes", methods=["POST"])
@role_required("admin")
def create_dish():
    data = request.get_json(silent=True)

    if not data:
        return jsonify({
            "error": "Request body must contain JSON data"
        }), 400

    name = data.get("name")

    if not isinstance(name, str) or not name.strip():
        return jsonify({
            "error": "Dish name is required"
        }), 400

    name = name.strip()

    price = data.get("price")

    if isinstance(price, bool) or price is None:
        return jsonify({
            "error": "A valid price is required"
        }), 400

    try:
        price = Decimal(str(price))
    except (InvalidOperation, ValueError):
        return jsonify({
            "error": "Price must be a valid number"
        }), 400

    if not price.is_finite() or price <= 0:
        return jsonify({
            "error": "Price must be greater than zero"
        }), 400

    category_id = data.get("category_id")

    if isinstance(category_id, bool) or not isinstance(category_id, int):
        return jsonify({
            "error": "A valid category_id is required"
        }), 400

    category = db.session.get(Category, category_id)

    if not category:
        return jsonify({
            "error": "Category not found"
        }), 404

    description = data.get("description")

    if description is not None and not isinstance(description, str):
        return jsonify({
            "error": "Description must be a string"
        }), 400

    image_url = data.get("image_url")

    if image_url is not None and not isinstance(image_url, str):
        return jsonify({
            "error": "Image URL must be a string"
        }), 400

    is_available = data.get("is_available", True)

    if not isinstance(is_available, bool):
        return jsonify({
            "error": "is_available must be a boolean"
        }), 400

    dish = Dish(
        name=name,
        description=description.strip() if description else None,
        price=price,
        image_url=image_url.strip() if image_url else None,
        is_available=is_available,
        category_id=category_id
    )

    db.session.add(dish)
    db.session.commit()

    return jsonify({
        "message": "Dish created successfully",
        "dish": {
            "id": dish.id,
            "name": dish.name,
            "description": dish.description,
            "price": str(dish.price),
            "image_url": dish.image_url,
            "is_available": dish.is_available,
            "category": {
                "id": category.id,
                "name": category.name
            }
        }
    }), 201


@admin_bp.route("/dishes/<int:dish_id>", methods=["PUT"])
@role_required("admin")
def update_dish(dish_id):
    dish = db.session.get(Dish, dish_id)

    if not dish:
        return jsonify({
            "error": "Dish not found"
        }), 404

    data = request.get_json(silent=True)

    if not data:
        return jsonify({
            "error": "Request body must contain JSON data"
        }), 400

    if "name" in data:
        name = data["name"]

        if not isinstance(name, str) or not name.strip():
            return jsonify({
                "error": "Dish name cannot be empty"
            }), 400

        dish.name = name.strip()

    if "price" in data:
        price = data["price"]

        if isinstance(price, bool) or price is None:
            return jsonify({
                "error": "A valid price is required"
            }), 400

        try:
            price = Decimal(str(price))
        except (InvalidOperation, ValueError):
            return jsonify({
                "error": "Price must be a valid number"
            }), 400

        if not price.is_finite() or price <= 0:
            return jsonify({
                "error": "Price must be greater than zero"
            }), 400

        dish.price = price

    if "description" in data:
        description = data["description"]

        if description is not None and not isinstance(description, str):
            return jsonify({
                "error": "Description must be a string"
            }), 400

        dish.description = description.strip() if description else None

    if "image_url" in data:
        image_url = data["image_url"]

        if image_url is not None and not isinstance(image_url, str):
            return jsonify({
                "error": "Image URL must be a string"
            }), 400

        dish.image_url = image_url.strip() if image_url else None

    if "category_id" in data:
        category_id = data["category_id"]

        if isinstance(category_id, bool) or not isinstance(category_id, int):
            return jsonify({
                "error": "A valid category_id is required"
            }), 400

        category = db.session.get(Category, category_id)

        if not category:
            return jsonify({
                "error": "Category not found"
            }), 404

        dish.category_id = category_id

    if "is_available" in data:
        is_available = data["is_available"]

        if not isinstance(is_available, bool):
            return jsonify({
                "error": "is_available must be a boolean"
            }), 400

        dish.is_available = is_available

    db.session.commit()

    return jsonify({
        "message": "Dish updated successfully",
        "dish": {
            "id": dish.id,
            "name": dish.name,
            "description": dish.description,
            "price": str(dish.price),
            "image_url": dish.image_url,
            "is_available": dish.is_available,
            "category": {
                "id": dish.category.id,
                "name": dish.category.name
            }
        }
    }), 200


@admin_bp.route("/dishes/<int:dish_id>", methods=["DELETE"])
@role_required("admin")
def delete_dish(dish_id):
    dish = db.session.get(Dish, dish_id)

    if not dish:
        return jsonify({
            "error": "Dish not found"
        }), 404

    if dish.order_items:
        return jsonify({
            "error": "Cannot delete dish because it belongs to existing orders"
        }), 409

    db.session.delete(dish)
    db.session.commit()

    return jsonify({
        "message": "Dish deleted successfully"
    }), 200


@admin_bp.route("/dishes", methods=["GET"])
@role_required("admin")
def get_all_dishes():
    dishes = Dish.query.order_by(Dish.id).all()

    return jsonify({
        "dishes": [
            {
                "id": dish.id,
                "name": dish.name,
                "description": dish.description,
                "price": str(dish.price),
                "image_url": dish.image_url,
                "is_available": dish.is_available,
                "category": {
                    "id": dish.category.id,
                    "name": dish.category.name
                }
            }
            for dish in dishes
        ]
    }), 200


@admin_bp.route("/dishes/<int:dish_id>", methods=["GET"])
@role_required("admin")
def get_dish(dish_id):
    dish = db.session.get(Dish, dish_id)

    if not dish:
        return jsonify({
            "error": "Dish not found"
        }), 404

    return jsonify({
        "dish": {
            "id": dish.id,
            "name": dish.name,
            "description": dish.description,
            "price": str(dish.price),
            "image_url": dish.image_url,
            "is_available": dish.is_available,
            "category": {
                "id": dish.category.id,
                "name": dish.category.name
            }
        }
    }), 200


@admin_bp.route("/dishes/<int:dish_id>/availability", methods=["PATCH"])
@role_required("admin")
def update_dish_availability(dish_id):
    dish = db.session.get(Dish, dish_id)

    if not dish:
        return jsonify({
            "error": "Dish not found"
        }), 404

    data = request.get_json(silent=True)

    if not data or "is_available" not in data:
        return jsonify({
            "error": "is_available field is required"
        }), 400

    is_available = data["is_available"]

    if not isinstance(is_available, bool):
        return jsonify({
            "error": "is_available must be a boolean"
        }), 400

    dish.is_available = is_available

    db.session.commit()

    return jsonify({
        "message": "Dish availability updated successfully",
        "dish": {
            "id": dish.id,
            "name": dish.name,
            "is_available": dish.is_available
        }
    }), 200
