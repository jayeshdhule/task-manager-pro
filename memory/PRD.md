# Task Manager Pro — PRD

## Original problem statement
> Task Manager Pro
> Tech: React.js, JavaScript, Java/Spring Boot, MySQL, AWS (EC2, S3), Docker.
> - Built a responsive React.js frontend with secure CRUD operations, JWT-based authentication flows, and an intuitive UI to help users organize, monitor, and manage daily workflows.
> - Deployed on AWS (S3, EC2), applying OOP design patterns on the Spring Boot backend to ensure scalability and high availability.

**Stack adaptation**: Platform runs on React + FastAPI + MongoDB, so the project was built on the available stack while preserving the architectural intent (JWT cookie auth, CRUD, modular backend).

## Architecture
- **Backend**: FastAPI + Motor (MongoDB async driver). JWT auth (PyJWT) with bcrypt password hashing. HttpOnly cookies (`access_token` 1d / `refresh_token` 7d), `Secure`, `SameSite=None`.
- **Frontend**: React 19 + React Router v7 + Axios (withCredentials) + shadcn UI + Tailwind. Typography: Cabinet Grotesk (display) + Satoshi (body) via Fontshare.
- **DB**: MongoDB collections — `users` (unique email), `tasks` (indexed on user_id + created_at).

## User personas
- Solo maker / individual productivity user — wants a calm focused list to track daily work.

## Core requirements (locked)
- JWT-based custom auth (email + password) — register, login, logout, me, refresh.
- Tasks CRUD: title, description, priority (low/med/high), status (todo/in_progress/done), due_date.
- Filters: status (sidebar), priority (dropdown), search (case-insensitive title), overdue view.
- Per-user data isolation.

## Implemented (2026-02-12)
- [x] FastAPI server with /api/auth/* and /api/tasks/* (+ /api/tasks/stats).
- [x] Bcrypt hashing, JWT cookie auth, admin seeded on startup.
- [x] Clean light productivity UI (Swiss/high-contrast) with sidebar + stats + filters + dialog.
- [x] Shadcn Calendar (due date), Dialog (create/edit), AlertDialog (delete), Sonner toasts, Dropdown/Select for filters.
- [x] Multi-tenant tested + verified.
- [x] Backend pytest suite (18/18) and frontend Playwright (12/12) all green.

## Test credentials
See `/app/memory/test_credentials.md`.

## Backlog (P1)
- [ ] Kanban board view (drag-and-drop columns) in addition to the list.
- [ ] Tags/labels and project grouping.
- [ ] Recurring tasks + reminders.
- [ ] Brute-force lockout on /api/auth/login (5 attempts / 15 min).

## Backlog (P2)
- [ ] AI assist: auto-suggest task breakdowns and daily summary (Claude/GPT).
- [ ] Team workspaces — share tasks with other users.
- [ ] Email notifications for overdue tasks (Resend/SendGrid).
- [ ] CSV import/export.
- [ ] PWA install + offline cache.
