# Pulse · IT Helpdesk

An internal IT helpdesk where employees report problems, technicians fix them, and admins see everything in real time. When an employee writes a ticket, an AI assistant suggests the category, the priority and quick fixes before a technician even opens it.

![Admin dashboard](docs/screenshots/dashboard.png)

> **Live demo:** _coming soon_ · The API runs on a free tier, so the first request after a while can take ~30 s to wake up.
>
> Demo accounts (password `password123`): `user1@helpdesk.test` (employee), `tech1@helpdesk.test` (technician), `admin@helpdesk.test` (admin). The login page also has one-click demo buttons.

## Features

**Tickets**
- Create a ticket with an optional screenshot (drag & drop, uploaded to Cloudinary)
- **AI triage (Gemini):** suggests category, priority, first-aid steps and related knowledge base articles
- Status flow `open → in_progress → resolved → closed` with role rules, reopen, and admin force-close
- Every change is recorded in a timeline (created, assigned, status changed)
- Search, filters (status, priority, category, technician), sort and pagination
- **Kanban board:** drag a card to another column to change its status; moves the role is not allowed to make are rejected

**Real time (Socket.IO)**
- New comments and status changes appear live for everyone viewing the ticket
- Notification bell for "you were assigned", "new comment on your ticket", "status changed" and, for admins, every new ticket

**Knowledge base**
- Markdown articles by category, written by technicians and admins, with drafts and a live preview

**Dashboards**
- Employee: own tickets per status, tickets waiting for confirmation, suggested articles
- Technician / admin: counters, 7-day trend, tickets by status, category and priority, technician workload, average resolution time. Every chart can switch to a table view.

**Admin**
- Assign tickets to technicians (shows each technician's active load)
- Manage user roles and ticket categories

**Experience**
- Light / dark / system theme
- `Ctrl/Cmd + K` command palette to jump to pages, tickets and articles
- Page transitions, skeleton loading, toasts, confirmation dialogs, confetti when a ticket is closed
- Responsive down to phone width; respects the OS "reduce motion" setting

## Roles

| Role | Can do |
|---|---|
| Employee (`user`) | Create tickets, edit or delete their own while still `open`, comment, close or reopen their own after `resolved`, read the knowledge base |
| Technician | Work on assigned tickets (`open → in_progress → resolved`), comment, write knowledge base articles, personal dashboard |
| Admin | Everything above on every ticket, assign technicians, force-close, delete, manage users and categories, global dashboard |

Sign-ups (email or Google) always get the `user` role. An admin promotes accounts to technician or admin.

## Screenshots

| | |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Ticket detail](docs/screenshots/ticket-detail.png) |
| Login with one-click demo accounts | Ticket detail: progress, live conversation, timeline |
| ![Kanban board](docs/screenshots/board.png) | ![New ticket form](docs/screenshots/ticket-form.png) |
| Kanban board with drag & drop | New ticket with AI help and screenshot upload |
| ![Knowledge base](docs/screenshots/knowledge-base.png) | ![Command palette](docs/screenshots/command-palette.png) |
| Knowledge base | Command palette (`Ctrl + K`) |
| ![Dark dashboard](docs/screenshots/dashboard-dark.png) | ![Dark board](docs/screenshots/board-dark.png) |
| Dark mode: technician dashboard | Dark mode: board |
| ![Admin users](docs/screenshots/admin-users.png) | <img src="docs/screenshots/mobile-dashboard.png" width="240" alt="Mobile dashboard"> <img src="docs/screenshots/mobile-tickets.png" width="240" alt="Mobile ticket list"> |
| Admin: user roles | Mobile |

## Tech stack

| Part | Stack |
|---|---|
| Client | React 19, Vite, React Router, Zustand, Tailwind CSS v4, motion, Recharts, cmdk, dnd-kit, sonner, Socket.IO client, Axios |
| Server | Node.js, Express 5, Sequelize, PostgreSQL, JWT, bcrypt, Socket.IO, Multer |
| Services | Google Gemini (`@google/genai`), Cloudinary, Google Sign-In |
| Testing | Jest + Supertest + socket.io-client: 158 tests, ~99% line coverage (threshold 90%) |

## Project structure

```
it-support/
├── client/                 React app
│   └── src/
│       ├── components/     ui/ (design system), layout/, ticket/, dashboard/, kb/, auth/
│       ├── constants/      base URL, motion presets, ticket rules, chart colors
│       ├── contexts/       ThemeProvider, SocketProvider
│       ├── helpers/        axios instance, formatters
│       ├── socket/         Socket.IO client
│       ├── stores/         Zustand stores (auth, notifications, categories, confirm dialog, UI)
│       └── views/          one file per page
├── server/                 Express API
│   ├── src/
│   │   ├── controllers/  routes/  middlewares/
│   │   ├── models/  migrations/  seeders/
│   │   ├── services/       Gemini, Cloudinary, Google
│   │   ├── socket/         Socket.IO auth and rooms
│   │   └── utils/          JWT, bcrypt, status flow rules, prompts
│   └── tests/
├── docs/screenshots/
└── PLAN.md                 full plan: ERD, endpoints, status rules, design direction (Indonesian)
```

