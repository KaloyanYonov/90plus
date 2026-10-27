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

The database starts empty, and the backend container does not create the tables. With the containers running, run the migrations once from your own machine:

```bash
pnpm install
pnpm --filter backend migrate
```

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

Create the database tables (run this the first time, and again whenever someone adds a new migration):

```bash
pnpm --filter backend migrate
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
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` are for
  profile picture and cover uploads.

Don't commit your `.env` file. It's already in `.gitignore`.

## Teams catalog

The Teams browser reads the catalog from Postgres. To populate or refresh it,
the backend syncs data from football-data.org. Create an account at
[football-data.org](https://www.football-data.org/client/register) to get an API
key, then put it in the root `.env` file:

```dotenv
FOOTBALL_DATA_API_KEY=your_api_key_here
```

With Postgres running and the dependencies installed, apply the migrations and
run the sync from the repository root:

```bash
pnpm --filter backend migrate
pnpm --filter backend sync:teams
```

The sync loads La Liga, Serie A, the Premier League, Ligue 1, and the
Bundesliga. It makes five spaced API requests and may take around 30 seconds.
Run it again when you want to refresh the catalog. After syncing, the app reads
teams from Postgres; browsing does not require an API key or make provider API
requests. Keep the key on the backend and do not put it in frontend code.

### My team

The authenticated **My team** page (`/my-team`) uses the favorite team selected
in Edit profile. Users without a favorite team see a prompt linking to Edit
profile. `GET /me/team` returns that user's team, next scheduled league fixture,
and up to 10 finished league matches, newest first. Only the five supported
domestic leagues are included; European competitions and cups are excluded.

The backend requires `FOOTBALL_DATA_API_KEY` for match data. It queries the
provider for the past and next 365 days, so results can span seasons and fewer
than 10 may be available. Missing fixtures/results have explicit empty states;
provider errors show a retry option rather than an empty match list. Times are
displayed in the browser's local timezone, with unconfirmed kick-off times
labelled accordingly.


For Docker development, you can run the migration and sync commands on your
host after `docker compose up -d postgres redis`; the database port must be
available on localhost. Or, with the backend container running and the key set
in the root `.env`, run the sync inside the container:

```bash
docker compose exec backend npm run sync:teams
```

## New-user onboarding

After a newly registered user first logs in, a welcome modal offers optional
first name, last name, and favorite team fields. Only saving or choosing "Skip
for now" completes onboarding. Users can change these details later in Edit profile.

Onboarding reuses `PATCH /me/profile`, with `onboardingCompleted: true` alongside
the selected profile fields (or alone when skipping). The completion flag is
stored on the user and returned by `GET /me`, so the modal does not reappear on
later logins or other devices.

## Profile images

Profile pictures and covers are stored in Cloudinary. Create an account at
[cloudinary.com](https://cloudinary.com), open Settings > API Keys in the
console, and copy the cloud name along with the Root key pair into the root
`.env` file:

```dotenv
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

The browser never talks to Cloudinary. When the edit form is saved, it posts the
raw image bytes to `POST /images/avatar` or `POST /images/cover`; the backend
checks the format and the size (5MB for avatars, 8MB for covers), signs an
upload with the secret, and returns the URL. Nothing is stored on the user until
`PATCH /me/profile` saves that URL along with the rest of the form, and the
patch only accepts URLs that match the caller's own public id.

Posts and comments take up to four images each. The composer uploads them to
`POST /images/attachment` when you publish, and sends the returned public ids
with the post or comment; the create endpoints only accept ids under the
caller's own `90plus/attachments/<user id>/` prefix. Deleting a comment deletes
its images, and its replies' images, from Cloudinary.

Each user has one fixed public id per profile image, `90plus/avatars/<user id>` and
`90plus/covers/<user id>`, so a new upload replaces the old file instead of
piling up copies. Saving the profile with a picture set to `null` clears the
column and deletes the file from Cloudinary.

## Searching for people

The Search entry in the navbar opens `/search`. Typing waits 300ms after you
stop before it asks the API, so a quick search costs one request instead of one
per keystroke, and answers from a query you have already replaced are thrown
away instead of flashing on screen. Searching starts at two characters, and the
query is kept in the address bar (`/search?q=kalo`) so the page can be reloaded
or shared.

The backend serves it from `GET /users?q=...`, which needs a signed in user. It
matches part of the username or of the first and last name together, ignoring
case, so "alex s" finds "Alex Smith". `%` and `_` typed into the box are matched
literally rather than as wildcards. Results come back in alphabetical order by
username, a page at a time through `nextCursor`, the same way the feed paginates.


## Follow

Click a profile's follower or following count to open its paginated people list.
Both lists are visible to any signed-in user and link to each person's profile.
The modal is read-only; follow or unfollow someone from their profile.
You cannot follow yourself.

`PUT /users/:id/follow` follows a user and `DELETE /users/:id/follow` unfollows
them. Both require authentication and are idempotent. Each returns the target
profile's `followerCount`, `followingCount`, and viewer-specific `isFollowing`;
`GET /users/:id` includes those same fields.

`GET /users/:id/followers` and `GET /users/:id/following` require authentication
and return `{ users, nextCursor }`. Results are ordered by ascending user ID;
pass the returned `nextCursor` as `cursor` to load the next page. `limit` defaults
to 20 and accepts values from 1 to 50. Unknown profiles return 404.



## Groups

The Groups navigation link opens `/groups`, where signed-in users can browse,
create, and join public groups. Members can leave; the creator cannot leave or be removed.
Removal is not a ban: a removed user can join again (for now).

Every group stores its owner as `groups.creator_id`, and `group_members` is the
join table between users and groups (primary key `(group_id, user_id)`).
Only the creator can add or remove members (`POST`/`DELETE
/groups/:groupId/members`), rename the group (`PUT /groups/:groupId`), or delete
it (`DELETE /groups/:groupId`). Deleting a group cascades to its memberships,
posts, comments, and reactions, and discards the uploaded images they used.

`/groups/:groupId` shows a group's feed.
`/groups/:groupId/:postId` opens a group post using its existing post ID (not
per-group numbering). All signed-in users can read group posts, comments,
replies, and reactions; only members can publish, comment, or react.

Group posts never appear in the global or favorite-team feed, even when they
tag a team.

## Database migrations

Knex creates and changes the tables (the migration files are in `apps/backend/migrations`). Kysely is used for the queries in the app. Postgres must be running, and `POSTGRES_HOST` in `.env` must be `localhost` when you run these from your own machine.

```bash
pnpm --filter backend migrate                 # apply all new migrations
pnpm --filter backend migrate:rollback        # undo the last batch
pnpm --filter backend migrate:make add_teams  # create a new empty migration file
```

`migrate:make` only creates an empty file. Fill in the `up` and `down` functions yourself, and update the table types in `apps/backend/src/db.ts` to match. Never edit a migration that has already been merged. Write a new one instead.

## Other commands

To run backend unit tests and frontend tests together from the root:

```bash
pnpm test
```

To run only frontend tests:

```bash
pnpm --filter web test
```

These commands do not require the API or PostgreSQL to be running. Backend
integration tests remain a separate command.

Backend tests use Jest; frontend tests remain on Vitest. To run backend unit tests:

```bash
pnpm --filter backend test
```

To run registration and user repository integration tests against real PostgreSQL:

```bash
docker compose up -d postgres
POSTGRES_HOST=localhost pnpm --filter backend test:integration
```

To run only the user repository tests:

```bash
POSTGRES_HOST=localhost pnpm --filter backend test:integration --runTestsByPath src/repositories/users.integration.test.ts
```

Add `--verbose` to list individual results, or `-t "part of a test name"` to
select a test. The scripts enable Node's experimental VM modules for ESM;
the corresponding warning is expected. `ts-jest` transforms TypeScript.
Start Docker Desktop before running the PostgreSQL commands.

Each suite reads the root `.env` PostgreSQL settings. The configured user must
have permission to create databases. Each run creates a uniquely named
`90plus_test_...` database, applies the real migrations, starts the Koa app on
an available port, and drops its test database afterward. It does not modify
the development database. Integration tests are separate from the unit test
command and fail if PostgreSQL is unavailable. Repository tests verify
creation, exact-match lookups, missing users, and database uniqueness constraints.
Lookup inputs and stored usernames are expected to be normalized by the caller;
the registration schema handles normalization before calling the repository.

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
