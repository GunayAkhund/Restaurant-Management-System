
from decimal import Decimal, InvalidOperation

from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity

from src.extensions import db
from src.models.user import User
from src.models.dish import Dish
from src.models.order import Order
from src.models.order_item import OrderItem
from src.routes.permissions import role_required
from sqlalchemy.orm import joinedload, selectinload

orders_bp = Blueprint("orders", __name__, url_prefix="/api/orders")


@orders_bp.route("/", methods=["POST"])
@jwt_required()
def create_order():
    data = request.get_json()

    if not data:
        return jsonify({"error": "Request body is required"}), 400

    items_data = data.get("items")
    order_type = data.get("order_type")
    if not isinstance(order_type, str):
        return jsonify({"error": "Order type must be text"}), 400
    
    order_type = order_type.strip().lower()

    if not isinstance(items_data, list) or not items_data:
        return jsonify({"error": "Order must contain at least one item"}), 400

    if order_type not in ["pickup", "delivery"]:
        return jsonify({
            "error": "Order type must be pickup or delivery"
        }), 400

    user_id = int(get_jwt_identity())
    user = db.session.get(User, user_id)

    if not user:
        return jsonify({"error": "User not found"}), 404

    order = Order(
        user_id=user.id,
        order_type=order_type,
        status="pending",
        total_price=Decimal("0.00")
    )

    total = Decimal("0.00")

    try:
        for item_data in items_data:
            if not isinstance(item_data, dict):
                return jsonify({"error": "Invalid order item"}), 400

            dish_id = item_data.get("dish_id")
            quantity = item_data.get("quantity")

            if (
                isinstance(dish_id, bool)
                or not isinstance(dish_id, int)
                or isinstance(quantity, bool)
                or not isinstance(quantity, int)
                or quantity <= 0
            ):
                return jsonify({
                    "error": "Each item needs a valid dish_id and positive quantity"
                }), 400

            dish = db.session.get(Dish, dish_id)

            if not dish or not dish.is_available:
                return jsonify({
                    "error": f"Dish {dish_id} is not available"
                }), 400

            unit_price = Decimal(str(dish.price))
            total += unit_price * quantity

            order.items.append(
                OrderItem(
                    dish_id=dish.id,
                    quantity=quantity,
                    unit_price=unit_price
                )
            )

        order.total_price = total

        db.session.add(order)
        db.session.commit()
        
    except Exception:
        db.session.rollback()
        raise

    return jsonify({
        "message": "Order created successfully",
        "order": {
            "id": order.id,
            "status": order.status,
            "order_type": order.order_type,
            "total_price": float(order.total_price),
            "items": [
                {
                    "dish_id": item.dish_id,
                    "dish_name": item.dish.name,
                    "quantity": item.quantity,
                    "unit_price": float(item.unit_price),
                    "subtotal": float(item.unit_price * item.quantity)
                }
                for item in order.items
            ]
        }
    }), 201


@orders_bp.route("/", methods=["GET"])
@jwt_required()
def get_orders():
    # Get the ID of the currently authenticated user
    user_id = int(get_jwt_identity())

    # Find only this user's orders
    orders = Order.query.filter_by(
        user_id=user_id
    ).order_by(Order.created_at.desc()).all()

    # Convert orders into JSON
    orders_list = []

    for order in orders:
        orders_list.append({
            "id": order.id,
            "status": order.status,
            "order_type": order.order_type,
            "total_price": float(order.total_price),
            "created_at": order.created_at.isoformat(),
            "items": [
                {
                    "dish_id": item.dish_id,
                    "dish_name": item.dish.name,
                    "quantity": item.quantity,
                    "unit_price": float(item.unit_price),
                    "subtotal": float(item.unit_price * item.quantity)
                }
                for item in order.items
            ]
        })

    return jsonify({
        "orders": orders_list
    }), 200

