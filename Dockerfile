# One container: builds the Angular app, then runs the Hono server that serves
# it together with /api/auth, /api/meals, and /api/copilotkit.
FROM node:24-slim

RUN corepack enable
WORKDIR /app

COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

ENV NODE_ENV=production \
    COPILOTKIT_TELEMETRY_DISABLED=true \
    PORT=3210
EXPOSE 3210

# Applies database migrations, then starts the server.
CMD ["pnpm", "start"]
