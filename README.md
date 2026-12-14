# AI-Powered Multilingual Public Awareness and Mass Communication Platform

A full-stack platform for planning public awareness campaigns, creating them in many languages with AI, delivering them across several channels, and measuring how people respond. Built as an 8-week project in four milestones.

> **Author:** [Your Name] · **Course / College:** [Your College] · **Guide:** [Guide Name]

## Why this project

Public messages often reach only the people who read one language, channels are managed by hand, and teams rarely learn how people responded. This platform puts the whole workflow in one place: plan the campaign, create and translate the content, approve it, send it, track engagement, collect feedback and see the results on a dashboard.

## Features

| Area | What it does |
|---|---|
| Accounts and roles | Email login with JWT. Three roles: Administrator, Campaign Manager and Communication Team. Data is separated by organization. |
| Audiences | Audience members with language and consent preferences, and saved segments. |
| Campaigns | Create campaigns with an objective, location, audience segment, channels, languages and an optional schedule. |
| Content studio (AI) | Create and translate messages into multiple languages, with an approval step for each language version. |
| Templates | Reusable message templates. |
| Multi-channel delivery | One delivery per campaign, member and channel: email, SMS, WhatsApp, push and web. Consent is checked before sending. |
| Scheduling and retries | A Celery beat task sends due campaigns automatically. Failed sends are retried up to 3 times. |
| Engagement tracking | Every delivery has a unique tracking token. Open and click links record engagement events. |
| Feedback and sentiment | Recipient feedback is scored as positive, neutral or negative (score from -1 to +1) by the AI service. |
| Analytics dashboard | Delivery rate, open rate, click rate, campaign performance, sentiment and a per-campaign table. |
| Settings | Organization profile, team roles (administrators) and account details. |

> **Demo mode:** SMS, WhatsApp, push and web sends are simulated and marked `is_demo`. Email is built by Django and printed to the terminal (console backend), not sent to a real inbox. A share of simulated sends fails on purpose (`DEMO_FAILURE_RATE`) so retry handling can be shown.

## Architecture

```
React (5173)  --JWT-->  Django REST API (8000)  --queue-->  Redis (6379)
                              |                                 |
                              |                          Celery worker + beat
                              |                                 |
                         PostgreSQL                  FastAPI AI service (8001)
```

**Workflow:** plan campaign, create and translate content, approve each language, schedule and send, track opens and clicks, collect feedback, analyse results.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Tailwind CSS, Recharts, Lucide icons |
| Backend | Django, Django REST Framework, Simple JWT |
| AI service | FastAPI, translation endpoints, VADER sentiment analysis |
| Database and queue | PostgreSQL, Redis, Celery (worker and beat) |

## Project structure

```
comms-platform/
├── backend/            Django project (config, core, accounts, audiences, campaigns, delivery)
├── ai_service/         FastAPI AI service (translation, sentiment)
├── frontend/           React app (pages, components, API client)
└── docs/screenshots/   Project screenshots
```

## Getting started

### Prerequisites

Python 3.12, Node.js, PostgreSQL, and Redis (on Windows, run Redis in WSL/Ubuntu).

### 1. Database

Create a PostgreSQL database and user that match `backend/config/settings.py` (database `comms_platform_db`, user `comms_user`).

### 2. Backend

```
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
```

### 3. AI service

```
cd ai_service
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

### 4. Frontend

```
cd frontend
npm install
```

> On Windows, if `pip.exe` or other `.exe` tools are blocked by an Application Control policy, run them through Python, for example `python -m pip install <package>`.

### Run everything

Open one terminal for each and leave them running.

| # | Service | Folder | Command |
|---|---|---|---|
| 1 | Redis (Ubuntu/WSL) | | `sudo service redis-server start` |
| 2 | Django | `backend/` | `python manage.py runserver` |
| 3 | Celery worker | `backend/` | `python -m celery -A config worker --pool=solo -l info` |
| 4 | Celery beat | `backend/` | `python -m celery -A config beat -l info` |
| 5 | AI service | `ai_service/` | `python -m uvicorn main:app --reload --port 8001` |
| 6 | React | `frontend/` | `npm run dev` |

Activate the matching virtual environment in each Python terminal first. Then open http://localhost:5173 and log in. The Django admin is at http://127.0.0.1:8000/admin/ and the AI service docs are at http://127.0.0.1:8001/docs.

## API overview

All paths are under `/api/` on the Django server unless stated. "JWT" means an `Authorization: Bearer <access token>` header is required.

| Method and path | Auth | Purpose |
|---|---|---|
| `POST /auth/register/` | none | Register a user |
| `POST /auth/login/` | none | Log in and receive JWT tokens |
| `POST /auth/refresh/` | refresh token | Get a new access token |
| `GET /auth/me/` | JWT | Current user's details |
| `GET, PATCH /auth/organization/` | JWT (edit: Administrator) | Read or edit the user's organization |
| `GET, PATCH /users/` | Administrator | List team members and change roles |
| `/audiences/`, `/segments/`, `/campaigns/` | JWT | Manage audiences, segments and campaigns |
| `POST /campaigns/<id>/send/` | JWT | Queue deliveries for a campaign (202) |
| `GET /deliveries/` | JWT | List deliveries with status, attempts and errors |
| `POST /deliveries/<id>/retry/` | JWT | Retry a failed delivery |
| `GET /track/open/<tracking_token>/` | none | Record an open event |
| `GET /track/click/<tracking_token>/` | none | Record a click event and redirect |
| `POST /track/feedback/<tracking_token>/` | none | Submit feedback, body `{"text": "..."}` |
| `GET /feedback/summary/` | JWT | Sentiment counts and average score |
| `GET /analytics/overview/` | JWT | Totals, channel stats, sentiment and per-campaign table |
| `POST http://127.0.0.1:8001/ai/sentiment` | internal | Returns `{"sentiment": "positive", "score": 0.72}` |

## How feedback is scored

1. A recipient submits text to `/track/feedback/<tracking_token>/`. The view saves a `Feedback` row and queues a Celery task, so the response returns immediately.
2. The task `score_feedback_sentiment` sends the text to the FastAPI service.
3. The service returns a label and a score from -1 to +1.
4. The task saves both on the `Feedback` row, and the dashboard shows them.

## Milestones

| Milestone | Weeks | Focus |
|---|---|---|
| 1 | 1-2 | Accounts, roles, audiences and campaign planning |
| 2 | 3-4 | AI content generation and multilingual content studio |
| 3 | 5-6 | Multi-channel distribution, tracking, feedback sentiment and analytics |
| 4 | 7-8 | System integration, testing and project finalization |

## Screenshots

Screenshots are in `docs/screenshots/`.

| Login | Analytics dashboard |
|---|---|
| ![Login](docs/screenshots/01_frontend_login_page.png) | ![Analytics](docs/screenshots/02_frontend_analytics_charts.png) |

| Settings | Feedback sentiment in the database |
|---|---|
| ![Settings](docs/screenshots/04_frontend_settings_page.png) | ![Feedback query](docs/screenshots/18_database_postgres_feedback_query.png) |

## Known limitations

- Non-email channels are simulated and email goes to the console, so nothing is sent to real recipients.
- Sentiment scoring understands English only, so feedback in other languages mostly scores neutral.
- Each member can receive only one delivery per campaign and channel.
- Repeat scheduling (frequency) and a recipient feedback page are not built yet.

## Future enhancements

- Real SMS, WhatsApp and email providers
- Translate feedback to English before scoring
- Recurring campaigns and frequency control
- A page where recipients can reply
- Channel-wise and language-wise analytics
- Real push notifications
