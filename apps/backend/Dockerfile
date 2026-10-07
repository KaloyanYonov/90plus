ARG NODE_VERSION=22.23.2

FROM node:${NODE_VERSION}-alpine

ENV NODE_ENV production

WORKDIR /app

COPY package.json ./
RUN npm i

COPY . .

USER node
EXPOSE 4000

CMD ["npm", "start"]
