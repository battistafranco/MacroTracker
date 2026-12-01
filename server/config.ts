/**
 * Environment for the MacroTracker server.
 *
 * Everything is read once at import time; the rest of the server imports the
 * resolved values and never touches process.env again. Loading dotenv here
 * (first import of this module graph) guarantees .env is applied before any
 * value below is computed.
 */
import "dotenv/config";

export const port = Number(process.env.PORT ?? 3210);

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required (see "Sign-in and database" in README.md).`);
  return value;
}

/** Postgres connection string, for example from Neon. */
export const databaseUrl = requireEnv("DATABASE_URL");

/**
 * Public URL people open in the browser. Locally that is the Angular dev
 * server, which proxies /api to this runtime.
 */
export const authUrl = (process.env.BETTER_AUTH_URL?.trim() || "http://localhost:4200").replace(
  /\/$/,
  "",
);
export const authSecret = requireEnv("BETTER_AUTH_SECRET");
export const googleClientId = requireEnv("GOOGLE_CLIENT_ID");
export const googleClientSecret = requireEnv("GOOGLE_CLIENT_SECRET");

/** Comma-separated emails that are always Super Admin. */
export const superAdminEmails = new Set(
  (process.env.SUPER_ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean),
);

/** Built Angular app. Served by this runtime when the folder exists. */
export const staticDir =
  process.env.STATIC_DIR?.trim() || "dist/macrotracker/browser";

/** OpenRouter's OpenAI-compatible chat-completions API. */
export const modelBaseUrl = "https://openrouter.ai/api/v1";
export const modelName =
  process.env.OPENROUTER_MODEL?.trim() || "google/gemma-4-26b-a4b-it";
export const modelApiKey = requireEnv("OPENROUTER_API_KEY");

process.env.OPENAI_BASE_URL = modelBaseUrl;
