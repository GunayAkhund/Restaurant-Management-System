
from decimal import Decimal

from src.app import create_app
from src.extensions import db
from src.models.category import Category
from src.models.dish import Dish


app = create_app()

menu = [
    ("Feijoada", "Black beans slow-cooked with pork, served with rice, couve and orange.", "54.00", "Mains"),
    ("Moqueca Baiana", "Fish stew with coconut milk, dendê oil, peppers and coriander.", "68.00", "Mains"),
    ("Picanha na Chapa", "Grilled picanha with farofa, vinaigrette and fries.", "79.00", "Mains"),
    ("Pão de Queijo (8)", "Warm cheese bread, crisp outside and chewy inside.", "22.00", "Snacks"),
    ("Coxinha (6)", "Shredded chicken in golden fried dough with catupiry.", "28.00", "Snacks"),
    ("Pastel de Feira (4)", "Crisp pastries filled with cheese or beef.", "26.00", "Snacks"),
    ("Brigadeiro Box (6)", "Chocolate truffles rolled in sprinkles.", "24.00", "Desserts"),
    ("Açaí Bowl", "Açaí with banana, granola and honey.", "32.00", "Desserts"),
    ("Pudim de Leite", "Silky condensed-milk flan with caramel.", "20.00", "Desserts"),
    ("Caipirinha", "Cachaça, lime and sugar over ice.", "30.00", "Drinks"),
    ("Guaraná Antarctica", "Brazil's favorite soda, ice cold.", "9.00", "Drinks"),
    ("Água de Coco", "Fresh coconut water, served in the coconut.", "16.00", "Drinks"),
]

with app.app_context():
    for name in ["Mains", "Snacks", "Desserts", "Drinks"]:
        if not Category.query.filter_by(name=name).first():
            db.session.add(Category(name=name))

    db.session.commit()

    added = []

    for name, description, price, category_name in menu:
        if Dish.query.filter_by(name=name).first():
            continue

        category = Category.query.filter_by(name=category_name).first()

        dish = Dish(
            name=name,
            description=description,
            price=Decimal(price),
            category_id=category.id,
            is_available=True
        )

        db.session.add(dish)
        db.session.flush()
        added.append(name)

    db.session.commit()

    print("Added dishes:", added)
    print("Total added:", len(added))