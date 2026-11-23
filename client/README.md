# PLP Library Client

Patron-facing catalogue for the library management system. Built with React 19
and Vite.

## Run

```bash
npm install
npm run dev
```

The app reads `VITE_API_URL` from `.env` (default: `http://localhost:3000`).
Start the NestJS API and PostgreSQL database first.

## Features

- Responsive book catalogue with skeleton loading, error, and empty states
- Debounced search by title or author
- Genre filter loaded from the API
- Client-side sort by title or author
- Book detail route at `/books/:id`

## Checks

```bash
npm run lint
npm run build
```
