
from src.app import create_app
from src.extensions import db
from src.models.dish import Dish


app = create_app()

images = {
    "Feijoada": "feijoada.jpeg",
    "Moqueca Baiana": "moqueca-baiana.jpeg",
    "Picanha na Chapa": "picanha-na-chapa.jpeg",
    "Pão de Queijo (8)": "pao-de-queijo.jpeg",
    "Coxinha (6)": "coxinha.avif",
    "Pastel de Feira (4)": "pastel-de-feira.jpg",
    "Brigadeiro Box (6)": "brigadeiro-box.webp",
    "Açaí Bowl": "acai-bowl.webp",
    "Pudim de Leite": "pudim-de-leite.webp",
    "Caipirinha": "caipirinha.jpeg",
    "Guaraná Antarctica": "guarana-antarctica.jpg",
    "Água de Coco": "agua-de-coco.jpeg",
    "Margherita Pizza": "margherita-pizza.jpg",
    "Pepperoni Pizza": "pepperoni-pizza.jpg",
    "Chocolate Cake": "chocolate-cake.png",
}

with app.app_context():
    updated = []

    for dish_name, filename in images.items():
        dish = Dish.query.filter_by(name=dish_name).first()

        if dish:
            dish.image_url = f"/static/images/{filename}"
            updated.append(dish_name)
        else:
            print(f"Dish not found: {dish_name}")

    db.session.commit()

    print("Updated dishes:", updated)
    print("Total updated:", len(updated))
    print("Dish image URLs updated successfully!")
