# Trivia Quiz Application

## Product overview

Hebrew, right-to-left trivia platform for taking quizzes, managing questions, reviewing performance, and requesting a second attempt. It supports regular users, admins, and one super-admin.

## Architecture

- React 18, TypeScript, Vite, Wouter, and TanStack Query.
- Express API and Passport local authentication.
- PostgreSQL is the source of truth for users, questions, answers, retry requests, shared quizzes, and sessions.
- Drizzle defines the PostgreSQL schema in `shared/schema.ts`.
- Passwords are hashed with scrypt. Session cookies are HTTP-only, secure in production, and use the `SESSION_SECRET` secret.
- Hebrew RTL is the default UI direction; keep layouts usable on narrow screens and respect reduced-motion preferences.

## Product and security invariants

- The first account in an empty database can become super-admin only with `ADMIN_BOOTSTRAP_TOKEN`; without the secret, initial signup is closed. Later registrations are regular users. Remove the bootstrap secret after setting up the intended super-admin.
- Never return a password or password hash in an API response, log line, or client-side type.
- Regular users must not receive correct-answer keys before submitting. The server evaluates answers and controls retry eligibility.
- Enforce role and resource ownership in API routes and storage methods; hiding a control in the UI is not authorization.
- Admins manage their own questions and shared quizzes. Super-admins can view all resources and manage users.
- `localStorage` may be used for non-sensitive preferences such as theme. Legacy quiz data is available only through the explicit, password-free export and super-admin import flow.
- GitHub Pages cannot run this server-backed application. Use the Replit server deployment.

## Important routes

- `/` — quiz for signed-in users.
- `/auth` — sign in and create an account.
- `/admin` — manage questions and share quizzes.
- `/stats` — personal or admin statistics.
- `/users` — super-admin user management.
- `/settings` — account settings.
- `/shared/:code` — public shared-quiz information.

The API uses `/api/user`, `/api/login`, `/api/register`, `/api/questions`, `/api/answers`, `/api/retry-requests`, `/api/users`, `/api/stats/all`, `/api/shared-quizzes`, and the super-admin-only `/api/admin/legacy-import`.

## Development and database

- `npm run dev` starts the app on port 5000.
- `npm run check` runs TypeScript validation.
- `npm run build` builds the client and server.
- `npm run db:push` applies schema changes to the development database only.
- Replit Publish manages schema changes to the managed production database. Do not add startup-time DDL or run development schema commands against production.
- `DATABASE_URL` and `SESSION_SECRET` are managed environment values; never commit or print them.
- See `PROJECT_ROADMAP.md` for the prioritized improvement plan and current completion status.

## UI conventions

- Keep visible text in Hebrew unless the feature requires another language.
- Use accessible labels, keyboard-operable controls, visible focus states, clear loading/error/empty states, and reduced-motion support.
- Reuse the existing shadcn/ui components and Tailwind theme tokens.
