# MacroTracker implementation guidance

MacroTracker is an Angular 22 meal log with a CopilotKit chat. Each user signs
in with Google and their meal log is stored in Postgres.

## Structure

- `src/app/macroquest/`: the meal-log feature. Preserve its boundaries: pure
  nutrition types and calculations belong in `domain/`, the store
  (`MacroQuestStore`, one signal holding the state) and the API client belong
  in `application/`, and standalone Angular UI belongs in `ui/`.
- `src/app/auth/`: Better Auth client (`AuthService`) and the sign-in screen.
- `contracts/`: Zod schemas shared by the frontend and the server.
- `server/`: one Hono server.
  - `auth.ts`: Better Auth with Google sign-in; `requireUser` protects routes.
  - `meals-api.ts`: `/api/meals`, scoped to the signed-in user.
  - `agent.ts`: one CopilotKit `BuiltInAgent` with the `analyze_meal` tool,
    calling OpenRouter.
  - `db/`: Drizzle schema, client, and migrations.
  - `index.ts`: mounts the routes and, in production, serves the Angular build.

The browser always talks to the server on the same origin: in development
through the `ng serve` proxy (`proxy.conf.json`), in production because the
server serves the app.

## Conventions

Use the repository's Angular 22 and signal-based patterns. Preserve keyboard
and assistive-technology behavior for UI changes. Every `/api` route except
sign-in and the CopilotKit info request must require a signed-in user, and
every query must be scoped to that user. Do not alter secrets (`.env`) or
generated build output.

After changing `server/db/schema.ts`, run `pnpm db:generate` and commit the new
migration.

Before finishing, run `pnpm build`.
