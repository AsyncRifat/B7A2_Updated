# DevPulse

> Internal Tech Issue & Feature Tracker — a collaborative platform for software teams to report bugs, suggest features, and coordinate resolutions.

## Links

| Resource | URL |
|----------|-----|
| Live API | [https://dev-pulse-one-delta.vercel.app/](https://dev-pulse-one-delta.vercel.app/) |
| GitHub Repo | [https://github.com/AsyncRifat/B7A2_Updated](https://github.com/AsyncRifat/B7A2_Updated) |
| Interview Video | [Google Drive](https://drive.google.com/file/d/1JnTa1JrlIjZuoIyu27TBWJSabC4NWU1O/view) |

## Features

- User registration and login with JWT authentication
- Role-based access control (`contributor`, `maintainer`)
- Create, read, update, and delete issues
- Filter and sort issues by type, status, and date
- Reporter details included without SQL JOINs
- Password hashing with bcrypt
- PostgreSQL with raw SQL queries (no ORM)

## Tech Stack

| Technology | Usage |
|------------|-------|
| Node.js | Runtime |
| TypeScript | Type-safe backend |
| Express.js | REST API |
| PostgreSQL | Relational database |
| pg | Native PostgreSQL driver |
| bcryptjs | Password hashing |
| jsonwebtoken | JWT auth |
| Vercel | Deployment |

## Project Structure

```
src/
├── config/          # Environment configuration
├── db/              # Database pool & table setup
├── middleware/      # JWT auth middleware
├── modules/
│   ├── users/       # Auth (signup, login)
│   └── issues/      # Issues CRUD
├── types/           # Shared types
├── utility/         # Response helpers
├── app.ts           # Express app
└── server.ts        # Server entry point
```

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/AsyncRifat/B7A2_Updated.git
cd B7A2_Updated
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create `.env` file

```env
DB_CONNECTION=your_postgresql_connection_string
PORT=3000
JWT_SECRET=your_jwt_secret_key
```

### 4. Run the server

```bash
# Development
npm run dev

# Production build
npm run build
npm start
```

## Database Schema

### `users`

| Column | Type | Notes |
|--------|------|-------|
| id | SERIAL PRIMARY KEY | Auto-increment |
| name | VARCHAR | Display name |
| email | VARCHAR UNIQUE | Login email |
| password | TEXT | Hashed, never returned |
| role | VARCHAR | `contributor` (default) or `maintainer` |
| created_at | TIMESTAMP | Auto on insert |
| updated_at | TIMESTAMP | Auto on update |

### `issues`

| Column | Type | Notes |
|--------|------|-------|
| id | SERIAL PRIMARY KEY | Auto-increment |
| title | VARCHAR(150) | Required |
| description | TEXT | Required |
| type | VARCHAR | `bug` or `feature_request` |
| status | VARCHAR | `open` (default), `in_progress`, `resolved` |
| reporter_id | INTEGER | References `users.id` (app-level validation) |
| created_at | TIMESTAMP | Auto on insert |
| updated_at | TIMESTAMP | Auto on update |

## API Endpoints

Base URL (live): `https://dev-pulse-one-delta.vercel.app`

### Auth

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/signup` | Public | Register new user |
| POST | `/api/auth/login` | Public | Login and get JWT |

### Issues

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/issues` | Authenticated | Create issue |
| GET | `/api/issues` | Public | Get all issues (sort/filter) |
| GET | `/api/issues/:id` | Public | Get single issue |
| PATCH | `/api/issues/:id` | Authenticated | Update issue |
| DELETE | `/api/issues/:id` | Maintainer only | Delete issue |

### Query Parameters (GET `/api/issues`)

| Param | Values | Default |
|-------|--------|---------|
| sort | `newest`, `oldest` | `newest` |
| type | `bug`, `feature_request` | — |
| status | `open`, `in_progress`, `resolved` | — |

### Auth Header

Protected routes require:

```
Authorization: <JWT_TOKEN>
```

## Quick Test Checklist

Use Postman or curl against the live URL.

1. **Health check**
   - `GET /` → should return `{"message":"DevPulse","author":"Ibrahim Rifat"}`

2. **Signup**
   - `POST /api/auth/signup`
   - Body: `{ "name", "email", "password", "role": "contributor" }`
   - Expect: `201` + user data (no password)

3. **Login**
   - `POST /api/auth/login`
   - Body: `{ "email", "password" }`
   - Expect: `200` + `token` and `user`

4. **Create issue** (use token from login)
   - `POST /api/issues`
   - Header: `Authorization: <token>`
   - Body: `{ "title", "description", "type": "bug" }`
   - Expect: `201` + issue with `reporter_id` from JWT

5. **Get all issues**
   - `GET /api/issues?sort=newest&type=bug`
   - Expect: `200` + array with nested `reporter` object

6. **Get single issue**
   - `GET /api/issues/1`
   - Expect: `200` + issue with `reporter` object

7. **Update issue** (contributor: own open issue only)
   - `PATCH /api/issues/1`
   - Header: `Authorization: <token>`
   - Body: `{ "title", "description", "type" }`
   - Expect: `200` + updated issue

8. **Delete issue** (maintainer only)
   - `DELETE /api/issues/1`
   - Header: `Authorization: <maintainer_token>`
   - Expect: `200` + `"Issue deleted successfully"`

## Author

**Ibrahim Rifat**
