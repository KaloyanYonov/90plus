# AGENT.md

Rules for any agent working in this repo. Read this before starting a feature or edit, and go through the **Done checklist** at the bottom before saying the work is finished. If a rule can't be met, say which one and why in the summary. Don't skip it quietly.

## Stack (fixed)

- pnpm workspace: `apps/backend` (Koa, Kysely, Knex, Zod, Jest) and `apps/web` (React 19, Vite, Tailwind v4, react-router, Vitest + Testing Library).
- **Knex is only for migrations. Kysely handles every query.** Never query with Knex.
- pnpm + npm and Knex + Kysely both stay. Don't suggest removing either one.
- The feature's section in `PLAN.md` is the spec. Read it instead of asking what a screen or endpoint should do.

## Backend

### Layers

`routes/` → `services/` (only when needed) → `repositories/` → `db.ts`

- **Routes never touch the database.** No `import { db }` in `src/routes/*`. A route parses input, calls repositories or services, shapes the response and sets the status code.
- **Repositories** (`src/repositories/<entity>.ts`) hold every Kysely query. Export plain named functions (`findX`, `listX`, `createX`, `deleteX`) and derive row types from them (`type XRow = NonNullable<Awaited<ReturnType<typeof findX>>>`). Use `db.transaction()` for multi-step writes.
- **Services** (`src/services/`) are for third-party calls (football-data, Cloudinary) and logic that spans several repositories (e.g. prediction settlement).
- **Validation**: Zod schemas live in `src/schemas/<entity>Schemas.ts`. Use `safeParse` in the route and return 400 with `{ error }` on failure.
- **Response mapping**: `to<Thing>(row)` functions in the route file, or in `routes/serializers.ts` when several routes share them. Responses are camelCase and DB columns are snake_case.
- Errors come back as `{ error: string }` with the right status (400, 401, 403, 404, 409, 503).
- Shared limits and values go in `src/constants/`, not inline.

### Migrations

1. Create the file with `pnpm --filter backend migrate:make <name>`. Don't hand-name it. It produces an ESM `.mjs` file.
2. Fill in both `up` and `down`.
3. Add or update the table interface in `src/db.ts` so Kysely stays typed.
4. **Don't run `migrate` or `migrate:rollback`.** Give the user the command (`pnpm --filter backend migrate`) to run themselves.

## Web

### Structure

- `services/<entity>.ts`: `fetch` calls only, with `credentials: "include"`. Throw `Error(body.error ?? fallback)` when a response isn't ok. Export the response types.
- `hooks/use<something>.ts`: **use a custom hook wherever state has more than one operation** (load + retry, mutations, pagination). Return `{ data, isLoading, error, retry, ...actions }`. Base paginated lists on `useFeed` (a `latestRequest` ref throws away stale responses). Base load + mutations on `useBadges`.
- A component with a single one-off load can keep it inline as a flat chain, with no `active` flag and no extracted async function:
  ```tsx
  useEffect(() => {
    fetchThing()
      .then(setThing)
      .catch(() => setError("Could not load the thing."))
      .finally(() => setIsLoading(false));
  }, []);
  ```
  `react-hooks/set-state-in-effect` is on, so only call setters inside the chain's callbacks.
- `pages/` own the feature state. `components/<feature>/` hold the pieces. Shared components live at the top of `components/`.

### Reuse existing components: don't make new ones

These are finished. **Use them, don't rebuild them.** Never write a raw `<button>`, `<input>`, `<dialog>`, avatar `<img>` or spinner when one of these covers it:

