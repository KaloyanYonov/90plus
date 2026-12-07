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


### [ ] Profile Activity
  - Backend:
    - **User posts:** `GET /users/:id/posts`, posts written by that user, newest first
    - **User likes:** `GET /users/:id/likes`, posts that user liked (not disliked), most recently liked first
    - Group posts are left out of both lists, whoever is looking
    - Pagination is cursor-based, matching the feed: (`created_at` plus post id) for posts, (like time plus post id) for likes
    - Posts carry the same shape as the feeds: author, teams, images, comment count and the viewer's reactions
    - 404 when the user does not exist
  - Frontend:
    - Posts and Likes tabs on the profile page, under the bio and favourite team
    - Each tab is an infinite-scroll feed with loading, error + retry and empty states
    - Reacting, editing and deleting work from the profile the same way as in the feed
    - On your own profile, a post published from the composer shows up at the top of the Posts tab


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


### [ ] Predictions (Kalos)
Predict the score of upcoming league matches and earn Kalos.

  - Backend:
    - Fixtures come from one football-data.org request: `GET /v4/matches?competitions=PL,PD,SA,BL1,FL1` for the next 10 days, cached for 5 minutes, so the page costs at most one API call per 5 minutes however many users open it
    - `predictions` table: user, match external id, competition code, home team, away team, kick-off, predicted home and away goals, actual home and away goals, points, settled at, created and updated at. One prediction per user per match (unique on the pair)
    - Weekly cap: at most 10 predictions on matches kicking off in the same Monday to Sunday week (UTC), finished or not. Checked inside a transaction that locks the user row, so two requests at once cannot both take the 10th slot
    - A prediction can be created, edited and deleted only before kick-off; the server checks the kick-off time, not the client
    - Goals are whole numbers from 0 to 20
    - Scoring: exact score = 3 Kalos, right result (home win, draw or away win) with the wrong score = 1 Kalos, otherwise 0. Cancelled matches are voided with 0 Kalos
    - Settlement: when a user opens their predictions, unsettled predictions whose kick-off was over 2 hours ago are checked with `GET /v4/matches?ids=` and settled for every user who predicted that match, not only the viewer. Settling twice is a no-op. If the provider fails, the page still loads with the last settled state
    - Kalos balance is the sum of points over a user's predictions
    - Only one Monday to Sunday week is shown: the week of the next open fixture (the current week, or next week once this week's matches have all kicked off)
    - Competition names come from the provider, except Primera División, which is shown as La Liga everywhere
    - implement `GET /predictions/fixtures` endpoint: that week's open fixtures with the viewer's prediction and each competition's emblem, plus the week's usage
    - implement `GET /me/predictions` endpoint: Kalos balance plus the viewer's active (not yet settled) predictions, soonest kick-off first
    - implement `GET /me/predictions/history` endpoint: the viewer's settled and void predictions with result and points, newest kick-off first, cursor-paginated (kick-off plus match id), 20 per page
    - implement `PUT /predictions/:matchId` endpoint: create or edit a prediction
    - implement `DELETE /predictions/:matchId` endpoint: remove a prediction and free its slot
  - Frontend:
    - Predictions page at `/predictions`, linked from the nav
    - Kalos balance and the scoring rules at the top
    - Fixtures for one week in league tabs; on mobile the tabs show league logos instead of names
    - Balance and "used / 10" for the week shown, with a progress bar
    - Kalos are shown as a coin icon plus the number, also on your own profile (never on someone else's) and the dashboard profile card
    - Each fixture has home and away goal inputs, a Predict or Save button, and Remove once predicted
    - Inputs for new predictions are disabled once that week's 10 are used
    - "Your predictions" with Active and History tabs:
      - **Active:** picks waiting for a result, marked Pending
      - **History:** finished picks with your pick, the final score, and the Kalos earned or Void; its first page loads together with the rest of the page, with Load more
    - Loading, empty and error states with retry


### [ ] Badges
A shop of football badges. Users spend the Kalos they earn on the badges they choose, in any order, and pick one to show next to their name. Each badge is an icon on a medallion coloured by its tier (bronze, silver, gold, elite).

  - Backend:
    - Badges, tiers and prices are defined in code: Rookie 50 and Playmaker 100 (bronze), Brick Wall 250 and Hat-Trick Hero 500 (silver), Captain 1,000 and Golden Glove 2,500 (gold), Champion 5,000 and Legend 10,000 (elite)
    - `user_badges` table: user, badge id, price paid, purchased at; primary key on user plus badge, so a badge can be bought once
    - `featured_badge_id` on `users`: the badge shown on the profile, or null
    - Kalos balance = Kalos earned from predictions minus Kalos spent on badges, everywhere the balance is shown
    - Buying locks the user row inside a transaction, so two purchases at once cannot overspend
    - The first badge bought becomes the featured badge automatically; purchases are final
    - Only an owned badge can be featured; featuring null hides it
    - implement `GET /me/badges` endpoint: balance, featured badge id, and every badge with its price and whether it is owned (settles due predictions first)
    - implement `POST /me/badges/:badgeId` endpoint: buy a badge (409 when already owned or not enough Kalos)
    - implement `PUT /me/featured-badge` endpoint: show a different owned badge, or none
    - The profile endpoint and every post's author return the featured badge (id, name, icon, tier)
  - Frontend:
    - Badges page at `/badges`, linked from the nav, with balance and "owned / 8"
    - Locked badges are greyed with a lock, their price, and an Unlock button that asks for confirmation before spending; disabled with "Need X more" when the balance is too low
    - Owned badges offer "Show on profile"; the featured one says so and can be hidden
    - The featured badge appears as a chip next to the username on the profile page and on the dashboard profile card
    - On posts, the author's featured badge shows as a small medallion next to their name (icon only, name on hover)


### [ ] Notifications
Users hear about activity on what they wrote: reactions and comments on their posts (feed and group posts alike), and reactions and replies on their comments.

  - Backend:
    - `notifications` table: recipient, actor, type, reaction (for reaction types), post, comment (nullable), read at, created at; every reference cascades on delete, so deleting a post, comment or user removes its notifications
    - Types: `post_reaction`, `comment_reaction`, `comment`, `reply`
    - Notifications are written in the same transaction as the reaction or comment that caused them
    - Acting on your own post or comment never notifies you
    - Reactions keep one notification per person per post or comment: switching like and dislike updates it and marks it unread again, and clearing the reaction deletes it
    - A comment on a post notifies the post author; a reply notifies the author of the comment replied to, and the post author too unless they wrote that comment (they get only the reply notification)
    - implement `GET /notifications` endpoint: newest first, cursor-based (`created_at` plus `id`), each with the actor, type, reaction, post id, group id, comment id, a text preview and whether it is read
    - implement `GET /notifications/unread-count` endpoint
    - implement `POST /notifications/:notificationId/read` endpoint: mark one of your own as read (404 for anyone else's), returns the new unread count
    - implement `POST /notifications/read-all` endpoint
  - Frontend:
    - Bell in the nav, visible in the mobile bar, with an unread count badge (9+ above nine), refreshed every 30 seconds and on every page change
    - Notifications page at `/notifications`: unread items are highlighted, each links to its post (the group post page for group posts) and marks itself read when opened
    - Each item shows a like, dislike or comment icon on the actor's avatar
    - "Mark all as read" button, load more, and loading, error with retry, and empty states


### [ ] Responsive Layout
  - Frontend:
    - Laptop, tablet, and mobile layouts for every Phase 1 screen (Register, Login, Welcome Modal, Teams, Profile, Feed, Follow)
    - Welcome Modal becomes full screen on mobile
    - Check the layouts at 360px, 768px, and 1280px widths
