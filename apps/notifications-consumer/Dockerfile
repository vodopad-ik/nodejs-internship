FROM node:20-alpine AS base
RUN corepack enable pnpm

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY packages ./packages
COPY apps/main-api/prisma ./apps/main-api/prisma
COPY apps/notifications-consumer ./apps/notifications-consumer

RUN pnpm install --frozen-lockfile
RUN pnpm --filter @innogram/notifications-consumer prisma:generate
RUN pnpm --filter @innogram/notifications-consumer build

CMD ["node", "apps/notifications-consumer/dist/main.js"]
