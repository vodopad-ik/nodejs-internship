FROM node:20-alpine

RUN corepack enable && corepack prepare pnpm@9.0.0 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY packages ./packages
COPY apps/client-app ./apps/client-app

RUN pnpm install --frozen-lockfile
RUN pnpm --filter @innogram/client-app build

EXPOSE 3002

CMD ["pnpm", "--filter", "@innogram/client-app", "start"]
