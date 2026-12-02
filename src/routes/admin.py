from flask import Blueprint, jsonify, request

from src.extensions import db
from src.models.category import Category
from src.routes.permissions import role_required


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