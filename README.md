# MacroTracker

A meal log with an AI chat. Sign in with Google, send a photo of your meal, and the agent estimates its calories, protein, carbs, and fat. You confirm the meal before it is added to your log. Ask the chat "How was my week?" and it builds an insights dashboard of your last 14 days with A2UI. Admins can also set up preset menus that anyone adds to their log with one click.

Built with Angular 22, CopilotKit (AG-UI), Hono, Better Auth, Drizzle, and Postgres. The model runs on [OpenRouter](https://openrouter.ai). See [TECNOLOGIAS.md](TECNOLOGIAS.md) for the full stack.

## Setup

### 1. Accounts

- **[OpenRouter](https://openrouter.ai)**: create an API key. Setting a spending limit is a good idea.
- **[Neon](https://neon.tech)**: create a Postgres project and copy its connection string. Any Postgres works.
- **[Google Cloud](https://console.cloud.google.com/apis/credentials)**: create an OAuth client:
  1. Configure the OAuth consent screen (External). While the app is in testing, add each account that signs in as a test user.
  2. Create an OAuth client ID of type Web application.
  3. Authorized JavaScript origins: `http://localhost:4200` and your production URL.
  4. Authorized redirect URIs: `http://localhost:4200/api/auth/callback/google` and `https://<your-domain>/api/auth/callback/google`.

### 2. `.env`

```dotenv
OPENROUTER_API_KEY=
OPENROUTER_MODEL=google/gemini-3.8-flash
DATABASE_URL=postgres://user:password@host/db?sslmode=require
BETTER_AUTH_SECRET=     # a long random string
BETTER_AUTH_URL=http://localhost:4200
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
SUPER_ADMIN_EMAILS=you@gmail.com   # comma-separated
```

To generate `BETTER_AUTH_SECRET`:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### 3. Roles

| Role | Can |
|---|---|
| User | Log meals, use the chat, add preset menus to the log |
| Admin | Also create, edit, deactivate, and delete preset menus (`/admin/menus`), or ask the chat (on the log or on that page) to create one and confirm it |
| Super Admin | Also change other users' roles (`/admin/users`) |

Everyone who signs in starts as User. Emails in `SUPER_ADMIN_EMAILS` are always Super Admin; use it for the first one, then promote others from `/admin/users`.

### 4. Run locally

```sh
pnpm install
pnpm db:migrate
pnpm dev
```

Open http://localhost:4200 (not `127.0.0.1`: Google treats it as a different address). `ng serve` proxies `/api` to the server on port 3210 (see `proxy.conf.json`), so the browser sees a single origin.

After changing `server/db/schema.ts`, run `pnpm db:generate` and commit the new file in `server/db/migrations`.

## Deploy

The `Dockerfile` builds the Angular app and runs one Node server that serves it along with the API. The container applies database migrations when it starts.

On Render, `render.yaml` describes the service:

1. In the Render dashboard, choose New → Blueprint and pick this repository.
2. Enter the values it asks for. `BETTER_AUTH_URL` is the service URL Render assigns, for example `https://macrotracker-1234.onrender.com` (no trailing slash). Render generates `BETTER_AUTH_SECRET`.
3. Add that URL to the Google OAuth client, as a JavaScript origin and with `/api/auth/callback/google` as a redirect URI.

Every push to the `production` branch deploys. The free plan sleeps when idle; the first request after that takes about a minute.

Chat threads are kept in server memory, so they reset when the server restarts. Run a single instance.
