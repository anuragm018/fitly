# Fitly

A full-stack fitness tracking application.

## Project structure

- `client/fitly` — React + TypeScript frontend (Vite)
- `server` — Express + Prisma backend (PostgreSQL via Neon)

## Getting started

### Client

```bash
cd client/fitly
npm install
npm run dev
```

### Server

```bash
cd server
npm install
cp .env.example .env   # then fill in your values
npm run db:generate
npm run dev
```

See `server/.env.example` for the required environment variables.
