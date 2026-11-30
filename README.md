# Library Management System

## Schema Decisions

### Why Book references Genre instead of embedding it

In this project **Book** and **Genre** are modelled as separate Prisma models, and **Book** stores a foreign key `genreId` that points to a `Genre` record. This is a deliberate **normalised** design:

- **Single source of truth** – A genre name (e.g. “Fantasy”) exists once in the `Genre` table. If you rename a genre, you update one row instead of every book that used an embedded genre string.
- **Data integrity** – The `@relation` and foreign‑key constraint prevent a book from being assigned to a genre that does not exist.
- **Scalability** – Many books share the same genre. Duplicating the genre inside every book would waste storage and make queries like “list all books in the Fantasy genre” slower and harder to maintain.
- **Referential queries** – With a relation you can easily fetch a genre and all its books (`genre.books`) or a book and its genre (`book.genre`), which is exactly what a library catalogue needs.

Embedding a genre object inside each book (as you might do in a document database) would duplicate data, make updates error‑prone, and lose the ability to enforce consistency at the database level. The relational design fits PostgreSQL and Prisma’s strengths.

---

## How to run

From the `api` directory:

```bash
pnpm install
pnpm prisma migrate dev
pnpm prisma db seed
pnpm start:dev
```

Copy `api/.env.example` to `api/.env` and set `DATABASE_URL` and a strong
`JWT_SECRET` before starting the app.

## API

| Method | Endpoint              | Access                 |
| ------ | --------------------- | ---------------------- |
| POST   | `/auth/register`      | Public                 |
| POST   | `/auth/login`         | Public, rate-limited   |
| GET    | `/users/profile`      | Authenticated          |
| GET    | `/genres`             | Public                 |
| GET    | `/genres/:id`         | Public                 |
| POST   | `/genres`             | Public                 |
| PATCH  | `/genres/:id`         | Public                 |
| DELETE | `/genres/:id`         | Public                 |
| GET    | `/books`              | Public                 |
| GET    | `/books/:id`          | Public                 |
| POST   | `/books`              | `LIBRARIAN` JWT        |
| PATCH  | `/books/:id`          | `LIBRARIAN` JWT        |
| DELETE | `/books/:id`          | `LIBRARIAN` JWT        |
| POST   | `/borrow-requests`    | Authenticated          |
| GET    | `/borrow-requests/mine` | Authenticated        |
| GET    | `/borrow-requests`    | `LIBRARIAN` JWT        |
| PATCH  | `/borrow-requests/:id` | `LIBRARIAN` JWT       |
| GET    | `/bookings/spaces`    | Public                 |
| POST   | `/bookings`           | Authenticated          |
| GET    | `/bookings/mine`      | Authenticated          |
| GET    | `/bookings`           | `LIBRARIAN` JWT        |
| PATCH  | `/bookings/:id`       | `LIBRARIAN` JWT        |

`GET /books` supports `genreId`, `search` (title or author), `page`, and
`limit` query parameters. Login is limited to 5 requests per minute.

### Borrow requests and fines

`POST /borrow-requests` accepts the reading list as `bookIds` (or a single
`bookId`) and creates one request per book with status `PENDING`. Librarians
approve or reject requests through `PATCH /borrow-requests/:id`. Approving a
request sets a 14-day due date when none is supplied. Marking a request
`RETURNED` records the return time and calculates `fineAmount` with
`calculateFine(dueDate, returnDate, ratePerDay)`.

The daily rate defaults to 10 and can be changed with `FINE_RATE_PER_DAY`.
Every started late day is charged, so an hourly overrun counts as a full day.
The calculation lives in the pure `src/borrow-requests/fine-calculator.ts`
module and is covered by Jest.

### Space bookings

`GET /bookings/spaces` lists the seeded rooms. `POST /bookings` accepts
`spaceId`, `startTime`, and `endTime` (ISO 8601), then checks Prisma for an
existing non-cancelled booking with overlapping times before creating the
booking. An overlap returns `409 Conflict`. Librarians can cancel a booking
through `PATCH /bookings/:id`.

### Seeded accounts

- Librarian: `librarian@library.test` / `Librarian123!`
- Patron: `patron@library.test` / `Patron123!`

### Postman

Import `docs/postman_collection.json`. Run the Auth folder first so the
librarian token is saved for the protected book routes.

---

## Client

The patron-facing catalogue lives in `client/` and is built with React and
Vite.

From the `client` directory:

```bash
npm install
npm run dev
```

`client/.env` sets `VITE_API_URL=http://localhost:3000`. Start the API first,
then open the Vite URL (usually `http://localhost:5173`).

The catalogue supports title/author search with debouncing, genre filtering,
title/author sorting, responsive book cards, detail pages, skeleton loading,
and error/empty states. Signed-in patrons submit reading lists to the API and
book study spaces with server-side overlap protection.

Librarians see two extra routes after signing in:

- `/admin/borrow-requests` – approve or reject requests, mark returns, and see
  automatic fines.
- `/admin/bookings` – review every space reservation and cancel bookings.

Both pages call the protected librarian endpoints, and the API still returns
`403` if a patron tries to access them directly.

