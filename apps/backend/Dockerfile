# Build context is the repo root (see docker-compose.yml), so the workspace lockfile is available.
ARG NODE_VERSION=22.23.2

FROM node:${NODE_VERSION}-alpine

ENV NODE_ENV production

WORKDIR /app

# Install only the backend's production dependencies. Manifests are copied first so this layer is cached.
COPY package.json ./
RUN npm i

COPY . .

USER node
EXPOSE 4000

CMD ["npm", "start"]
