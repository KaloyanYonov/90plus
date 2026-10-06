# 90+ Plan

A football social app. Sign up, pick your favourite team, and your feed and suggestions are built around it.

**Legend:** `[x]` done · `[ ]` to do


## Phase 1: User functionality 

### 1. Authentication
- Registration
  - [ ] `POST /register` endpoint
  - [ ] User model
  - [ ] Password hashing
  - [ ] Input validation (email, password strength)
- Login
  - [ ] `POST /login` endpoint
  - [ ] AccessToken and RefreshToken
  - [ ] Logout
- Protected routes
  - [ ] Auth middleware on the backend
  - [ ] `GET /me` endpoint
  - [ ] Route guard on the frontend (redirect to login)

### 2. Welcome Modal (Onboarding)
Shown once, right after the first login.

- [ ] `onboarded` flag on the user, so the modal appears only once
- [ ] First name and last name (required)
- [ ] Favourite team (required)
- [ ] Profile picture (optional, skippable, but encouraged)
- [ ] `PATCH /me/onboarding` endpoint
- [ ] Editable later from the profile page

### 3. Teams
- [ ] Pick a football data API and check its free-tier limits
- [ ] `teams` table: name, short name, crest, league
- [ ] Sync job that imports leagues and teams into the `teams` table
- [ ] `GET /teams` endpoint for the picker

### 4. User Profiles
- [ ] View own and other users' profiles: name, avatar, cover, favourite team
- [ ] Edit profile
- [ ] Avatar upload
- [ ] Cover upload
- [ ] Upload to object storage (S3, R2, or similar), save the URL in the DB

### 5. Posts and Feed
- [ ] Create a post (text only for MVP)
- [ ] Post visibility: public or followers-only
- [ ] Post tagging: attach one or more teams to a post
- [ ] **Team feed:** posts tagged with your favourite team
- [ ] **Global feed:** all public posts, the fallback when there is no favourite team
- [ ] **Following feed:** fresh posts from accounts you follow
- [ ] Pagination or infinite scroll

### 6. Follow and Suggestions
- [ ] Implement one-way follow and unfollow; following does not require approval or a reciprocal follow
- [ ] Show follower and following counts on profiles
- [ ] Define followers-only post access: only the author and their followers can view it
- [ ] "Suggested for you": users with the same favourite team who you don't follow yet
- [ ] Hide suggestions for accounts you already follow

### 7. Responsive Layout
- [ ] Laptop, tablet, and mobile layouts for every Phase 1 screen

---

## Phase 2: Engagement 

- [ ] Likes on posts
- [ ] Comments on posts
- [ ] Reposts
- [ ] Media posts: images, video, links
- [ ] Extended profile fields: skills, projects, contacts, social links
- [ ] Search for users, posts, and events
- [ ] Filters by tags, keywords, location, speaker, organizer

---

## Phase 3: Community 

### Messenger
- [ ] Private messages between users
- [ ] Unread counts

### Events
- [ ] Create and manage events
- [ ] Upcoming events calendar
- [ ] Event chat

### Groups
- [ ] Public, private, and hidden groups
- [ ] Member invitations
- [ ] Join requests
- [ ] Moderation: content review, member management
- [ ] Group chat

### Notifications
- [ ] Missed messages
- [ ] New posts from people you follow
- [ ] Event updates
- [ ] Group join requests

---

## Phase 4: Gamification 

- [ ] Points, levels, and achievements
- [ ] Internal currency
- [ ] Badges shown on profiles
- [ ] Missions and tasks with rewards
- [ ] **Predictor:** predict match results, earn points and badges for correct predictions

---

## Cross-Cutting

- [ ] Backend tests for auth and onboarding
- [ ] Frontend tests for the welcome modal
- [ ] Docker setup runs the full stack locally
- [ ] Error handling and consistent API responses
- [ ] Basic security review (rate limiting on login, input sanitising, upload checks)

---
