ARG NODE_VERSION=22.23.2

FROM node:${NODE_VERSION}-alpine

ENV NODE_ENV production

WORKDIR /app

COPY package.json ./
RUN npm install --include=dev

COPY . .
RUN npm run build
EXPOSE 5173

CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "5173"]