## Running locally

Requirements: Node.js 20+ and PostgreSQL running on `localhost:5432` (user `postgres`, password `postgres`; change it in [server/src/config/config.json](server/src/config/config.json)).

```bash
# 1. API
cd server
npm install
cp .env.example .env          # set at least SECRET_KEY
npm run db:create
npm run db:setup              # migrate + seed demo data
npm run dev                   # http://localhost:3000

# 2. Client (new terminal)
cd client
npm install
cp .env.example .env          # can stay empty in development
npm run dev                   # http://localhost:5173
```

In development, Vite proxies `/api` and `/socket.io` to port 3000, so the client needs no URLs.

Useful scripts:

| Where | Command | Does |
|---|---|---|
| server | `npm test` | runs all tests with coverage (uses the `it_support_test` database; create it once with `NODE_ENV=test npm run db:create && NODE_ENV=test npm run db:migrate` in a bash shell) |
| server | `npm run db:reset` | drops, migrates and reseeds the dev database |
| client | `npm run lint` | oxlint |
| client | `npm run build` | production build into `client/dist` |

AI triage, screenshot upload and Google login are optional. Without their keys the app still works: the AI button shows "AI assistant is unavailable", and the rest of the form stays usable.

## Environment variables

**server/.env**

| Variable | Required | Notes |
|---|---|---|
| `SECRET_KEY` | yes | JWT signing secret |
| `PORT` | | default `3000` |
| `JWT_EXPIRES_IN` | | default `7d` |
| `CORS_ORIGIN` | | client URL, e.g. `http://localhost:5173` |
| `DATABASE_URL` | production | Postgres connection string |
| `GEMINI_API_KEY` | for AI | from Google AI Studio |
| `GEMINI_MODEL` | | default `gemini-3.8-flash` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | for uploads | |
| `GOOGLE_CLIENT_ID` | for Google login | same value as the client |

**client/.env**

| Variable | Notes |
|---|---|
| `VITE_API_BASE` | leave empty in development; in production the API URL including `/api`, e.g. `https://pulse-api.onrender.com/api` |
| `VITE_SOCKET_URL` | leave empty in development; in production the API origin, e.g. `https://pulse-api.onrender.com` |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth client ID |

## API overview

All routes are under `/api` and, except register/login, need `Authorization: Bearer <token>`. List endpoints return `{ data, page, totalPages, totalItems }`.

| Method | Path | Who |
|---|---|---|
| POST | `/auth/register`, `/auth/login`, `/auth/google` | public |
| GET | `/auth/me` | any user |
| GET, POST | `/tickets` | any user (list is scoped by role) |
| GET, PUT, DELETE | `/tickets/:id` | reporter / assigned technician / admin |
| PATCH | `/tickets/:id/assign` | admin |
| PATCH | `/tickets/:id/status` | depends on the status flow |
| GET, POST | `/tickets/:id/comments` | reporter / assigned technician / admin |
| DELETE | `/comments/:id` | author / admin |
| POST | `/ai/triage` | any user |
| GET | `/articles`, `/articles/:id` | any user |
| POST, PUT, DELETE | `/articles(/:id)` | technician / admin (own articles; admin all) |
| GET | `/categories` | any user |
| POST, PUT, DELETE | `/categories(/:id)` | admin |
| GET | `/users`, `/users/technicians` | admin |
| PATCH | `/users/:id/role` | admin |
| GET | `/dashboard/stats` | technician / admin |

Socket events: `ticket:join` / `ticket:leave` (client → server), `comment:new`, `comment:deleted`, `ticket:updated`, `ticket:deleted`, `notification:new` (server → client).

Query parameters, request bodies and the full status rules are in [PLAN.md](PLAN.md).

## Status flow

```
open ──▶ in_progress ──▶ resolved ──▶ closed
              ▲              │
              └── reopen ────┘
```

| Transition | Allowed for |
|---|---|
| `open → in_progress`, `in_progress → resolved` | assigned technician, admin |
| `resolved → closed`, `resolved → in_progress` (reopen) | reporter, admin |
| `open / in_progress → closed` (force close) | admin |

## Deployment

- **Client** → Vercel (SPA rewrite to `index.html`)
- **API** → Render or Railway (WebSocket support)
- **Database** → PostgreSQL via `DATABASE_URL` (Railway, Neon or Supabase)
