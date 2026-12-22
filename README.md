# COMIDA — Restaurant Management System

## Project Description

COMIDA is a restaurant management system designed to simplify restaurant operations and improve the customer experience. The application allows customers to browse the menu, place orders, and track their orders. Administrators and staff can manage menu items, categories, and customer orders through an admin dashboard.

## Team Members

- **Günay Akhundova** — Backend Development
- **Telman Yusubov** — Frontend Development
- **Issam Mohammad Baqir** — Testing
- **Tunar Abbaszada** — DevOps and Deployment

## Project Video

https://www.youtube.com/watch?v=oUh2E0G4RZw

### Video Timestamps

| Segment | Timestamp | Content |
|---|---|---|
| 0. Introduction | 00:00 | Team members, application overview, and CI/CD pipeline diagram |
| 1. Repository Tour | 01:00 | Branches, pull requests, commit history, and team contributions |
| 2. App and Container | 02:20 | Running the application locally and using Docker |
| 3. Tests | 04:04 | Running the test suite, intentionally breaking a test, and fixing it |
| 4. Design Patterns | 05:50 | Code examples and explanation of the implemented design patterns |
| 5. Commit to Production | 07:57 | Demonstration of the deployment pipeline |
| 6. Failure and Recovery | 12:15 | Failed deployment, Render logs, UptimeRobot monitoring, and rollback |
| 7. Wrap-up | 14:10 | Lessons learned and team contributions |

## Live Application

**Frontend Application:**

https://gunayakhund.github.io/Restaurant-Management-System/

**Render Backend API:**

https://restaurant-management-system-v4si.onrender.com

## Monitoring

**UptimeRobot:**

https://stats.uptimerobot.com/9kDyDjR3bL

**Deployment Documentation:** `DEPLOYMENT.md`

## CI Status

[![CI Status](https://github.com/GunayAkhund/Restaurant-Management-System/actions/workflows/ci.yml/badge.svg)](https://github.com/GunayAkhund/Restaurant-Management-System/actions/workflows/ci.yml)

## CI/CD Pipeline

Our project uses GitHub Actions for Continuous Integration and Continuous Deployment.

1. Developers commit and push changes to GitHub.
2. GitHub Actions automatically runs the CI pipeline and tests.
3. After successful checks, changes can be merged into the main branch.
4. The CD workflow builds and publishes the Docker image to GitHub Container Registry (GHCR).
5. The application is deployed to Render.
6. UptimeRobot monitors the deployed application.

## Running the Application Locally

### Without Docker

**1. Clone the repository:**

```bash
git clone https://github.com/GunayAkhund/Restaurant-Management-System.git
cd Restaurant-Management-System
```

**2. Create and activate a virtual environment:**

```bash
python -m venv .venv
```

Windows:

```powershell
.venv\Scripts\Activate.ps1
```

**3. Install dependencies:**

```bash
pip install -r requirements.txt
```

**4. Configure environment variables:**

Create a `.env` file and add the required configuration:

```env
SECRET_KEY=your-secret-key
JWT_SECRET_KEY=your-jwt-secret
DATABASE_URL=—
```

**5. Start the backend:**

```bash
python -m src.app
```

**6. Start the frontend in a separate terminal:**

```bash
py -m http.server 5500
```

Open the application at:

`http://127.0.0.1:5500`

For local development, configure the frontend API URL to point to:

`http://127.0.0.1:5000/api`

### With Docker

**1. Build the Docker image:**

```bash
docker build -t comida .
```

**2. Run the container:**

```bash
docker run -p 5000:5000 comida
```

**Additional Docker configuration:** See `Dockerfile` and `DEPLOYMENT.md`.

## Running Tests

To run the tests locally without Docker:

```bash
pytest -v
```

To run tests using Docker:

```bash
—
```

## Design Patterns

Our backend uses three main design patterns:

**1. Application Factory Pattern** – Creates and configures Flask application instances, initializes extensions, and registers blueprints.  
*Location:* `src/app.py` (`create_app()`).

**2. Decorator Pattern** – Controls access to API endpoints based on user roles through the custom `role_required()` decorator.  
*Location:* `src/permissions.py`, `src/routes/orders.py`.

**3. Unit of Work Pattern** – Manages related database operations within a single transaction using SQLAlchemy sessions.  
*Location:* `src/routes/orders.py` (`commit()` and `rollback()`).

## Contributions

| Team Member | Contributions |
|---|---|
| **Günay Akhundova** | Flask backend, database, authentication, and API logic |
| **Telman Yusubov** | Responsive UI, admin dashboard, order tracking, and API integration |
| **Issam Mohammad Baqir** | Test suite and application validation |
| **Tunar Abbaszada** | Docker (PW#5), CI/CD and GHCR (PW#6), Render deployment (PW#7), monitoring and rollback (PW#8) |

## Repository Structure

```text
Restaurant-Management-System/
│
├── src/
│   ├── routes/
│   ├── models/
│   ├── app.py
│   ├── config.py
│   └── permissions.py
│
├── tests/
├── index.html
├── admin.html
├── orders.html
├── script.js
├── admin.js
├── orders.js
├── Dockerfile
├── .dockerignore
├── requirements.txt
├── DEPLOYMENT.md
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── cd.yml
├── .gitignore
└── README.md
```
