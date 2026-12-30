# Sweety – Blood Glucose Tracker

Sweety is a small web app where a diabetes patient records up to 4 blood glucose
readings a day and views daily and monthly reports.

- **Server:** Node.js, Express, PostgreSQL (plain SQL with `pg`), bcrypt, JWT
- **Client:** React with Vite, Recharts for the charts
- **Tests:** Vitest, with Supertest for the API and React Testing Library for the form

Bonus tasks included: pagination, monthly charts and frontend tests.

## Screenshots

| Readings | Reports |
|---|---|
| ![Readings page](docs/screenshots/readings.png) | ![Reports page](docs/screenshots/reports.png) |

| Log in | Validation error |
|---|---|
| ![Login page](docs/screenshots/login.png) | ![Validation error](docs/screenshots/validation-error.png) |

| History, 20 readings per page |
|---|
| ![History page](docs/screenshots/history.png) |

## What you need

- Node.js 22.12 or newer
- PostgreSQL 14 or newer, running on your computer

On a Mac, PostgreSQL can be installed with Homebrew:

```bash
brew install postgresql@17
brew services start postgresql@17
export PATH="$(brew --prefix postgresql@17)/bin:$PATH"
```

## 1. Install

```bash
git clone https://github.com/Naveen-PSG/sweety-glucose-tracker.git
cd sweety-glucose-tracker
npm install --prefix server
npm install --prefix client
```

## 2. Set up the database

Create one database for the app and one for the tests:

```bash
createdb sweety
createdb sweety_test
```

Copy the example settings:

```bash
cp server/.env.example server/.env
```

Open `server/.env` and set `JWT_SECRET` to any long random text. If your
PostgreSQL needs a username and password, add them to both database URLs, for
example `postgres://user:password@localhost:5432/sweety`.

Create the tables and add the demo user:

```bash
cd server
npm run migrate
npm run seed
```

The seed script adds readings from the 1st of last month until today. It is safe
to run again.

**Demo login:** `demo@sweety.test` / `Demo@1234`

## 3. Run the app

Use two terminals, both starting in the project folder.

```bash
cd server
npm run dev
```

```bash
cd client
npm run dev
```

Open http://localhost:5173.

The server uses port 4000. If you change `PORT` in `server/.env`, change the
address in `client/vite.config.js` too.

## 4. Run the tests

The server tests need the test database. The client tests need no database.

```bash
cd server
npm test
```

```bash
cd client
npm test
```

The server tests use `TEST_DATABASE_URL` and delete everything in that database. They
refuse to run if it is the same as `DATABASE_URL`.

## API

Every route except register and login needs an `Authorization: Bearer <token>`
header. Dates use the format `YYYY-MM-DD`.

| Method | Path | What it does |
|---|---|---|
| POST | `/auth/register` | Create an account and get a token |
| POST | `/auth/login` | Log in and get a token |
| GET | `/readings` | List your readings, newest first (see the options below) |
| POST | `/readings` | Add a reading: `{ date, slot, value }` |
| PUT | `/readings/:id` | Edit a reading |
| DELETE | `/readings/:id` | Delete a reading |
| GET | `/reports/daily?date=` | The selected date, with its readings |
| GET | `/reports/month-to-date?date=` | 1st of the month to the selected date |
| GET | `/reports/monthly?date=` | The whole previous month |

Options for `GET /readings`, which can be combined:

- `?date=` for one day, or `?from=` and `?to=` for a range
- `?page=1&limit=20` for one page. The reply then also has `page`, `limit` and
  `total`. The limit can be from 1 to 100. Without `page` or `limit`, all matching
  readings are returned.

The slots are `morning_fasting`, `after_breakfast`, `after_lunch` and
`after_dinner`. Errors look like this, where `field` is optional:

```json
{ "error": { "message": "Date cannot be in the future.", "field": "date" } }
```

## Project structure

```
server/src/routes/      login, readings and reports routes
server/src/validation.js   rules for a reading
server/src/dates.js        date checks and report date ranges
server/src/schema.sql      database tables
server/tests/              API and unit tests
client/src/pages/          one file per page
client/src/components/     form, list, report card and charts
client/tests/              reading form tests
```

## Notes

### Assumptions

- **"Monthly" is the month before the selected date.** For 10 January 2027 it
  shows 1–31 December 2026.
- **"Today" is based on India time.** Otherwise a server running on UTC would
  reject today's date early in the morning in India. It is set by `APP_TIMEZONE`
  in the server and `TIMEZONE` in `client/src/dates.js`.
- **The 4-a-day limit is checked before the duplicate slot.** With 4 slots, a
  fifth reading always repeats a slot, so the limit message would otherwise never
  appear.
- **The database also stops duplicates.** A unique constraint on user, date and
  slot covers two requests arriving at the same moment.
- **Another user's reading returns 404**, so the API does not reveal that it exists.
- Passwords need at least 8 characters.
- **The monthly chart is split by time slot**, all on the same scale. The slots after
  meals have similar values, so four lines on one chart would be hard to read.

### What I would improve with more time

- Frontend tests for the other pages
- Keep the login token in an httpOnly cookie instead of `localStorage`
- Limit repeated login attempts, and add a password reset
- A timezone setting for each user
- Docker Compose for easier setup
