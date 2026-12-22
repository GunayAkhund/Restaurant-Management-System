"""Security regression tests."""
import pytest


# Bug 4 (fixed in PR 25): public admin password on the live site.
# seed_users.py used to contain the passwords (e.g. "Admin123!") in the public
# repo, and the Dockerfile runs it on the live server. Now the passwords come
# from environment variables. This test makes sure no password is ever written
# in the file again.

def test_seed_users_has_no_hardcoded_passwords():
    import ast
    from pathlib import Path

    seed_file = Path(__file__).resolve().parent.parent / "seed_users.py"
    if not seed_file.exists():
        pytest.skip("seed_users.py was removed")

    tree = ast.parse(seed_file.read_text(encoding="utf-8"))
    users = next(
        node.value for node in ast.walk(tree)
        if isinstance(node, ast.Assign)
        and any(getattr(t, "id", None) == "TEST_USERS" for t in node.targets)
    )

    for user in users.elts:
        name, email, password, role = user.elts
        assert not isinstance(password, ast.Constant), (
            f"Password for {ast.literal_eval(email)} is written in the code. "
            "Read it from an environment variable instead."
        )
