
from flask import Blueprint, jsonify, request

from src.models.category import Category
from src.models.dish import Dish

menu_bp = Blueprint("menu", __name__, url_prefix="/api/menu")


# GET all categories
@menu_bp.route("/categories", methods=["GET"])
def get_categories():
    categories = Category.query.order_by(Category.name).all()

    return jsonify([
        {
            "id": category.id,
            "name": category.name,
            "description": category.description
        }
        for category in categories
    ]), 200


# GET all available dishes
# Supports search and category filtering
@menu_bp.route("/dishes", methods=["GET"])
def get_dishes():
    query = Dish.query.filter_by(is_available=True)

    search = request.args.get("search", "").strip()
    category_id = request.args.get("category_id", type=int)

    if search:
        query = query.filter(Dish.name.ilike(f"%{search}%"))

    if category_id is not None:
        query = query.filter_by(category_id=category_id)

    dishes = query.order_by(Dish.name).all()

    return jsonify([
        {
            "id": dish.id,
            "name": dish.name,
            "description": dish.description,
            "price": float(dish.price),
            "image_url": dish.image_url,
            "is_available": dish.is_available,
            "category": {
                "id": dish.category.id,
                "name": dish.category.name
            }
        }
        for dish in dishes
    ]), 200


# GET one dish by ID
@menu_bp.route("/dishes/<int:dish_id>", methods=["GET"])
def get_dish(dish_id):
    dish = Dish.query.filter_by(
        id=dish_id,
        is_available=True
    ).first()

    if not dish:
        return jsonify({"error": "Dish not found"}), 404

    return jsonify({
        "id": dish.id,
        "name": dish.name,
        "description": dish.description,
        "price": float(dish.price),
        "image_url": dish.image_url,
        "is_available": dish.is_available,
        "category": {
            "id": dish.category.id,
            "name": dish.category.name
        }
    }), 200
