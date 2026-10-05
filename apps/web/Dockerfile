# Build context is the repo root (see docker-compose.yml), so the workspace lockfile is available.
ARG NODE_VERSION=22.23.2

FROM node:${NODE_VERSION}-alpine

ENV NODE_ENV production

WORKDIR /app

COPY package.json ./
RUN npm i

COPY . .
RUN npm run build
EXPOSE 5173

CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "5173"]
