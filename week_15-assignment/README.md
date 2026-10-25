# Blog API

> A production-ready RESTful Blog API built with **Node.js**, **Express**, and **MongoDB**, following the **MVC** pattern. Includes JWT authentication (access + refresh), role-based authorization, posts with drafts/publishing, nested comments, full-text search, and a hardened security stack.

[![Node.js](https://img.shields.io/badge/node-%3E%3D18-brightgreen)](https://nodejs.org)
[![Express](https://img.shields.io/badge/express-4.x-blue)](https://expressjs.com)
[![MongoDB](https://img.shields.io/badge/mongodb-7.x-green)](https://www.mongodb.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

---

## Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [Tech Stack](#tech-stack)
4. [Project Structure](#project-structure)
5. [Architecture](#architecture)
6. [Getting Started](#getting-started)
   - [Prerequisites](#prerequisites)
   - [Installation](#installation)
   - [Environment Variables](#environment-variables)
   - [Running Locally](#running-locally)
   - [Running with Docker](#running-with-docker)
7. [API Reference](#api-reference)
   - [Base URL & Conventions](#base-url--conventions)
   - [Response Envelope](#response-envelope)
   - [Error Format](#error-format)
   - [Status Codes](#status-codes)
   - [Authentication Flow](#authentication-flow)
   - [Auth Endpoints](#auth-endpoints)
   - [Post Endpoints](#post-endpoints)
   - [Comment Endpoints](#comment-endpoints)
   - [Health Check](#health-check)
8. [Data Models](#data-models)
   - [User](#user)
   - [Post](#post)
   - [Comment](#comment)
9. [Middleware Stack](#middleware-stack)
10. [Authentication & Authorization](#authentication--authorization)
11. [Validation Rules](#validation-rules)
12. [Security](#security)
13. [Rate Limiting](#rate-limiting)
14. [Logging](#logging)
15. [Testing](#testing)
16. [Deployment](#deployment)
    - [Docker](#docker)
    - [Environment Checklist](#environment-checklist)
    - [Reverse Proxy & TLS](#reverse-proxy--tls)
    - [Scaling Considerations](#scaling-considerations)
17. [Quick cURL Examples](#quick-curl-examples)
18. [Scripts Reference](#scripts-reference)
19. [Troubleshooting](#troubleshooting)
20. [FAQ](#faq)
21. [Roadmap](#roadmap)
22. [Contributing](#contributing)
23. [License](#license)

---

## Overview

The Blog API is a self-contained backend service that powers a blogging platform. It exposes a JSON REST API for:

- **Users** to register, log in, and manage their profile
- **Authors** to write, edit, publish, and delete posts
- **Readers** to browse published posts and leave nested comments
- **Admins** to moderate all content

It is designed to be **deployed as-is** behind a reverse proxy or as a Docker container. Every request passes through a hardened middleware stack (Helmet, CORS, rate limiting, sanitization, validation, centralized error handling), and every response follows a consistent envelope.

The codebase follows **MVC**:

- **Models** — Mongoose schemas (data layer)
- **Views** — N/A (JSON API; `ApiResponse` shapes the output)
- **Controllers** — request handlers orchestrating models and returning responses
- **Routes** — thin routers wiring URLs → middleware → controllers

`server.js` lives at the **project root** and owns runtime concerns (DB connection, HTTP server, graceful shutdown). `src/app.js` exports a pure Express instance for testability.

---

## Features

| Category | Highlights |
|---|---|
| **Auth** | JWT access + refresh tokens, refresh revocation on logout, role field (`user`/`admin`) |
| **Posts** | Create, read, update, delete; `draft` / `published` status; auto slug generation; view counter; full-text search; pagination; tag filter |
| **Comments** | Nested (parent/child), soft-delete (`[deleted]`), per-post listing, comment counter on post |
| **Authorization** | Authors edit/delete their own posts; admins edit/delete any; drafts hidden from non-authors |
| **Validation** | `express-validator` schemas on every write endpoint; structured 400 responses |
| **Security** | Helmet headers, CORS allowlist, NoSQL injection sanitization, HPP guard, `10kb` body limit, bcrypt cost 12 |
| **Resilience** | Global + auth-scoped rate limiting, graceful shutdown (`SIGTERM`/`SIGINT`/uncaught), centralized error handler |
| **Observability** | Winston structured logging, `morgan` HTTP logs piped into Winston, `/health` endpoint |
| **Ops** | Docker multi-stage build, non-root user, healthcheck, docker-compose with Mongo, env-driven config |
| **DX** | MVC layout, async error wrapper, `ApiError`/`ApiResponse` helpers, consistent JSON envelope |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js ≥ 18 |
| Framework | Express 4 |
| Database | MongoDB 7 (via Mongoose 8) |
| Auth | `jsonwebtoken` (HS256), `bcryptjs` |
| Validation | `express-validator` |
| Security | `helmet`, `cors`, `express-rate-limit`, `express-mongo-sanitize`, `hpp` |
| Logging | `winston`, `morgan` |
| Perf | `compression` |
| Config | `dotenv` |
| Testing | `jest`, `supertest` |
| Linting | `eslint` |
| Container | Docker (multi-stage, Alpine) + docker-compose |

---

## Project Structure

```
blog-api/
├── server.js                    # Entry point: DB connect, HTTP server, graceful shutdown
├── package.json
├── Dockerfile                   # Multi-stage (dev / production)
├── docker-compose.yml           # API + MongoDB
├── .env.example
├── .dockerignore
├── .gitignore
├── README.md
└── src/
    ├── app.js                   # Pure Express app (no listen)
    ├── config/
    │   ├── index.js             # Loads .env, exports typed config
    │   └── database.js          # Mongoose connect/disconnect
    ├── controllers/             # C in MVC
    │   ├── authController.js
    │   ├── postController.js
    │   └── commentController.js
    ├── middleware/
    │   ├── auth.js              # protect, authorize
    │   ├── errorHandler.js      # notFound, errorHandler (4-arg)
    │   ├── rateLimiter.js       # generalLimiter, authLimiter
    │   └── validate.js          # express-validator error collector
    ├── models/                  # M in MVC
    │   ├── User.js
    │   ├── Post.js
    │   └── Comment.js
    ├── routes/
    │   ├── index.js             # Mounts all routers under /api/v1
    │   ├── authRoutes.js
    │   ├── postRoutes.js
    │   └── commentRoutes.js
    ├── utils/
    │   ├── ApiError.js          # Typed error with statusCode/errors
    │   ├── ApiResponse.js       # ok / created / noContent helpers
    │   ├── asyncHandler.js      # Promise wrapper → next(err)
    │   ├── jwt.js               # sign/verify access & refresh tokens
    │   └── logger.js            # Winston logger
    └── validations/
        ├── authValidation.js
        ├── postValidation.js
        └── commentValidation.js
```

### Why `server.js` is at the root

- **`src/app.js`** is a *pure* Express app — no `listen`, no DB, no signal handlers. This makes it directly importable in tests (`supertest(app)` binds an ephemeral port).
- **`server.js`** owns runtime concerns. Keeping it at the project root makes the entrypoint obvious to Node (`main`), Docker (`CMD`), PM2, systemd, and new contributors.

---

## Architecture

### Request Lifecycle

```
Client
  │
  ▼
[helmet] [cors]                 ← security headers, origin check
  │
  ▼
[express.json] [urlencoded]     ← body parsing, 10kb limit
  │
  ▼
[mongo-sanitize] [hpp]          ← strip $ / . , collapse dup params
  │
  ▼
[compression] [morgan]          ← gzip, HTTP log → Winston
  │
  ▼
[generalLimiter]                ← /api/v1 rate limit
  │
  ▼
Router ──► [protect] ──► [validation schemas] ──► [validate] ──► Controller ──► Model ──► MongoDB
                                                                       │
                                                                       ▼
                                                                  ApiResponse
  │
  ▼
[notFound] [errorHandler]       ← only hit when something throws
  │
  ▼
Client (JSON envelope)
```

### Separation of Concerns

| Concern | Lives in |
|---|---|
| HTTP wire format | `app.js`, `middleware/`, `utils/ApiResponse.js` |
| Business rules | `controllers/` |
| Persistence | `models/` |
| Cross-cutting (auth, validation, errors) | `middleware/` |
| Configuration | `config/index.js` |
| Runtime / lifecycle | `server.js` |

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 18 (`node -v`)
- **npm** ≥ 9
- **MongoDB** 7 — either:
  - local (`mongod`), or
  - Docker (`docker run -d -p 27017:27017 mongo:7`), or
  - MongoDB Atlas connection string
- *(Optional)* Docker + Docker Compose for containerized runs

### Installation

```bash
git clone <your-repo-url>
cd blog-api
npm install
```

### Environment Variables

```bash
cp .env.example .env
```

Edit `.env`:

```env
NODE_ENV=development
PORT=5000
API_PREFIX=/api/v1

MONGODB_URI=mongodb://localhost:27017/blog_api

JWT_SECRET=replace-with-64-char-hex
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=replace-with-another-64-char-hex
JWT_REFRESH_EXPIRES_IN=30d

CORS_ORIGIN=*

RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100

LOG_LEVEL=info
```

Generate secure secrets:

```bash
openssl rand -hex 64
openssl rand -hex 64
```

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | no | `development` | One of `development` / `production` / `test` |
| `PORT` | no | `5000` | HTTP port |
| `API_PREFIX` | no | `/api/v1` | Mount point for all routes |
| `MONGODB_URI` | **yes** | — | MongoDB connection string |
| `JWT_SECRET` | **yes** | — | Access token signing key |
| `JWT_EXPIRES_IN` | no | `7d` | Access token TTL |
| `JWT_REFRESH_SECRET` | **yes** | — | Refresh token signing key |
| `JWT_REFRESH_EXPIRES_IN` | no | `30d` | Refresh token TTL |
| `CORS_ORIGIN` | no | `*` | Comma-separated allowed origins |
| `RATE_LIMIT_WINDOW_MS` | no | `900000` | General rate-limit window (15 min) |
| `RATE_LIMIT_MAX` | no | `100` | General rate-limit max requests/window |
| `LOG_LEVEL` | no | `info` | Winston log level |

> ⚠️ **Never commit `.env`.** `.gitignore` and `.dockerignore` already exclude it.

### Running Locally

```bash
# Development (nodemon, hot reload)
npm run dev

# Production (no reload)
npm start
```

Server:

- Health: `http://localhost:5000/health`
- API root: `http://localhost:5000/api/v1`
- Logs on stdout (colorized in dev, JSON in prod)

### Running with Docker

```bash
# 1. Provide secrets to compose
export JWT_SECRET=$(openssl rand -hex 64)
export JWT_REFRESH_SECRET=$(openssl rand -hex 64)

# 2. Build + start API and MongoDB
docker compose up --build -d

# 3. Logs
docker compose logs -f api

# 4. Stop
docker compose down
```

Compose starts:

- `api` — production build on `:5000`
- `mongo` — internal-only (not published to the host) with a persistent `mongo-data` volume

---

## API Reference

### Base URL & Conventions

```
http://<host>:<port><API_PREFIX>
```

Default: `http://localhost:5000/api/v1`

Conventions:

- All request bodies are `application/json` unless noted.
- All responses are JSON except `204 No Content`.
- Auth is `Authorization: Bearer <accessToken>`.
- Timestamps are ISO 8601 (`createdAt`, `updatedAt`, `publishedAt`).
- IDs are 24-char MongoDB ObjectIds.
- Pagination uses `page` (1-based) and `limit` (1–100).

### Response Envelope

**Success**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Success",
  "data": { }
}
```

`201 Created` uses the same envelope with `statusCode: 201`.

**No content** — `204` with empty body.

### Error Format

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    "email: Valid email is required",
    "password: Password must be at least 8 characters"
  ]
}
```

In `NODE_ENV=development`, a `stack` property is appended. In production, stack traces are omitted.

**Error source mapping**

| Mongoose/JWT error | Mapped to |
|---|---|
| `ValidationError` | `400` with per-field messages |
| `CastError` | `400` — invalid `field: value` |
| Duplicate key (`E11000`) | `409` — `Duplicate value for <field>` |
| `JsonWebTokenError` | `401` — invalid token |
| `TokenExpiredError` | `401` — token expired |
| Anything else | `500` — Internal Server Error |

### Status Codes

| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 204 | No Content |
| 400 | Bad Request / Validation error |
| 401 | Unauthorized (missing/invalid token, bad creds) |
| 403 | Forbidden (authenticated but not allowed) |
| 404 | Not Found |
| 409 | Conflict (duplicate email, etc.) |
| 429 | Too Many Requests |
| 500 | Internal Server Error |

---

### Authentication Flow

```
1. POST /auth/register  → { user, accessToken, refreshToken }
2. POST /auth/login     → { user, accessToken, refreshToken }
3. Client stores tokens.
4. Attach access token on every request:
     Authorization: Bearer <accessToken>
5. On 401 (expired access):
     POST /auth/refresh { refreshToken } → new access + refresh
6. On logout:
     POST /auth/logout  (with access) → server clears stored refresh
```

**Token details**

| Token | Signed with | TTL | Payload |
|---|---|---|---|
| Access | `JWT_SECRET` | `7d` (configurable) | `{ id, role }` |
| Refresh | `JWT_REFRESH_SECRET` | `30d` (configurable) | `{ id }` |

The latest refresh token is persisted on the user document. **Refreshing rotates it**, and **logout revokes it** (`$unset refreshToken`). A revoked refresh cannot be reused.

---

### Auth Endpoints

#### `POST /auth/register`

Register a new user.

**Auth:** none
**Body**

```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "Password123"
}
```

**Validation**
- `name` — 2–50 chars
- `email` — valid, normalized, unique
- `password` — ≥ 8 chars, contains letters **and** digits

**Response `201`**

```json
{
  "success": true,
  "statusCode": 201,
  "message": "Registered successfully",
  "data": {
    "user": {
      "_id": "665f...",
      "name": "Jane Doe",
      "email": "jane@example.com",
      "role": "user",
      "createdAt": "2026-01-01T00:00:00.000Z",
      "updatedAt": "2026-01-01T00:00:00.000Z"
    },
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

**Errors**

| Status | When |
|---|---|
| `400` | Validation fails |
| `409` | Email already registered |
| `429` | Auth rate limit exceeded |

---

#### `POST /auth/login`

**Auth:** none
**Body**

```json
{ "email": "jane@example.com", "password": "Password123" }
```

**Response `200`** — same shape as register.

**Errors**

| Status | When |
|---|---|
| `400` | Missing email/password |
| `401` | Invalid credentials |
| `429` | Auth rate limit exceeded |

> The response is identical for *unknown email* and *wrong password* to avoid user enumeration.

---

#### `POST /auth/refresh`

Exchange a refresh token for a new pair (rotation).

**Auth:** none
**Body**

```json
{ "refreshToken": "eyJ..." }
```

**Response `200`**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Token refreshed",
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

**Errors**

| Status | When |
|---|---|
| `400` | `refreshToken` missing |
| `401` | Invalid, expired, or revoked refresh token |

---

#### `POST /auth/logout`

Revoke the stored refresh token.

**Auth:** ✅ Bearer access token
**Body:** none

**Response `200`**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Logged out successfully",
  "data": null
}
```

---

#### `GET /auth/me`

Return the authenticated user.

**Auth:** ✅

**Response `200`**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Success",
  "data": {
    "_id": "665f...",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "role": "user",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z"
  }
}
```

---

### Post Endpoints

#### `GET /posts`

List posts.

**Auth:** optional (Bearer)
**Query**

| Param | Type | Default | Notes |
|---|---|---|---|
| `page` | int ≥ 1 | `1` | Pagination |
| `limit` | int 1–100 | `10` | Page size |
| `status` | `draft`\|`published` | `published` | Ignored unless author or admin |
| `author` | ObjectId | — | Filter by author |
| `tag` | string | — | Filter by tag (lowercased) |
| `q` | string | — | Full-text search (title, content, tags) |

**Response `200`**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Success",
  "data": {
    "posts": [
      {
        "_id": "665f...",
        "title": "Hello World",
        "slug": "hello-world-lz3k9x",
        "content": "…",
        "excerpt": "…",
        "tags": ["intro"],
        "status": "published",
        "author": { "_id": "665e...", "name": "Jane Doe", "email": "jane@example.com" },
        "publishedAt": "2026-01-01T00:00:00.000Z",
        "views": 12,
        "commentCount": 3,
        "createdAt": "…",
        "updatedAt": "…"
      }
    ],
    "pagination": { "page": 1, "limit": 10, "total": 42, "pages": 5 }
  }
}
```

**Visibility rules**

| Caller | Sees |
|---|---|
| Anonymous | `published` only |
| User (self) | Own `draft` + `published`; others’ `published` |
| Admin | Everything |

---

#### `POST /posts`

**Auth:** ✅

**Body**

```json
{
  "title": "Hello World",
  "content": "This is my first post on the platform...",
  "excerpt": "Optional short summary",
  "tags": ["intro", "nodejs"],
  "status": "published"
}
```

**Validation**
- `title` — 3–200 chars
- `content` — ≥ 10 chars
- `excerpt` — ≤ 500 chars (optional)
- `tags` — array of strings (optional)
- `status` — `draft` \| `published` (default `draft`)

`slug` is auto-generated from `title` + a short timestamp suffix. `publishedAt` is set automatically on first publish.

**Response `201`** — the created post.

---

#### `GET /posts/:id`

**Auth:** optional
**Notes**

- `published` → any caller; increments `views`.
- `draft` → only author or admin, otherwise `404`.

---

#### `GET /posts/slug/:slug`

**Auth:** none (published only)

Fetch by slug. Increments `views`. Drafts → `404`.

---

#### `PATCH /posts/:id`

**Auth:** ✅ (author or admin)

**Body** — any subset of `title`, `content`, `excerpt`, `tags`, `status`.

**Behavior**

- Changing `title` regenerates `slug`.
- Transitioning to `published` sets `publishedAt` if unset.

**Errors:** `403` if not author/admin; `404` if missing.

---

#### `DELETE /posts/:id`

**Auth:** ✅ (author or admin)

Deletes the post **and all its comments**. Returns `200` with `data: null`.

---

### Comment Endpoints

#### `GET /posts/:id/comments`

List non-deleted comments for a post, oldest first.

**Auth:** none
**Response `200`**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Success",
  "data": [
    {
      "_id": "6660...",
      "content": "Nice post!",
      "post": "665f...",
      "author": { "_id": "665e...", "name": "Jane Doe" },
      "parent": null,
      "isDeleted": false,
      "createdAt": "…",
      "updatedAt": "…"
    }
  ]
}
```

---

#### `POST /posts/:id/comments`

**Auth:** ✅
**Body**

```json
{
  "content": "Nice post!",
  "parent": "6660..."   // optional — reply to another comment on same post
}
```

**Validation**
- `content` — 1–1000 chars
- `parent` (optional) — must be a comment on the **same** post

The post must be `published`. On success the post’s `commentCount` is incremented.

**Response `201`** — the created comment, with `author` populated (`name`).

---

#### `GET /comments?postId=<id>`

Alternate listing endpoint (same output as the nested route). `postId` is required.

---

#### `DELETE /comments/:id`

**Auth:** ✅

**Allowed for:** the comment’s author, the post’s author, or an admin.

Soft-deletes: sets `isDeleted: true`, `content: "[deleted]"`, decrements post’s `commentCount`. Returns `200` with `data: null`.

---

### Health Check

#### `GET /health`

**Auth:** none
**Response `200`**

```json
{ "status": "ok", "uptime": 1234.56 }
```

Used by the Docker `HEALTHCHECK` and load balancers.

---

## Data Models

### User

| Field | Type | Notes |
|---|---|---|
| `name` | String | 2–50, trimmed, required |
| `email` | String | unique, lowercase, validated, required |
| `password` | String | bcrypt hash (cost 12), `select: false` |
| `role` | String | `user` \| `admin` (default `user`) |
| `refreshToken` | String | latest refresh token, `select: false` |
| `createdAt`, `updatedAt` | Date | auto (timestamps) |

`toJSON()` strips `password`, `refreshToken`, `__v`.

### Post

| Field | Type | Notes |
|---|---|---|
| `title` | String | 3–200, required |
| `slug` | String | unique, auto-generated |
| `content` | String | ≥ 10, required |
| `excerpt` | String | ≤ 500, optional |
| `tags` | String[] | lowercased, trimmed |
| `status` | String | `draft` \| `published` (indexed) |
| `author` | ObjectId → User | required, indexed |
| `publishedAt` | Date | set on first publish |
| `views` | Number | incremented on read |
| `commentCount` | Number | incremented/decremented with comments |

**Indexes:** text on `title, content, tags`; single on `status`, `author`, unique on `slug`.

### Comment

| Field | Type | Notes |
|---|---|---|
| `content` | String | 1–1000, required |
| `post` | ObjectId → Post | required, indexed |
| `author` | ObjectId → User | required |
| `parent` | ObjectId → Comment | nullable (for replies) |
| `isDeleted` | Boolean | soft-delete flag |

`toJSON()` strips `__v`.

---

## Middleware Stack

Ordered as applied in `src/app.js`:

| # | Middleware | Scope | Purpose |
|---|---|---|---|
| 1 | `helmet()` | global | Security headers (CSP, HSTS, X-Frame-Options, …) |
| 2 | `cors({ origin, credentials })` | global | Origin allowlist |
| 3 | `express.json({ limit: '10kb' })` | global | JSON body parser with size limit |
| 4 | `express.urlencoded({ extended: true, limit: '10kb' })` | global | Form body parser |
| 5 | `mongoSanitize()` | global | Strip `$` / `.` from input (NoSQL injection) |
| 6 | `hpp()` | global | Collapse duplicate query params |
| 7 | `compression()` | global | Gzip responses |
| 8 | `morgan(...)` | global (skipped in test) | HTTP request log → Winston |
| 9 | `generalLimiter` | `/api/v1` | Rate limit |
| 10 | `authLimiter` | `/auth/register`, `/auth/login` | Stricter auth rate limit |
| 11 | `protect` | protected routes | JWT auth → `req.user` |
| 12 | `authorize(...roles)` | available (not wired by default) | Role gate |
| 13 | validation schemas | per route | `express-validator` rules |
| 14 | `validate` | after schemas | Collect errors → `ApiError(400)` |
| 15 | route-local `(req,res,next)` | `POST /posts/:id/comments` | Inject `req.body.postId` from params |
| 16 | `notFound` | last | Route miss → `404` |
| 17 | `errorHandler` | last (4-arg) | Central error mapping + JSON output |

---

## Authentication & Authorization

### `protect`

- Extracts `Bearer <token>` from `Authorization`.
- Verifies with `JWT_SECRET`.
- Loads user; attaches to `req.user`.
- Rejects `401` if missing, invalid, expired, or user deleted.

### `authorize(...roles)`

- Must be used **after** `protect`.
- Rejects `403` when `req.user.role` is not in the allowlist.
- Exported but not wired by default — use it when you add admin-only endpoints, e.g.:

```js
router.delete('/:id', protect, authorize('admin'), controller.destroy);
```

### Ownership rules

| Action | Author | Admin | Other user | Anonymous |
|---|---|---|---|---|
| Read published | ✅ | ✅ | ✅ | ✅ |
| Read draft | ✅ | ✅ | ❌ (404) | ❌ (404) |
| Create post | ✅ | ✅ | ✅ | ❌ |
| Edit/delete post | ✅ | ✅ | ❌ (403) | ❌ (401) |
| Create comment | ✅ | ✅ | ✅ | ❌ |
| Delete comment | ✅ | ✅ | ✅ if post owner | ❌ |

---

## Validation Rules

**Auth**

| Field | Rule |
|---|---|
| `name` | 2–50 chars, trimmed |
| `email` | valid email, normalized, unique |
| `password` | ≥ 8 chars, must contain letters and digits |

**Post**

| Field | Rule |
|---|---|
| `title` | 3–200 chars |
| `content` | ≥ 10 chars |
| `excerpt` | ≤ 500 chars |
| `tags` | array |
| `status` | `draft` \| `published` |
| `:id` | valid ObjectId |

**Comment**

| Field | Rule |
|---|---|
| `content` | 1–1000 chars |
| `postId` | valid ObjectId |
| `parent` | `null` or valid ObjectId on same post |
| `:id` | valid ObjectId |

**Query**

| Param | Rule |
|---|---|
| `page` | int ≥ 1 |
| `limit` | int 1–100 |
| `status` | `draft` \| `published` |
| `author` | valid ObjectId |

All validated fields produce `400` with a `errors: [...]` array on failure.

---

## Security

| Threat | Mitigation |
|---|---|
| Password leaks | bcrypt cost 12; `password` never serialized |
| Token theft | Short access TTL; refresh rotation; revocation on logout |
| Credential stuffing | `authLimiter` (10/15min per IP on auth routes) |
| DoS via large bodies | `json`/`urlencoded` limit `10kb` |
| NoSQL injection | `express-mongo-sanitize` |
| HTTP Parameter Pollution | `hpp` |
| XSS | Helmet headers + JSON-only output |
| Clickjacking | `X-Frame-Options` via Helmet |
| MIME sniffing | `X-Content-Type-Options: nosniff` via Helmet |
| Enumeration via login | Same `401` message + timing neutral |
| Error leakage | Stack only in `development`; 5xx logged server-side only |
| CORS misuse | Explicit `CORS_ORIGIN` allowlist |
| Container privilege | Docker runs as non-root `nodejs` user |

**Production checklist**

- [ ] `NODE_ENV=production`
- [ ] Strong, distinct `JWT_SECRET` and `JWT_REFRESH_SECRET` (≥ 64 hex chars)
- [ ] `CORS_ORIGIN` restricted to your frontend domain(s)
- [ ] MongoDB requires authentication and is not publicly exposed
- [ ] TLS terminated at the reverse proxy; `app.set('trust proxy', 1)` if behind a proxy
- [ ] Secrets injected via env/secret manager, not committed
- [ ] `LOG_LEVEL` appropriate (typically `info`)
- [ ] Backups and monitoring for MongoDB

---

## Rate Limiting

| Limiter | Scope | Window | Max |
|---|---|---|---|
| `generalLimiter` | `/api/v1/*` | `RATE_LIMIT_WINDOW_MS` (default 15 min) | `RATE_LIMIT_MAX` (default 100) |
| `authLimiter` | `/auth/register`, `/auth/login` | 15 min | 10 |

Headers returned: `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`.

`429` body:

```json
{
  "success": false,
  "statusCode": 429,
  "message": "Too many requests, please try again later."
}
```

When behind a reverse proxy, set `app.set('trust proxy', 1)` so rate-limit keys use the real client IP (`X-Forwarded-For`).

---

## Logging

**Winston** — application logs (startup, DB events, 5xx errors).  
**Morgan** — HTTP access logs, piped into Winston’s stream.

| Env | Format | Level |
|---|---|---|
| development | colorized simple | `LOG_LEVEL` (default `info`) |
| production | JSON | `LOG_LEVEL` |
| test | disabled (morgan skipped) | `LOG_LEVEL` |

Sample production line:

```json
{"level":"info","message":"GET /api/v1/posts 200 3.412 ms - 812","service":"blog-api","timestamp":"2026-01-01T00:00:00.000Z"}
```

---

## Testing

The app is exported without `listen`, making it easy to test with `supertest`.

Example test (`tests/auth.test.js`):

```js
const request = require('supertest');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/database');

beforeAll(connectDB);
afterAll(disconnectDB);

describe('Auth', () => {
  it('registers a user', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Jane', email: 'jane@test.io', password: 'Password123' });

    expect(res.status).toBe(201);
    expect(res.body.data.accessToken).toBeDefined();
    expect(res.body.data.user.password).toBeUndefined();
  });
});
```

Run:

```bash
npm test
```

> Point `MONGODB_URI` at a dedicated test database (e.g. `blog_api_test`) via a `.env.test`, or use `mongodb-memory-server` for full isolation.

---

## Deployment

### Docker

Multi-stage `Dockerfile`:

- **development** — `npm install` + source, runs `nodemon`
- **production** — `npm ci --only=production`, copies `server.js` + `src/`, runs as non-root `nodejs`, includes `HEALTHCHECK`, uses `dumb-init` as PID 1 for signal forwarding

```bash
docker build -t blog-api .
docker run --rm -p 5000:5000 \
  -e MONGODB_URI="mongodb://host.docker.internal:27017/blog_api" \
  -e JWT_SECRET="$(openssl rand -hex 64)" \
  -e JWT_REFRESH_SECRET="$(openssl rand -hex 64)" \
  -e NODE_ENV=production \
  blog-api
```

Compose (API + Mongo):

```bash
export JWT_SECRET=$(openssl rand -hex 64)
export JWT_REFRESH_SECRET=$(openssl rand -hex 64)
docker compose up --build -d
```

### Environment Checklist

| Item | Where |
|---|---|
| Secrets | env vars / secret manager |
| MongoDB URI | env var |
| `NODE_ENV=production` | env var |
| `CORS_ORIGIN` | env var (frontend domain) |
| `trust proxy` | `app.set('trust proxy', 1)` when behind proxy |
| TLS | reverse proxy |
| Process manager | Docker / PM2 / systemd |

### Reverse Proxy & TLS

Example Nginx snippet:

```nginx
server {
  listen 443 ssl http2;
  server_name api.example.com;

  ssl_certificate     /etc/ssl/api.crt;
  ssl_certificate_key /etc/ssl/api.key;

  location / {
    proxy_pass http://127.0.0.1:5000;
    proxy_http_version 1.1;
    proxy_set_header Host              $host;
    proxy_set_header X-Real-IP         $remote_addr;
    proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

Then in `src/app.js`:

```js
app.set('trust proxy', 1);
```

### Scaling Considerations

- **Stateless API** — horizontal scaling works: put N replicas behind a load balancer.
- **Rate limiting** — default in-memory store is per-instance. For multi-replica, use a shared store (Redis via `rate-limit-redis`).
- **Sessions** — none; JWTs are stateless. The *only* stateful bit is the stored refresh token on `User`, so revocation applies across replicas via MongoDB.
- **Full-text search** — `$text` index is fine up to moderate scale; move to Atlas Search or Elasticsearch if needed.
- **Reads** — `views` increments are best-effort (`updateOne` fire-and-forget); for accuracy, queue or batch them.

---

## Quick cURL Examples

**Register**

```bash
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@example.com","password":"Password123"}'
```

**Login**

```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"jane@example.com","password":"Password123"}'
```

**Create post** (replace `TOKEN`)

```bash
curl -X POST http://localhost:5000/api/v1/posts \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title":"Hello World",
    "content":"My first post on the platform, hello everyone!",
    "tags":["intro"],
    "status":"published"
  }'
```

**List posts**

```bash
curl "http://localhost:5000/api/v1/posts?page=1&limit=10&tag=intro&q=hello"
```

**Get post by slug**

```bash
curl http://localhost:5000/api/v1/posts/slug/hello-world-lz3k9x
```

**Add comment**

```bash
curl -X POST http://localhost:5000/api/v1/posts/<POST_ID>/comments \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"content":"Nice post!"}'
```

**Refresh token**

```bash
curl -X POST http://localhost:5000/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"REFRESH_TOKEN"}'
```

---

## Scripts Reference

| Command | Description |
|---|---|
| `npm start` | Run production server (`node server.js`) |
| `npm run dev` | Run with nodemon (auto-reload) |
| `npm test` | Run Jest with coverage |
| `npm run lint` | ESLint check |
| `npm run lint:fix` | ESLint autofix |
| `docker compose up --build` | Build + start API + Mongo |
| `docker compose logs -f api` | Tail API logs |
| `docker compose down` | Stop + remove containers |

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `JWT_SECRET environment variable is required` | Missing env | Set `JWT_SECRET` (and `JWT_REFRESH_SECRET`) |
| `MongoDB connection error` | MongoDB not running / bad URI | Start Mongo; check `MONGODB_URI` |
| `401 Invalid or expired token` | Access token expired | Call `POST /auth/refresh` |
| `401 Refresh token revoked` | Already used/rotated or logged out | Log in again |
| `429` on auth | `authLimiter` hit | Wait 15 min or raise limit |
| `413 Payload Too Large` | Body > 10 kb | Raise the `express.json` limit or send less |
| `400 Validation failed` | Schema mismatch | Check `errors` array in response |
| `null` `req.query.tag` after two tags | `hpp` collapsed them | Send `?tag=a` once; extend `hpp` if needed |
| Rate limit shows `::1` behind proxy | `trust proxy` unset | `app.set('trust proxy', 1)` |
| Mongo sanitize mutates body unexpectedly | Keys with `$`/`.` | Use `mongoSanitize({ replaceWith: '_' })` |
| Docker container exits immediately | Healthcheck failing / bad env | `docker compose logs api` |

---

## FAQ

**Why `bcryptjs` instead of native `bcrypt`?**  
Identical algorithm and cost factor, but pure JS — no `node-gyp`/build toolchain, works on Alpine and CI out of the box. Swap to `bcrypt` if you need the C++ speed (add `python3 make g++` to the image).

**Why both access and refresh tokens?**  
Access tokens are short-lived (less blast radius if stolen); refresh tokens enable long sessions without re-login and can be revoked. Rotation on refresh prevents replay.

**Why is `server.js` at the root?**  
Makes the entrypoint obvious for Node (`main`), Docker (`CMD`), PM2, and systemd. `src/app.js` stays pure for `supertest`.

**Why soft-delete comments?**  
Preserves thread structure (replies to a deleted comment remain), while hiding content from readers.

**Can I add admin-only endpoints?**  
Yes — `authorize('admin')` is already exported. Example:

```js
router.get('/admin/stats', protect, authorize('admin'), statsController.show);
```

**How do I add a field to posts?**  
1. Add it to `models/Post.js` with validation.  
2. Add an `express-validator` rule in `validations/postValidation.js`.  
3. Allow it in `postController.updatePost`’s field allowlist.

**How do I test with `supertest` without a real DB?**  
Add `mongodb-memory-server` as a dev dependency and start it in `beforeAll`.

**Is there pagination metadata?**  
Yes — `data.pagination = { page, limit, total, pages }`.

---

## Roadmap

Ideas deliberately left out of the baseline (easy to add on top of this structure):

- [ ] Post likes / reactions
- [ ] Cursor-based pagination
- [ ] Image uploads (S3) for cover images
- [ ] Drafts autosave endpoint
- [ ] Email verification + password reset
- [ ] 2FA (TOTP)
- [ ] OpenAPI/Swagger spec + `/docs`
- [ ] Redis-backed rate limiter for multi-replica
- [ ] Admin analytics endpoint
- [ ] Webhook dispatch on publish/comment

---

## Contributing

1. Fork, branch (`feat/your-feature`).
2. `npm install && npm run dev`.
3. Add tests for new behavior; run `npm test` and `npm run lint`.
4. Keep commits scoped and descriptive.
5. Open a PR describing *what* and *why*.

Coding conventions:

- Async handlers wrapped with `asyncHandler`.
- Throw `ApiError` for expected failures; let the error handler map unknown ones.
- Validate input with `express-validator` on every write route.
- Never log secrets or hashed passwords.

---

## License

[MIT](./LICENSE) © Blog API contributors