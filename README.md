# Agentic UI with Angular and CopilotKit

Example code for the article [Agentic UI with Angular and CopilotKit](https://soverius.ai/blog/agentic-ui-with-angular-and-copilotkit).

## Chapter branches

Each branch contains the code up to and including that chapter:

- [Starting with a Basic Chat](https://github.com/Soverius-AI/agentic-ui-with-ag-ui/tree/article/01-basic-chat)
- [Agent Context — A Shared Understanding](https://github.com/Soverius-AI/agentic-ui-with-ag-ui/tree/article/02-agent-context)
- [Frontend Tool Calling](https://github.com/Soverius-AI/agentic-ui-with-ag-ui/tree/article/03-frontend-tool-calling)
- [Backend Tool Calling](https://github.com/Soverius-AI/agentic-ui-with-ag-ui/tree/article/04-backend-tool-calling)
- [Human in the Loop](https://github.com/Soverius-AI/agentic-ui-with-ag-ui/tree/article/05-human-in-the-loop)
- [Activity Messages](https://github.com/Soverius-AI/agentic-ui-with-ag-ui/tree/article/06-activity-messages)

## Model

OpenRouter is the default setup. Install dependencies with `pnpm install`, copy `.env.example` to `.env`, and configure your OpenRouter key and Gemma 4 model:

```dotenv
COPILOT_MODEL_PROVIDER=openrouter
OPENROUTER_API_KEY=your-openrouter-key
OPENROUTER_MODEL=google/gemma-4-26b-a4b-it
```

Run `pnpm run start:all:openrouter`.

Alternatively, use local inference with llama.cpp. Install llama.cpp, set `COPILOT_MODEL_PROVIDER=local` in `.env`, and run `pnpm run start:all`. The local server script downloads the Gemma 4 model on first use.

Open the application at http://localhost:4200.

## Sign-in and database

The `production` branch adds Google sign-in ([Better Auth](https://www.better-auth.com)) and stores each user's meal log in Postgres ([Drizzle](https://orm.drizzle.team)). Every `/api` route except sign-in needs a signed-in user, so strangers cannot use your model credits.

### 1. Create a Postgres database

Create a free project at [Neon](https://neon.tech) and copy its connection string. Any Postgres works.

### 2. Create Google OAuth credentials

In [Google Cloud Console](https://console.cloud.google.com/apis/credentials):

1. Configure the OAuth consent screen (External; add yourself as a test user while the app is in testing).
2. Create credentials → OAuth client ID → Web application.
3. Authorized JavaScript origins: `http://localhost:4200` and your production URL.
4. Authorized redirect URIs: `http://localhost:4200/api/auth/callback/google` and `https://<your-domain>/api/auth/callback/google`.

### 3. Configure `.env`

```dotenv
DATABASE_URL=postgres://user:password@host/db?sslmode=require
BETTER_AUTH_SECRET=   # a long random string, e.g. `openssl rand -base64 32`
BETTER_AUTH_URL=http://localhost:4200   # the URL people open; your domain in production
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

Plus the model settings above.

### 4. Run locally

```sh
pnpm db:migrate
pnpm run start:all:openrouter
```

`ng serve` proxies `/api` to the server (see `proxy.conf.json`), so the browser sees a single origin.

After changing `server/db/schema.ts`, run `pnpm db:generate` and commit the new file in `server/db/migrations`.

### Deploy

The `Dockerfile` builds the Angular app and runs one Node server that serves it along with the API. It works on Render, Railway, Fly.io, or Google Cloud Run. Set the same environment variables there, with `BETTER_AUTH_URL` set to your public URL. The container applies migrations when it starts.

On Render, `render.yaml` describes the service:

1. In the Render dashboard, choose New → Blueprint and pick this repository.
2. Enter the values it asks for. `BETTER_AUTH_URL` is the service URL, for example `https://macrotracker.onrender.com` (no trailing slash). Render generates `BETTER_AUTH_SECRET`.
3. Add that URL to the Google OAuth client: as a JavaScript origin, and with `/api/auth/callback/google` as a redirect URI.

The free plan sleeps when idle; the first request after that takes about a minute.

Chat threads are still kept in server memory, so they reset when the server restarts. Run a single instance.
