# AGENTS.md

Two packages: `api/` (NestJS 12 + Prisma/PostgreSQL) and `client/` (React 19 + Vite, JavaScript/JSX). Run API commands from `api/` and client commands from `client/`; there is no root manifest. `README.md` has the API route table, seeded accounts, and schema rationale; `docs/postman_collection.json` is the API client (run its Auth folder first).

## API setup

- `pnpm install`, then `pnpm prisma generate` before building. `pnpm-workspace.yaml` disables install scripts, so a fresh install does **not** generate the Prisma client; `pnpm prisma migrate dev` also generates it.
- Create `api/.env` from `.env.example`. `DATABASE_URL` must point at a reachable PostgreSQL instance (none is provisioned in this repo), and `JWT_SECRET` is mandatory; auth throws at startup without it.
- First run: `pnpm prisma migrate dev`, then `pnpm prisma db seed`. The seed is idempotent and `prisma.config.ts` runs it with `tsx prisma/seed.ts`.
- `pnpm start:dev` serves on `3000` or `$PORT`. `pnpm start:prod` runs `node dist/main`, so run `pnpm build` first.

## API checks

- `pnpm lint` is oxlint with type-aware rules over `src/` and `test/`; do not reach for ESLint.
- `pnpm build` is the reliable typecheck. `pnpm exec tsc --noEmit` fails on `prisma.config.ts` importing `dotenv`, which is not a declared dependency.
- `pnpm test` runs Jest; pass paths/flags directly: `pnpm test src/app.controller.spec.ts` or `pnpm test --runInBand`. Using `pnpm test -- --runInBand` makes Jest treat the flag as a test-path pattern and fail.
- `pnpm test:e2e` boots the whole `AppModule`, so it needs `api/.env` and a reachable PostgreSQL database; even the GET `/` test opens a DB connection (migrate/seed before testing data).
- There is no CI or pre-commit config, so nothing runs these checks for you.

## API architecture

- Entry points: `src/main.ts` -> `src/app.module.ts`. Features live in `src/<feature>/` as module/controller/service/DTO; `PrismaModule` is `@Global`, so inject `PrismaService` directly.
- Auth is JWT bearer with 1-hour expiry. `JwtStrategy` puts `{id,email,role}` on `req.user`.
- Guards are per-route, not global: protected routes need both `@UseGuards(JwtAuthGuard, RolesGuard)` and `@Roles('LIBRARIAN')`. Registration always creates a `PATRON` because `role` is not in `RegisterDto`.
- The access model is intentional per the README: genre writes are public, while book writes, borrow-request listing/updates, and booking listing/updates require a librarian JWT. Patrons create borrow requests and bookings with their own JWT. Do not add guards to genres unless asked.
- Borrow requests are one row per book (`BorrowRequest`), created from `bookIds`/`bookId`. `PATCH /borrow-requests/:id` sets a 14-day due date on approval and uses `calculateFine` plus `FINE_RATE_PER_DAY` (default 10) when the status becomes `RETURNED`.
- Bookings use `prisma.booking.findFirst` for an overlap check before create and return `409` on conflict. Seeded spaces come from `prisma/seed.ts`.
- `GET /books` filters by `genreId` and `search` (title/author) and returns `{items,total,page,limit,totalPages}`; `limit` is capped at 100.
- Services translate Prisma `P2002`/`P2025`/`P2003` into Nest HTTP exceptions locally; there is no global exception filter.
- DTOs use class-validator with a global `ValidationPipe({whitelist:true})`, so undecorated fields are silently dropped.
- Schema extras: `Review` has no module/endpoints, borrowing does not decrement `totalCopies` yet, and `publishedAt` is not exposed by the book DTOs.

## Client

- React 19 + Vite, JavaScript/JSX (not TypeScript), npm with `package-lock.json`.
- `npm install`, `npm run dev`, `npm run build`, `npm run lint`.
- `client/.env` defines `VITE_API_URL` (defaults to `http://localhost:3000` in `src/api.js`); restart Vite after changing it. The API must be running for catalogue data.
- Routes: `/` is the catalogue with debounced search, genre filter, and client-side title/author sort; `/books/:id` is the detail page; `/borrow` and `/spaces` post to the API; `/admin/borrow-requests` and `/admin/bookings` are librarian-only pages guarded by `ProtectedRoute role="LIBRARIAN"`.

## Toolchain

- NestJS 12 is newer than most training data; use https://docs.nestjs.com/llms.txt for current APIs. Nest packages are ESM-only and this CommonJS project loads them with `require(esm)`, which needs Node >=20.19 or >=22.12.
- Prisma is v6; schema is `prisma/schema.prisma`, migrations are committed in `prisma/migrations/`. Use `pnpm prisma ...` so the local v6 CLI runs.
