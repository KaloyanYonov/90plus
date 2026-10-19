# 90+ Plan

A football social app. Sign up, pick your favourite team, and your feed and suggestions are built around it.

**Legend:** `[x]` done · `[ ]` to do


## TODO Authentication

### [x] Registration
  - Backend:
    - implement `POST /register` endpoint
    - User model with fields:
      - email (unique, lowercased before saving)
      - username (unique)
      - password (hashed with bcrypt or argon2)
      - first name, last name (empty until onboarding)
      - favourite team (empty until onboarding)
      - onboarded (default `false`)
    - Input validation (email format, password min length 6, reject duplicate email with a clear error)
  - Frontend:
    - Register Page Form with fields:
      - email (required)
      - password (required min length 6)
      - confirm password (required min length 6 and must be same as password)
    - Show field errors inline and the server error (e.g. email already used) above the button
    - Link to the login page


### [ ] Login
  - Backend:
    - implement `POST /login` endpoint
    - AccessToken (short-lived, httpOnly cookie)
    - RefreshToken (long-lived, httpOnly cookie)
    - Refresh tokens stored hashed in `refresh_tokens`: id, created_at, valid_until, revoked, token_hash, user_id (foreign key with ON DELETE CASCADE)
    - implement `POST /refresh` endpoint: issues a new access token from the refresh cookie
    - Logout: revokes the refresh token and clears the cookie
    - Auth middleware: reads the access token and attaches the user to the request
    - implement `GET /me` endpoint, which returns `onboarded` so the frontend knows whether to show the modal
    - Rate limit on `POST /login`
    - Same error message for "no such user" and "wrong password"
  - Frontend:
    - Login Page Form with fields:
      - email (required)
      - password (required)
    - Route guard (redirect to login when there is no session)
    - Silent token refresh when the access token expires, then retry the failed request
    - Logout button


### [ ] Welcome Modal (Onboarding)
Shown once, right after the first login.

  - Backend:
    - `onboarded` flag on the user, so the modal appears only once
    - implement `PATCH /me/onboarding` endpoint: saves the fields and sets `onboarded = true` in one request
    - Validate that the favourite team exists in `teams`
    - Validate first and last name (required, trimmed, length limit)
  - Frontend:
    - Welcome Modal Form with fields:
      - first name (required)
      - last name (required)
      - favourite team (required, picked from the Teams list)
      - profile picture (optional, skippable, but encouraged)
    - Opens when `GET /me` returns `onboarded: false`
    - Cannot be closed without saving, except the picture step, which can be skipped
    - Editable later from the profile page


### [ ] Teams
  - Backend:
    - Pick a football data API and check its free-tier limits. Candidate: football-data.org (key in `FOOTBALL_DATA_API_KEY`). Check the current rate limit and which competitions are covered, because the limit decides how often the sync can run.
    - `leagues` table: id, external id (unique), name, code, country, crest URL
    - `teams` table: id, external id (unique), name, short name, TLA, crest URL
    - `team_leagues` join table: team, league, season. A team can play in more than one competition.
    - Sync job that upserts leagues and teams by external id, so running it twice is safe
    - Cache API responses in Redis, so normal reads do not use up the API rate limit
    - Seed script with fixture data for local development and tests, so they do not depend on the API
    - implement `GET /leagues` endpoint
    - implement `GET /teams` endpoint with an optional `?league=` filter
  - Frontend:
    - Team picker using `GET /teams`, grouped or filtered by league
    - Searchable by team name
    - Shows crest and name for each team


### [ ] User Profiles
  - Backend:
    - View own and other users' profiles endpoint: name, avatar, cover, favourite team
    - Edit profile endpoint (name, favourite team)
    - Avatar and cover upload endpoints, with image type and size checks. Images are stored in Cloudinary, signed server side
  - Frontend:
    - Profile page showing name, avatar, cover, favourite team
    - Edit profile form
    - Avatar upload with preview
    - Cover upload with preview


### [ ] Posts and Feed
  - Backend:
    - Create post endpoint (text with a length limit, plus up to 4 uploaded images)
    - Post visibility: public or followers-only
    - Post tagging: attach one or more teams to a post (`post_teams` join table)
    - Feed endpoints:
      - **Team feed:** posts tagged with your favourite team
      - **Global feed:** all public posts, the fallback when there is no favourite team
      - **Following feed:** fresh posts from accounts you follow
    - Pagination is cursor-based (`created_at` plus `id`), not offset-based, so infinite scroll does not skip or repeat posts
    - Followers-only posts are filtered out of every feed for users who are not allowed to see them
  - Frontend:
    - Create post form with visibility, team tagging and image attachments
    - Feed views: team, global, and following
    - Infinite scroll with a loading state and an empty state


### [ ] Comments
  - Backend:
    - `comments` table: post, author, nullable parent comment, body, created at
    - Create comment endpoint (text with a length limit, plus up to 4 uploaded images)
    - Threads are one level deep: replying to a reply joins the parent's thread instead of nesting further
    - List endpoints:
      - **Post comments:** top-level comments on a post, newest first
      - **Replies:** replies to one comment, oldest first so a thread reads in order
    - Pagination is cursor-based (`created_at` plus `id`), matching the feed
    - Reply count per comment, and a comment count per post for the feed cards
    - Delete comment endpoint: allowed for the comment author and the post author
    - Deleting a comment removes its replies
  - Frontend:
    - Post page at `/posts/:id` showing the post and its comments
    - Post cards in the feed link to the post page and show the comment count
    - "Add comment" opens a modal composer; "Reply" opens the same modal, addressed to that comment
    - Load more for comments and for replies within a thread, with loading and empty states


### [ ] Reactions
  - Backend:
    - `post_reactions` and `comment_reactions` tables: target, user, type, created at, primary key on the target plus the user
    - Types are `like` and `dislike`, and they are mutually exclusive: reacting again replaces the previous type instead of adding a second row
    - Set reaction endpoint and clear reaction endpoint for both posts and comments; clearing a reaction you never made is a no-op, not an error
    - Every reaction response carries the target's counts plus the viewer's own reaction, and the same shape rides along with posts, feeds, comments and replies
    - Reactor list endpoints for posts and comments: the people who reacted with one type, newest first
    - Reactor pagination is cursor-based (`created_at` plus user id), matching the feed and comments
  - Frontend:
    - Thumbs up and thumbs down buttons on post cards and on comments; clicking a thumb sets or clears your reaction, applied optimistically and rolled back if the request fails
    - The count beside each thumb is its own button: it opens a modal listing the people who reacted with that type, with load more, loading and empty states
    - A count of zero is not clickable, since there is nobody to show


### [ ] Follow and Suggestions
  - Backend:
    - Implement one-way follow and unfollow; following does not require approval or a reciprocal follow
    - Following yourself is rejected; following someone you already follow is a no-op, not an error
    - `follows` table: follower, followed, created at, primary key on the pair
    - Follower and following counts
    - Define followers-only post access: only the author and their followers can view it
    - "Suggested for you" query: users with the same favourite team who you don't follow yet, hiding accounts you already follow
  - Frontend:
    - Follow and unfollow button on profiles
    - Show follower and following counts on profiles
    - "Suggested for you" list


### [ ] Responsive Layout
  - Frontend:
    - Laptop, tablet, and mobile layouts for every Phase 1 screen (Register, Login, Welcome Modal, Teams, Profile, Feed, Follow)
    - Welcome Modal becomes full screen on mobile
    - Check the layouts at 360px, 768px, and 1280px widths
