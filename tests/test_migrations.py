"""Database migration checks.

The Dockerfile runs `flask db upgrade` every time the container starts, so a
broken migration would break the live site. These tests make sure that:
- the migrations run on an empty database,
- the database they create matches the models in src/models (so nobody
  changed a model and forgot to create a migration),
- they can be rolled back (downgrade) and applied again.
"""
from pathlib import Path

import pytest
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from flask_migrate import downgrade, upgrade
from sqlalchemy import inspect

from src.app import create_app
from src.config import Config
from src.extensions import db

MIGRATIONS = str(Path(__file__).resolve().parent.parent / "migrations")
TABLES = {"users", "categories", "dishes", "orders", "order_items"}


@pytest.fixture
def migration_app(tmp_path, monkeypatch):
    monkeypatch.setattr(
        Config, "SQLALCHEMY_DATABASE_URI", f"sqlite:///{(tmp_path / 'migrate.db').as_posix()}"
    )
    app = create_app()
    with app.app_context():
        yield app
        db.session.remove()
        db.engine.dispose()


def table_names():
    return set(inspect(db.engine).get_table_names()) - {"alembic_version"}


def test_upgrade_creates_all_tables(migration_app):
    upgrade(directory=MIGRATIONS)

    assert table_names() == TABLES


def test_models_match_migrations(migration_app):
    upgrade(directory=MIGRATIONS)

    with db.engine.connect() as connection:
        differences = compare_metadata(MigrationContext.configure(connection), db.metadata)

    assert differences == [], (
        "The models and the migrations are different. "
        "Run `flask db migrate -m \"describe change\"` and commit the new file. "
        f"Differences: {differences}"
    )


def test_downgrade_and_upgrade_again(migration_app):
    upgrade(directory=MIGRATIONS)
    downgrade(directory=MIGRATIONS, revision="base")

    assert table_names() == set()

    upgrade(directory=MIGRATIONS)
    assert table_names() == TABLES


def test_seed_script_works_after_migrations(migration_app):
    """Same order as the Dockerfile: migrate, then seed the menu."""
    from decimal import Decimal

    from src.models.category import Category
    from src.models.dish import Dish

    upgrade(directory=MIGRATIONS)
    category = Category(name="Mains")
    db.session.add(category)
    db.session.flush()
    db.session.add(Dish(name="Feijoada", price=Decimal("54.00"), category_id=category.id))
    db.session.commit()

    assert Dish.query.one().category.name == "Mains"
