# Build context is the repo root (see docker-compose.yml), so the workspace lockfile is available.
ARG NODE_VERSION=22.23.2
ARG PNPM_VERSION=12.9.1

FROM node:${NODE_VERSION}-alpine

ENV NODE_ENV production

RUN npm install -g pnpm@${PNPM_VERSION}

WORKDIR /usr/src/app

# Install only the backend's production dependencies. Manifests are copied first so this layer is cached.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY apps/backend/package.json apps/backend/
RUN pnpm install --prod --frozen-lockfile --filter backend...

COPY apps/backend apps/backend

USER node

WORKDIR /usr/src/app/apps/backend

EXPOSE 4000

CMD ["./node_modules/.bin/tsx", "src/index.ts"]
