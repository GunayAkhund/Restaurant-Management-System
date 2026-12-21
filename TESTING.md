# Testing — Restaurant Management System (Saborê API)

Owner: testing team member · Last run: 21 Dec 2026

## How to run

```bash
pip install -r requirements.txt pytest-cov
pytest                                  # run everything
pytest --cov=src --cov-report=term      # with coverage
pytest tests/test_orders.py -k cancel   # one area
```

Each test gets a fresh **in-memory SQLite database** (see `tests/conftest.py`),
so tests never touch `comida.db` and can run in any order. No `.env` is needed.

## Continuous Integration

`.github/workflows/ci.yml` (**Python CI** in the GitHub *Actions* tab) runs the
whole test suite on every push and every pull request to `main` and
`deployment`. A green ✔ on a pull request means all tests passed; a red ✘ means
something broke and the PR should not be merged until it is fixed.

## What is covered

| Area | File | What we check |
|---|---|---|
| Health | `test_app.py` | `/` and `/health` respond |
| Auth | `test_auth.py` | register (validation, duplicate email, email normalised, role can't be self-assigned, password is hashed), login (success, wrong password, unknown email gives the same message), `/me` with valid, missing and invalid tokens, full register → login → me flow |
| Menu (public) | `test_menu.py` | categories sorted, only available dishes shown, search (case-insensitive), category filter, combined filters, single dish, hidden/missing dish → 404 |
| Admin | `test_admin.py` | every admin route needs login (401) and admin role (403 for customer and staff); category create/update/delete incl. duplicates and "category has dishes"; dish create/update/delete with price, category, text and boolean validation; availability toggle hides a dish from the public menu; a dish that was ordered can't be deleted |
| Orders | `test_orders.py` | total is calculated server-side, price is locked at order time, input validation (items, quantity, order type, unknown/unavailable dish), a failed order is not saved, customers only see/cancel their own orders, cancel rules, full status lifecycle pending → confirmed → preparing → ready → completed, illegal transitions rejected, staff/admin only for status changes and the all-orders list, status filter |

## Latest results

- **140 passed, 2 expected failures (known bugs), 0 failed**
- **Coverage: 97 %** of `src/`
- Runtime: about 5 seconds

## Bugs found

These tests are marked `xfail(strict=True)`. They document the bug and will
start **failing on purpose** once the bug is fixed, as a reminder to remove the
marker.

| # | Endpoint | Steps | Expected | Actual |
|---|---|---|---|---|
| 1 | `POST /api/auth/register` | send `"name": 12345` (any non-string for name, email or password) | 400 with an error message | **500 Internal Server Error** (`.strip()` on an int) |
| 2 | `POST /api/orders/` | send `"order_type": 1` | 400 "Order type must be pickup or delivery" | **500 Internal Server Error** |

Same pattern also affects `POST /api/auth/login` with a non-string email.
Suggested fix for backend: check `isinstance(value, str)` before calling `.strip()`.

## Other observations (not failing tests)

- `requirements.txt` is saved as UTF-16. pip copes with it, but many tools
  (Dependabot, some editors, `grep`) don't. Re-saving it as UTF-8 is recommended.
- Sending a non-JSON body to `register`, `login`, `orders` or `status` returns
  415 from Flask instead of the API's own 400 JSON error, because those routes use
  `request.get_json()` without `silent=True` (the admin routes already use it).
- `datetime.utcnow()` in the models is deprecated in Python 3.12+.
- The CD workflow (`cd.yml`) builds and pushes the Docker image without waiting
  for the tests. The deployment teammate may want the image to be built only
  after **Python CI** passes (for example with a `workflow_run` trigger).

## Testing the live site (monitoring and rollback)

The deployment teammate set up Render, UptimeRobot and the rollback steps (see
`DEPLOYMENT.md`). QA checks that they actually work.

**Live smoke tests** — `smoke_tests/test_live.py` calls the real site
(`/health`, `/`, menu categories, dishes, a 404, a failed login and a protected
route). They only read data, so they are safe to run against production.

- From your computer: `pytest smoke_tests -v`
- From GitHub: *Actions* → **Live smoke test** → *Run workflow*

**When to run them:** after every deploy, after every rollback, and whenever
UptimeRobot sends a "down" alert and the site comes back up.

**Rollback drill checklist** (do it once together with the deployment teammate):

| # | Step | Who | Expected result | Pass? |
|---|---|---|---|---|
| 1 | Run the live smoke tests on the current version | QA | 7 passed | |
| 2 | Check UptimeRobot dashboard | QA | Both monitors are green ("Up") | |
| 3 | Open Render → Logs and look at the last startup | QA | `flask db upgrade` and seed ran, gunicorn listening, no tracebacks | |
| 4 | Render → Events → pick the previous successful deploy → **Rollback** | DevOps | New deploy starts and finishes "Live" | |
| 5 | Run the live smoke tests again | QA | 7 passed on the rolled-back version | |
| 6 | Render → Settings → turn **Auto-Deploy** back on | DevOps | Auto-Deploy = Yes | |
| 7 | Push a small change, wait for deploy, run smoke tests | QA + DevOps | 7 passed | |

**UptimeRobot alert check:** in UptimeRobot, open the `/health` monitor and use
*Test notification* (or pause/resume the monitor) to confirm the alert e-mail
reaches the team.

## Not covered yet

- Frontend (`script.js`, `admin.js`, `orders.js`) — no browser/UI tests yet.
- Database migrations against PostgreSQL / the production database.
- Load/performance testing.
- Automatic smoke test after each Render deploy (currently run by hand or with the manual workflow).
