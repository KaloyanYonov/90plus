# 90plus

Project by Kaloyan Yonov for Smartly. A social app - football based, where users can talk about their favorite teams and debate or create events/meetings.

# Tech Stack

React + vite
Koa
Redis
Docker
Knex/Kysely
TailwindCSS

## Running it with Docker

This is the easiest way to get everything up. You need only Docker installed.

1.Create your env file:

```bash
cp .env.example .env
```

To start:

```bash
docker compose up --build
```

Web app:http://localhost:5173
API/backend: http://localhost:4000

To stop it, press `Ctrl+C`, or run `docker compose down` in another terminal.

## Running it for development

If you want to start it locally, you'll need Node 22 and pnpm 12.9.1 installed. Docker is still used for Postgres and Redis.

Install the dependencies from the root folder:

```bash
pnpm install
```

Start Postgres and Redis:

```bash
docker compose up -d postgres redis
```

The `.env` file uses Docker hostnames like `postgres`, which only work inside Docker. When you run the API on your own machine, open `.env` and change these two lines:

```
DATABASE_URL=postgres://90plus:90plus@localhost:5432/90plus
REDIS_URL=redis://localhost:6379
```

Then start the API in one terminal:

```bash
pnpm --filter backend dev
```

And the web app in another:

```bash
pnpm --filter web dev
```

## Environment variables

Everything the app needs is in `.env`.

- `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` are used to create the database.
- `DATABASE_URL` and `REDIS_URL` tell the API where Postgres and Redis are.
- `JWT_SECRET` signs the login tokens. You must change it!!!
- `FRONTEND_URL` is the address the web app runs on. It's `http://localhost:5173` by default.
- `FOOTBALL_DATA_API_KEY` is for the external API: football-data.org.

Don't commit your `.env` file. It's already in `.gitignore`.

## Other commands

To run the backend tests:

```bash
pnpm --filter backend test
```

To check the frontend for lint errors:

```bash
pnpm --filter web lint
```

To build the frontend for production:

```bash
pnpm --filter web build
```

## Troubleshooting

If the API can't reach the database when you run it locally, check that `DATABASE_URL` says `localhost` and not `postgres`. Also make sure `docker compose up -d postgres redis` is running.

If a port is already taken, something else is using it. Stop that process, or change the port in `docker-compose.yml`.