@orders_bp.route("/<int:order_id>", methods=["GET"])
@jwt_required()
def get_order(order_id):
    # Get the ID of the authenticated user
    user_id = int(get_jwt_identity())

    # Find the requested order
    order = Order.query.filter_by(
        id=order_id,
        user_id=user_id
    ).first()

    # Return 404 if the order does not belong to this user
    if not order:
        return jsonify({"error": "Order not found"}), 404

    # Return order details
    return jsonify({
        "order": {
            "id": order.id,
            "status": order.status,
            "order_type": order.order_type,
            "total_price": float(order.total_price),
            "created_at": order.created_at.isoformat(),
            "items": [
                {
                    "dish_id": item.dish_id,
                    "dish_name": item.dish.name,
                    "quantity": item.quantity,
                    "unit_price": float(item.unit_price),
                    "subtotal": float(item.unit_price * item.quantity)
                }
                for item in order.items
            ]
        }
    }), 200




@orders_bp.route("/<int:order_id>/cancel", methods=["PATCH"])
@jwt_required()
def cancel_order(order_id):
    # Get the ID of the authenticated user
    user_id = int(get_jwt_identity())

    # Find the order belonging to this user
    order = Order.query.filter_by(
        id=order_id,
        user_id=user_id
    ).first()

    # Check if the order exists
    if not order:
        return jsonify({"error": "Order not found"}), 404

    # Only pending orders can be cancelled
    if order.status != "pending":
        return jsonify({
            "error": "Only pending orders can be cancelled"
        }), 400

    # Update the order status
    order.status = "cancelled"

    db.session.commit()

    return jsonify({
        "message": "Order cancelled successfully",
        "order": {
            "id": order.id,
            "status": order.status
        }
    }), 200

@orders_bp.route("/<int:order_id>/status", methods=["PATCH"])
@role_required("staff", "admin")
def update_order_status(order_id):
    order = db.session.get(Order, order_id)

    if not order:
        return jsonify({"error": "Order not found"}), 404

    data = request.get_json()

    if not data:
        return jsonify({"error": "Request body is required"}), 400

    new_status = data.get("status")

    if not isinstance(new_status, str):
        return jsonify({"error": "A valid status is required"}), 400

    new_status = new_status.strip().lower()

    allowed_transitions = {
        "pending": ["confirmed", "cancelled"],
        "confirmed": ["preparing", "cancelled"],
        "preparing": ["ready"],
        "ready": ["completed"],
        "completed": [],
        "cancelled": []
    }

    if new_status not in allowed_transitions:
        return jsonify({"error": "Invalid order status"}), 400

    if new_status not in allowed_transitions[order.status]:
        return jsonify({
            "error": f"Cannot change order status from {order.status} to {new_status}"
        }), 400

    order.status = new_status
    db.session.commit()

    return jsonify({
        "message": "Order status updated successfully",
        "order": {
            "id": order.id,
            "status": order.status
        }
    }), 200


ALLOWED_STATUSES = {
    "pending", "confirmed", "preparing", "ready", "completed", "cancelled"
}


@orders_bp.route("/all", methods=["GET"])
@role_required("staff", "admin")
def get_all_orders():
    status = request.args.get("status", "").strip().lower()

    if status and status not in ALLOWED_STATUSES:
        return jsonify({"error": "Invalid order status"}), 400

    query = Order.query.options(
        joinedload(Order.user),
        selectinload(Order.items).joinedload(OrderItem.dish)
    )

    if status:
        query = query.filter_by(status=status)

    orders = query.order_by(Order.created_at.desc()).all()

    return jsonify({
        "orders": [
            {
                "id": order.id,
                "status": order.status,
                "order_type": order.order_type,
                "total_price": float(order.total_price),
                "created_at": order.created_at.isoformat(),
                "customer": {
                    "name": order.user.name,
                    "email": order.user.email
                },
                "items": [
                    {
                        "dish_id": item.dish_id,
                        "dish_name": item.dish.name,
                        "quantity": item.quantity,
                        "unit_price": float(item.unit_price),
                        "subtotal": float(item.unit_price * item.quantity)
                    }
                    for item in order.items
                ]
            }
            for order in orders
        ]
    }), 200