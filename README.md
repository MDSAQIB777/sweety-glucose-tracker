# Sweety – Blood Glucose Tracker

React, Node/Express and PostgreSQL app to record up to 4 glucose readings a day and view reports.

## Requirements
Node.js 18.20+ (tested on 18.20) and PostgreSQL

## Setup
```bash
git clone https://github.com/MDSAQIB777/sweety-glucose-tracker.git
cd sweety-glucose-tracker
psql -U postgres -c "CREATE DATABASE glucose_tracker;"
psql -U postgres -d glucose_tracker -f server/db/schema.sql
No psql on PATH? Create the database in pgAdmin and run server/db/schema.sql in the Query Tool.
```
Copy `.env.example` to `.env` in the project root and fill in the values.

## Run
Server (port 5000):
```bash
cd server
npm install
npm run seed
npm start
```
Client (second terminal, http://localhost:5173):
```bash
cd client
npm install
npm run dev
```
Demo login: `demo@sweety.app` / `Demo@1234`

## Tests
```bash
cd server
npm test
```
Tests use the configured database, and delete the temporary users they create.

## Screenshots
See the [screenshots](./screenshots) folder.

## Notes
**Assumptions**
- "Today" for the future-date check is Indian time (Asia/Kolkata).
- One reading per slot, enforced by a database unique constraint.
- Monthly report means the calendar month before the selected date.

**With more time**
- Charts, pagination and Docker setup
- Frontend tests and a separate test database
- httpOnly cookie instead of localStorage for the token
- Rate limiting on login
- Per-user timezones