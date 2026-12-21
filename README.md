# TableTurn

TableTurn is currently set up with an Express.js + TypeScript backend, Docker support, and a Render deployment.

## Current status

- Node.js 22 backend
- Express health-check endpoint: `GET /health`
- TypeScript build
- Dockerfile and Docker Compose configuration
- Render deployment support

> The frontend and ordering/menu features are not implemented in this starter repository yet.

## Project structure

```text
TableTurn/
│
├── backend/
│   ├── src/
│   │   └── index.ts
│   ├── .dockerignore
│   ├── Dockerfile
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   └── web/
│       ├── public/
│       ├── src/
│       ├── .gitignore
│       ├── eslint.config.js
│       ├── index.html
│       ├── package-lock.json
│       ├── package.json
│       ├── README.md
│       ├── tsconfig.app.json
│       ├── tsconfig.json
│       ├── tsconfig.node.json
│       └── vite.config.ts
│
├── .gitignore
├── docker-compose.yml
└── README.md
```

## Requirements

- Node.js 22+
- npm
- Docker Desktop (optional, for containerized development)

## Run the backend locally

```bash
cd backend
npm install
npm run dev
```

The API runs at `http://localhost:3000`.

Test the health endpoint:

```text
http://localhost:3000/health
```

Expected response:

```json
{
  "status": "success",
  "message": "TableTurn API is running"
}
```

## Build and run with Docker

From the repository root:

```bash
docker compose build
docker compose up -d
```

Check the container:

```bash
docker compose ps
docker compose logs -f backend
```

Stop the container:

```bash
docker compose down
```

The health endpoint is available at `http://localhost:3000/health`.

## Deploy on Render

For a Render Web Service connected to this repository, configure:

- **Root Directory:** `backend`
- **Build Command:** `npm ci && npm run build`
- **Start Command:** `npm start`
- **Health Check Path:** `/health`

Render provides the `PORT` environment variable. The server uses it automatically.

## Useful scripts

Run these from `backend/`:

```bash
npm run dev     # Start development server with watch mode
npm run build   # Compile TypeScript into dist/
npm start       # Run compiled JavaScript
```

## Next development steps

1. Confirm the client's UI/UX references and required pages.
2. Agree on user roles and the first-release feature scope.
3. Define API contracts and database requirements.
4. Implement the menu and ordering modules.
5. Build the frontend and connect it to the backend.
