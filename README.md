# research-discovery-assistant

A full-stack research discovery and workspace collaboration platform that helps researchers search academic papers in one place, compare papers, organize collections, and collaborate in shared workspaces.

## Project Structure

- **`frontend/`** — Next.js 16 (App Router, React 19, Chakra UI v3, TanStack Form, Tailwind CSS). Runs on `http://localhost:3000` and proxies `/api/*` requests to `http://localhost:5000/*` via `next.config.ts` rewrites.
- **`backend/`** — Express 5 + TypeScript + Prisma ORM (PostgreSQL). Runs on `http://localhost:5000` by default.

## Prerequisites

- **Node.js** 24 LTS or newer (recommended by Prisma ORM v8 in `backend/`)
- **npm**
- **PostgreSQL** database instance

## Getting Started

### 1. Install dependencies

Install packages for both the backend and frontend:

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 2. Configure environment variables

Create a `.env` file inside `backend/` with your database and application settings:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/research_discovery"
PORT=5000
JWT_SECRET="replace-with-a-strong-secret"
JWT_EXPIRES_IN="7d"

# Optional: enables OpenRouter-powered AI features
OPENROUTER_API_KEY="your-openrouter-api-key"
```

> `JWT_SECRET` falls back to a development default when `NODE_ENV` is not `production`, but it is required in production.

### 3. Initialize the database

From `backend/`, initialize the Prisma schema against your PostgreSQL database:

```bash
cd backend
npm run contract:emit
```

See [`backend/README.md`](backend/README.md) for additional Prisma database and migration commands (`db:init`, `migration:plan`, `migrate`, `db:seed`).

### 4. Run the development servers

Start the backend and frontend in separate terminals:

**Terminal 1 — Backend (`http://localhost:5000`)**

```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend (`http://localhost:3000`)**

```bash
cd frontend
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. All frontend API calls to `/api/...` are automatically forwarded to `http://localhost:5000/...`.

## Available Scripts

### Backend (`backend/`)

- `npm run dev` — Start the Express server in watch mode (`tsx watch src/index.ts`)
- `npm run build` — Compile TypeScript (`tsc`)
- `npm start` — Run the compiled server (`node dist/index.js`)
- `npm test` — Run backend tests (`vitest run`)
- `npm run test:watch` — Run backend tests in watch mode (`vitest`)
- `npm run contract:emit` — Emit Prisma contract artifacts

### Frontend (`frontend/`)

- `npm run dev` — Start the Next.js development server
- `npm run build` — Create a production Next.js build
- `npm start` — Start the production Next.js server
- `npm run lint` — Run ESLint