- `Button` (any button or button-styled link; `variant` primary / secondary / nav / tab / ghost / danger / destructive, `size` xs–lg, `to` makes it a link)
- `TextField` (input or textarea; `label`, `error`, `showCount`, `hideLabel`, `bare`, `icon`)
- `Modal` (any dialog; `title`, `isOpen`, `onClose`, `actions`, `compact`, `scrollable`, `variant="image"`)
- `ComposerModal` (write a post, comment or reply with images; `onSubmit(content, files)`, `maxLength`, `submitLabel`)
- `ImagesField` (pick and preview image uploads; `files`, `onChange`)
- `ImageGrid` (show a set of images; `images`, `label`)
- `Avatar` (user picture with initials fallback; `name`, `pictureUrl`, `size` xs–xl)
- `TeamCrest` (team logo with TLA fallback; `team`, `size`)
- `TeamListItem` (selectable team row; `team`, `isSelected`, `onSelect`)
- `TeamSuggestions` (team search results; `suggestions`, `search`, `isLoading`, `error`, `onSelect`, `onRetry`)
- `KalosAmount` (Kalos amount with coin icon; `amount`, `signed`)
- `FeaturedBadge` (user's featured badge; `badge`)
- `LoadingStatus` (loading state; `message`)
- `ProtectedRoute` (auth-only route)
- `components/icons/*` (all icons)

- **Before creating any component, look in `components/` and `components/<feature>/`** for one that already does it or nearly does.
- If one nearly fits, **extend it** with a new prop or variant (for example a new `Button` variant). Don't copy it or restyle it with long `className` overrides. `className` is for layout (margin, width, flex), not for changing how the component looks.
- Only add a new shared component when nothing fits and a second place will use it too. Mention it in the summary.

### Styling: keep it consistent

- Tailwind utilities only. Use the theme tokens from `src/index.css`, not raw hex values or default palette colours:
  - Surfaces: `bg-surface`, `bg-midnight`, `bg-raised`, `bg-midnight-soft`. Borders: `border-line`.
  - Text: `text-ink`, `text-ink-soft`, `text-ink-faint`. Accent: `brand-*`, `flare-*`. Danger: `red-400`/`red-500`.
  - Headings get `font-display` automatically through `h1–h3`.
- Use the shared components from the table above instead of styling the same thing again.
- Match what's already there: `rounded-full` buttons and chips, `rounded-2xl` cards with `border border-line bg-raised`, `focus-visible:outline-brand-400` focus rings.
- Only add custom CSS to `index.css` when Tailwind can't do it (keyframes, pseudo-elements). Any animation must also get a `prefers-reduced-motion` override.
- Accessibility: real `<button>`/`<a>`, `aria-label` on icon-only buttons, a `role`/`aria-*` state on tabs and toggles. Tests rely on these.

### Responsive: required, not a polish step

- **Mobile first.** Base classes target the phone, then `sm:` / `md:` / `lg:` / `xl:` add to them.
- **Baseline device: iPhone SE, 375 × 667.** Every new or changed screen and modal must work there:
  - no horizontal scroll and no clipped text (long usernames, team names, numbers: use `min-w-0`, `truncate`, `break-words`)
  - tap targets about 40px or larger, and modals fit the 667px height (scroll the body, not the page)
  - rows of controls wrap or stack instead of overflowing
- Also check 768px (tablet) and 1280px (laptop).
- Check in browser devtools with the iPhone SE preset. If you can't render the page, read the classes at 375px yourself and say in the summary that it wasn't checked visually.

## Code style

- **No comments** in code (no doc comments, no explanatory comments). Use clear names instead.
- Prettier formats, ESLint lints. Both run in CI.
- Keep the feature PR focused. Propose refactors and cleanups you notice, and put them in a separate PR.

## Testing

### Coverage targets

- **Integration: 100%** (every endpoint in `apps/backend/src/routes`; files are `src/routes/<entity>.integration.test.ts`)
- **Web: ~70%** (pages and large components like modals and feed sections; `<Name>.test.tsx` next to the file)
- **Unit: ~60%, compact** (backend `schemas`, `utils`, `services`, `middleware`, plus web `utils` and `hooks`; `<name>.test.ts` next to the file)

**Integration (100%)**: every endpoint you add or change gets tests for:
- the happy path (status and response body)
- 401 without auth, and 403 for the wrong user or non-member where it applies
- 400 for each kind of validation failure
- 404/409 where they apply
- side effects checked by reading back through the API or the DB

Use `createTestDatabase()` and `startTestServer()` from `src/test/`, and mock external services with `jest.unstable_mockModule`. These tests also cover the repositories, so don't write separate repository unit tests that only repeat them.

**Web (~70%)**: write one test file at the component that owns the feature state (usually the page, or a big modal), and drive the child components through it. Stub only `fetch`, using `stubFetch` / `okJson` / `errJson` and the fixtures in `src/test/fixtures.ts`. Cover loading, error + retry, the main user flows and empty states. Don't add a test file for every small component in a feature PR. List the edge cases you left for a follow-up test PR.

**Unit (~60%, compact)**: pure logic only. Use table-driven `it.each` and don't repeat what integration or page tests already prove. Keep the files short. `./findTestLines.sh` counts the test lines in a change.

### Commands

```bash
pnpm --filter backend test                     # unit
pnpm --filter backend test:integration         # needs Postgres (pnpm start-db)
pnpm --filter web test                         # web

# coverage
pnpm --filter backend test:integration --coverage "--collectCoverageFrom=src/routes/**/*.ts" "--collectCoverageFrom=!src/**/*.test.ts"
pnpm --filter backend test --coverage "--collectCoverageFrom=src/{schemas,utils,services,middleware}/**/*.ts" "--collectCoverageFrom=!src/**/*.test.ts"
pnpm --filter web test --coverage              # needs @vitest/coverage-v8 installed in apps/web
```

## Done checklist

Go through this after **every** feature or edit:

- [ ] Behaviour matches the feature's section in `PLAN.md`
- [ ] No `db` import in `src/routes/*`, and every new query is in a repository
- [ ] Migration (if any) made with `migrate:make`, `up` and `down` written, `db.ts` types updated, and the user told which command to run
- [ ] State with more than one operation lives in a `hooks/use<Thing>.ts` hook, and fetch calls live in `services/`
- [ ] Searched `components/` before making anything new. Existing components reused or extended, no duplicates, no raw `<button>`/`<input>`/`<dialog>`
- [ ] Only theme tokens, no one-off colours or button styles
- [ ] Checked at **375 × 667 (iPhone SE)**, 768 and 1280: no overflow, modals fit, controls wrap
- [ ] Every new or changed endpoint has integration tests (happy path, auth, validation, not-found)
- [ ] Page or modal test updated, and unit tests added for new pure logic
- [ ] No code comments added
- [ ] `pnpm lint`, `pnpm format:check`, `pnpm build`, `pnpm test` and `pnpm --filter backend test:integration` all pass, or the summary says which ones weren't run
- [ ] Summary lists anything skipped: edge-case tests left for later, refactors proposed for a separate PR, responsive checks not done visually
