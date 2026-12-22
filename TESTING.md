# Testing — Restaurant Management System (Saborê API)

Owner: testing team member · Last run: 21 Dec 2026

## The four kinds of tests

| Kind | Folder | What it checks | When it runs |
|---|---|---|---|
| API unit tests + migration checks | `tests/` | Every API endpoint, error handling, the database migrations | Every push / PR (CI) |
| Browser tests | `e2e_tests/` | The real web pages in Chrome: menu, cart, login, ordering, My Orders, admin panel | Every push / PR (CI) |
| Live smoke tests | `smoke_tests/` | The deployed Render site is up and the menu loads | After each push to `deployment`, every 6 hours, and by hand after a rollback |
| Load test | `load_tests/` | How the API behaves with many users at once | By hand, on your own computer |

## How to run

```bash
pip install -r requirements.txt -r requirements-dev.txt
python -m playwright install chromium   # one time only, downloads the test browser

pytest                                  # API tests + migration checks
pytest --cov=src --cov-report=term      # same, with coverage
pytest tests/test_orders.py -k cancel   # one area
pytest e2e_tests -v                     # browser tests
pytest e2e_tests --headed --slowmo 500  # browser tests, and watch them happen
pytest smoke_tests -v                   # check the live site
```

Each test gets a fresh **in-memory SQLite database** (see `tests/conftest.py`),
so tests never touch `comida.db` and can run in any order. No `.env` is needed.

## Continuous Integration

