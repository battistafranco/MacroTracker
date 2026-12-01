/**
 * MacroTracker server: Google sign-in, the meal log API, the CopilotKit
 * runtime, and (in production) the built Angular app, all on one origin.
 *
 * Locally, `ng serve` proxies /api to this server, so the browser still sees a
 * single origin and no CORS setup is needed.
 */
import { existsSync } from 'node:fs';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { CopilotRuntime, createCopilotRuntimeHandler, InMemoryAgentRunner } from '@copilotkit/runtime/v2';
import { agent } from './agent';
import { auth, requireUser, type AuthVariables } from './auth';
import { modelName, port, staticDir } from './config';
import { mealsApi } from './meals-api';
import { menusApi } from './menus-api';
import { meApi, usersApi } from './users-api';

const runtime = new CopilotRuntime({
  agents: { default: agent },
  runner: new InMemoryAgentRunner(),
  a2ui: {}
});

const app = new Hono<{ Variables: AuthVariables }>();

app.get('/health', (c) =>
  c.json({
    ok: true,
    runtime: 'macrotracker',
    modelName,
  }),
);

app.on(['GET', 'POST'], '/api/auth/*', (c) => auth.handler(c.req.raw));

app.route('/api/me', meApi);
app.route('/api/meals', mealsApi);
app.route('/api/menus', menusApi);
app.route('/api/users', usersApi);

const copilotHandler = createCopilotRuntimeHandler({
  runtime,
  basePath: '/api/copilotkit',
});

// Only signed-in users can talk to the agent (and spend model credits).
// GET /info only lists the agents; the chat requests it before sign-in.
app.use('/api/copilotkit/*', (c, next) =>
  c.req.method === 'GET' && c.req.path === '/api/copilotkit/info' ? next() : requireUser(c, next),
);
app.all('/api/copilotkit/*', (c) => copilotHandler(c.req.raw));

app.all('/api/*', (c) => c.json({ error: 'Not found.' }, 404));

if (existsSync(staticDir)) {
  app.use('*', serveStatic({ root: staticDir }));
  // Single-page app: unknown paths get index.html.
  app.get('*', serveStatic({ path: `${staticDir}/index.html` }));
  console.log(`Serving the Angular app from ${staticDir}`);
}

const server = serve({ fetch: app.fetch, port });
server.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EADDRINUSE') {
    console.error(
      `Port ${port} is already in use. Stop the existing process or set PORT to another value.`,
    );
    process.exit(1);
  }

  throw error;
});

console.log(`MacroTracker server listening at http://127.0.0.1:${port}`);
console.log(`Model: ${modelName} (OpenRouter)`);
