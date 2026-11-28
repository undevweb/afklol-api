# Dev local uniquement (docker-compose.yml). Le deploiement utilise Dockerfile.prod.
FROM node:22-alpine

WORKDIR /app

RUN npm install -g pnpm@12.8.1 @nestjs/cli

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .

CMD ["pnpm", "run", "start"]