`.github/workflows/ci.yml` (**Python CI** in the GitHub *Actions* tab) runs
two jobs on every push and every pull request to `main` and `deployment`:
**build-and-test** (API tests and migration checks) and **browser-tests**
(Playwright). If a browser test fails, a trace is uploaded so you can see each
step (open it at https://trace.playwright.dev). A green ✔ on a pull request means all tests passed; a red ✘ means
something broke and the PR should not be merged until it is fixed.

## What is covered

| Area | File | What we check |
|---|---|---|
| Health | `test_app.py` | `/` and `/health` respond |
| Auth | `test_auth.py` | register (validation, duplicate email, email normalised, role can't be self-assigned, password is hashed), login (success, wrong password, unknown email gives the same message), `/me` with valid, missing and invalid tokens, full register → login → me flow |
| Menu (public) | `test_menu.py` | categories sorted, only available dishes shown, search (case-insensitive), category filter, combined filters, single dish, hidden/missing dish → 404 |
| Admin | `test_admin.py` | every admin route needs login (401) and admin role (403 for customer and staff); category create/update/delete incl. duplicates and "category has dishes"; dish create/update/delete with price, category, text and boolean validation; availability toggle hides a dish from the public menu; a dish that was ordered can't be deleted |
| Migrations | `test_migrations.py` | `flask db upgrade` works on an empty database, the result matches the models (catches a model change without a migration), downgrade and upgrade again, seeding after migrating |
| Orders | `test_orders.py` | total is calculated server-side, price is locked at order time, input validation (items, quantity, order type, unknown/unavailable dish), a failed order is not saved, customers only see/cancel their own orders, cancel rules, full status lifecycle pending → confirmed → preparing → ready → completed, illegal transitions rejected, staff/admin only for status changes and the all-orders list, status filter |

### Browser tests (`e2e_tests/`)

The pages call the live Render API. In the tests, Playwright redirects those
calls to a local Flask server with a temporary database, and blocks every
other outside site. So the tests never touch the real data.

| Page | File | What we check |
|---|---|---|
| Home / menu | `test_menu_page.py` | dishes load from the API, hidden dishes are not shown, category tabs, add to cart, + / − buttons, empty cart disables checkout, guest checkout asks to log in, register, wrong password error, logged-in customer places an order (saved with the right total), Admin button only for admin |
| My Orders | `test_orders_page.py` | guests see the login screen, empty state, customer sees only their own orders, cancel an order, "keep order" does not cancel |
| Admin | `test_admin_page.py` | guests and customers are blocked, dashboard counts, staff can't manage the menu, admin adds a dish (shows on the public menu), invalid price is rejected, hide a dish, add a category, staff moves an order pending → completed |

## Latest results

- API + migrations: **154 passed, 0 failed**, about 4 seconds
- Browser tests: **24 passed**, about 10 seconds
- **Coverage: 97 %** of `src/`
- Load test (20 users, local server): **0 failures**; menu requests 95 % under 70 ms, login/register about 250 ms (password hashing is slow on purpose)

## Bugs found

When a new bug is found, its test is marked `xfail(strict=True)`. It documents
the bug and starts **failing on purpose** once the bug is fixed, as a reminder
to remove the marker and turn it into a normal test.

| # | Endpoint | Steps | Expected | Actual | Status |
|---|---|---|---|---|---|
| 1 | `POST /api/auth/register`, `POST /api/auth/login` | send a number instead of text, e.g. `"name": 12345` | 400 with an error message | 500 Internal Server Error | ✅ **Fixed** on the `integration` branch (commit d2620ba), re-tested 21 Dec 2026 |
| 2 | `POST /api/orders/` | send `"order_type": 1` | 400 with an error message | 500 Internal Server Error | ✅ **Fixed** on the `integration` branch (commit d2620ba), re-tested 21 Dec 2026 |
| 3 | `POST /api/auth/register` then `POST /api/auth/login` | register with password `"  Password123  "` (spaces at the start or end), then log in with the same password | login works | **401 Invalid email or password**: register removes the spaces before saving, login doesn't | ✅ **Fixed** on the `integration` branch (commit 19c56e5), re-tested 21 Dec 2026 |
| 4 | `Dockerfile` + `seed_users.py` (live site) | read `seed_users.py` on GitHub, log in on the live site as `admin@sabore.test` | no passwords in the public repo | the live container created an admin account whose password was public in the repo | ✅ **Fixed** in PR 25, re-tested 22 Dec 2026 (passwords now come from `SEED_*_PASSWORD` environment variables). Regression test: `tests/test_security.py` |

Bugs 1–4 are fixed and now have normal tests, so if one comes back, CI turns red.

## Other observations (not failing tests)

- **Security check for the deployment teammate:** if `JWT_SECRET_KEY` is not
  set on Render, `src/config.py` falls back to the public default
  `dev-jwt-secret-key`. Anyone who reads the repo could then create a valid
  admin login token. Please confirm a long random `JWT_SECRET_KEY` and
  `SECRET_KEY` are set in Render → Environment.

- `requirements.txt` is saved as UTF-16. pip copes with it, but many tools
  (Dependabot, some editors, `grep`) don't. Re-saving it as UTF-8 is recommended.
- Sending a non-JSON body to `register`, `login`, `orders` or `status` returns
  415 from Flask instead of the API's own 400 JSON error, because those routes use
  `request.get_json()` without `silent=True` (the admin routes already use it).
- `datetime.utcnow()` in the models is deprecated in Python 3.12+.
- `requirements.txt` has no PostgreSQL driver, so the live site uses SQLite
  **inside the container**. Every new deploy or restart on Render starts with
  an empty database (registered users and orders are lost, the menu is
  re-seeded). The deployment teammate may want a Render PostgreSQL database.
- The CD workflow (`cd.yml`) builds and pushes the Docker image without waiting
  for the tests. The deployment teammate may want the image to be built only
  after **Python CI** passes (for example with a `workflow_run` trigger).

## Testing the live site (monitoring and rollback)

The deployment teammate set up Render, UptimeRobot and the rollback steps (see
`DEPLOYMENT.md`). QA checks that they actually work.

**Live smoke tests** — `smoke_tests/test_live.py` calls the real site
(`/health`, `/`, menu categories, dishes, a 404, a failed login and a protected
route). They only read data, so they are safe to run against production.

They run **automatically** (`.github/workflows/smoke.yml`):
- after every push to the `deployment` branch (it waits 7 minutes for Render to
  finish deploying, then tries up to 3 times),
- every 6 hours, as a second check next to UptimeRobot.

Run them **by hand** after a rollback or a "down" alert:
- From your computer: `pytest smoke_tests -v`
- From GitHub: *Actions* → **Live smoke test** → *Run workflow*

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

## Load test

`load_tests/locustfile.py` simulates many visitors: most of them browse the
menu, some register, order and check their orders. Run it against a **local**
server only (the instructions are at the top of the file). Running it against
the free Render site could get it rate-limited.

```bash
locust -f load_tests/locustfile.py --host http://127.0.0.1:5000 --headless -u 20 -r 5 -t 30s
```

Pass if `# Fails` is 0 and the 95 % response time of the menu stays under 500 ms.

## Not covered yet

- Migrations on PostgreSQL (the project currently uses SQLite everywhere).
- Load test against a production-like server (only run locally so far).
- Visual (screenshot) comparison of the pages.
