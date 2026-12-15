# Chronos

Study project | Innovation Campus | Track Full Stack

Chronos is a web time planner: calendars, events, reminders and tasks that can be shared with other people.

## Features

- Registration with an e-mail confirmation code; a main calendar is created for every new user.
- Extra calendars: name, description and event colour are editable; they can be hidden or deleted. The main calendar cannot.
- Built-in read-only calendar of national holidays for the region chosen at sign-up.
- Three event categories: **meeting** (start/end, location, participants), **reminder** (a moment and a text), **task** (a due date, can be completed).
- Two ways to create an event: a click on an empty slot of the calendar (a popover, no page change) and the **+ Create event** button (a separate page).
- Invitations to events by e-mail (Accept / Decline in the *Notifications* page) and sharing of a calendar with roles: **owner**, **editor** (manages own events), **viewer** (read only).
- Week (with week numbers), month and year views; filters by event category; search; every event opens a preview.
- E-mail and browser (Web Push) reminders, chat of an event, public link to an event.
- Responsive layout (desktop, tablet, phone).

## Screenshots

| Week | Month |
| --- | --- |
| ![Week view](docs/screenshots/week.jpg) | ![Month view](docs/screenshots/month.jpg) |
| **Year** | **Event preview** |
| ![Year view](docs/screenshots/year.jpg) | ![Event preview](docs/screenshots/event-preview.jpg) |
| **Create event** | **Invitations** |
| ![Create event](docs/screenshots/create-event.jpg) | ![Notifications](docs/screenshots/notifications.jpg) |

Phone: ![Mobile](docs/screenshots/mobile.jpg)

## Requirements and dependencies

To run with Docker (recommended):

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) with Docker Compose v5.7.0+
- An SMTP account for the e-mails (confirmation codes, invitations, reminders), e.g. a Gmail app password

To run without Docker: Node.js 22+, npm and MongoDB 8+ (or a MongoDB Atlas URI). Everything else is installed with `npm ci`.

Stack: React + Vite, Node.js + Express 5, MongoDB + Mongoose, Socket.IO, Zod, Nodemailer, web-push, Docker.

## How to run

```bash
git clone <repository-url> chronos
cd chronos
cp api/.env.example api/.env      # then fill in SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD
docker compose --profile prod up -d --build
```

Open [http://localhost:5000](http://localhost:5000) (the API is on [http://localhost:3000](http://localhost:3000)).

`docker compose --profile prod stop` stops the containers, `down` removes them, `down -v` also removes the database volume.

### As developer

```bash
docker compose --profile dev up --watch --build
```

Run **either** the `prod` **or** the `dev` profile at a time, they share the same ports. Stop the active one before switching.

### Without Docker

```bash
cd api && npm ci && npm start        # needs api/.env with MONGO_URI pointing to your MongoDB
cd client && npm ci && npm run dev   # http://localhost:5000
```

Client tests: `cd client && npm test`.

## Configuration

All settings of the API are in `api/.env` (see `api/.env.example`): ports, MongoDB URI, JWT and OTP secrets, SMTP, the holidays API, the reminders interval and optional VAPID keys for Web Push. **Change the secrets before any real deployment** and never commit `.env`.

## Documentation

[docs/DOCUMENTATION.md](docs/DOCUMENTATION.md): progress after every CBL stage, architecture, data model and the algorithm of the program.
