from src.extensions import db


class Dish(db.Model):
    __tablename__ = "dishes"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    description = db.Column(db.Text, nullable=True)

    price = db.Column(db.Numeric(10, 2), nullable=False)

    image_url = db.Column(db.String(255), nullable=True)

    is_available = db.Column(
        db.Boolean,
        nullable=False,
        default=True
    )

    category_id = db.Column(
        db.Integer,
        db.ForeignKey("categories.id"),
        nullable=False
    )

    category = db.relationship(
        "Category",
        back_populates="dishes"
    )

    order_items = db.relationship(
        "OrderItem",
        back_populates="dish"
    )

    def __repr__(self):
        return f"<Dish {self.name}>"