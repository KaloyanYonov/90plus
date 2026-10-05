# Build context is the repo root (see docker-compose.yml), so the workspace lockfile is available.
ARG NODE_VERSION=22.23.2
ARG PNPM_VERSION=12.9.1

FROM node:${NODE_VERSION}-alpine

ENV NODE_ENV production

RUN npm install -g pnpm@${PNPM_VERSION}

WORKDIR /usr/src/app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/web/package.json apps/web/
COPY apps/backend/package.json apps/backend/
RUN pnpm install --frozen-lockfile --filter web...

COPY apps/web apps/web
RUN pnpm --filter web build

WORKDIR /usr/src/app/apps/web

EXPOSE 5173

CMD ["pnpm", "preview", "--host", "0.0.0.0", "--port", "5173"]
