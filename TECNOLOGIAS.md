# Tecnologías aplicadas en el proyecto

Proyecto: **MacroTracker** (`macrotracker`): un registro de comidas (meal log) con chat agéntico. Cada usuario entra con Google y su registro se guarda en Postgres.

## 1. Frontend (SPA)

| Tecnología | Versión | Uso en el proyecto |
|---|---|---|
| [Angular](https://angular.dev) | 22.2 | Framework principal. Componentes standalone y estado basado en **signals** (`MacroQuestStore` mantiene el meal log en una sola signal). |
| Angular CDK | 22.2 | Utilidades de UI (accesibilidad, comportamiento). |
| Angular HttpClient | 22.2 | Llamadas a la API (`MealLogApi`, `MenusApi`). |
| Angular Router | 22.2 | Rutas: registro (`/`), admin de menús y de usuarios (carga diferida, con `roleGuard`). |
| Angular Reactive Forms | 22.2 | Formulario del ABM de menús (`FormArray` para los alimentos). |
| RxJS | 7.8 | Programación reactiva (fijado por override de pnpm). |
| TypeScript | ~6.0 | Lenguaje de todo el proyecto (frontend y backend). |

### Estructura del feature (`src/app/macroquest/`)

- `domain/`: tipos de nutrición y cálculos puros (modelos, factorías, días).
- `application/`: el store del meal log (`MacroQuestStore`) y el cliente de la API (`MealLogApi`).
- `ui/`: componentes Angular standalone (dashboard de macros, timeline de comidas, workbench, confirmación de borradores, actividad de análisis de comida).

El login vive en `src/app/auth/` (`AuthService`, la pantalla `SignIn` y `roleGuard`). Las pantallas de administración, en `src/app/admin/`.

## 2. Estilos

| Tecnología | Versión | Uso |
|---|---|---|
| [Tailwind CSS](https://tailwindcss.com) | 4.3 | Framework CSS utility-first, integrado vía `@tailwindcss/postcss`. |
| [daisyUI](https://daisyui.com) | 5.7 | Biblioteca de componentes sobre Tailwind. |
| PostCSS | 8.5 | Pipeline de procesamiento CSS (`.postcssrc.json`). |

## 3. Capa agéntica / IA

| Tecnología | Versión | Uso |
|---|---|---|
| [CopilotKit Angular](https://docs.copilotkit.ai) (`@copilotkit/angular`) | 0.5 | Chat de CopilotKit en el frontend (`provideCopilotKit`). |
| CopilotKit Runtime (`@copilotkit/runtime/v2`) | 1.79 | Runtime del agente en el servidor: `CopilotRuntime`, `BuiltInAgent`, `InMemoryAgentRunner`, `defineTool`. |
| [AG-UI Protocol](https://ag-ui.com) (`@ag-ui/core`) | 1.0 | Protocolo de eventos agente↔UI (base de los *activity messages*). |
| [Zod](https://zod.dev) | 4.6 | Validación de esquemas: parámetros de las tools del agente y cuerpo de la API de comidas (`contracts/`). |

### Agente

- Un único `BuiltInAgent` de CopilotKit con un system prompt.
- Tool de servidor `analyze_meal`: analiza la foto de una comida y devuelve la nutrición (calorías, proteínas, carbohidratos, grasas).
- Middleware del agente que reenvía el progreso del análisis como **activity messages** hacia la UI (`forwardMealAnalysis`).
- Tools de frontend para cambiar de día y una confirmación *human in the loop* antes de agregar una comida.
- Tool `create_menu` (solo Admin o más): el agente propone un menú predeterminado y se guarda recién cuando la persona lo confirma en el chat.
- A2UI: el agente genera superficies con `render_a2ui` usando un catálogo propio (`Grid`, `StatTile`, `MacroBar`, `BarChart`, `InsightList`). Se muestran fuera del chat con `mq-surface`, filtradas por el prefijo del `surfaceId`: recomendaciones de comidas e *Insights* (dashboard de los últimos 14 días).

## 4. Backend (`server/`)

| Tecnología | Versión | Uso |
|---|---|---|
| Node.js | 24 (`.nvmrc`) | Entorno de ejecución del servidor. |
| [Hono](https://hono.dev) | 4.13 | Framework HTTP: `/health`, `/api/auth/*`, `/api/meals`, `/api/copilotkit/*` y, en producción, los archivos de la app Angular. |
| `@hono/node-server` | 2.1 | Adaptador de Hono para Node (puerto 3210 por defecto, o `PORT`). |
| tsx | 4.23 | Ejecuta el servidor TypeScript directamente (con watch en desarrollo). |
| dotenv | 18 | Carga la configuración desde `.env`. |

## 5. Autenticación y base de datos

| Tecnología | Versión | Uso |
|---|---|---|
| [Better Auth](https://www.better-auth.com) | 1.7 | Login con Google (`server/auth.ts`). Las sesiones se guardan en Postgres y se envían en una cookie. Campo extra `role` en el usuario. |
| [Drizzle ORM](https://orm.drizzle.team) | 0.45 | Esquema (`server/db/schema.ts`), consultas y migraciones (`server/db/migrations`). |
| drizzle-kit | 0.31 | Genera las migraciones SQL (`pnpm db:generate`). |
| postgres (postgres.js) | 4.1 | Driver de Postgres. |
| [Neon](https://neon.tech) | — | Postgres administrado. |

### Roles

Tres niveles, definidos en `contracts/roles.ts`: **User** (registra comidas y usa los menús), **Admin** (además, ABM de menús) y **Super Admin** (además, asigna roles). El servidor los controla con `requireRole`; los emails de `SUPER_ADMIN_EMAILS` son siempre Super Admin.

## 6. Modelo de lenguaje (LLM)

[OpenRouter](https://openrouter.ai): API compatible con OpenAI en `https://openrouter.ai/api/v1`. Modelo por defecto: `google/gemini-3.8-flash` (se cambia con `OPENROUTER_MODEL`). Requiere `OPENROUTER_API_KEY`.

## 7. Deploy

| Tecnología | Uso |
|---|---|
| Docker | `Dockerfile`: compila la app Angular y corre un solo servidor Node que la sirve junto con la API. |
| [Render](https://render.com) | `render.yaml`: servicio web que se despliega automáticamente con cada push a `production`. Las migraciones corren al arrancar. |

## 8. Herramientas de desarrollo y build

| Tecnología | Versión | Uso |
|---|---|---|
| [pnpm](https://pnpm.io) | 10.33 | Gestor de paquetes (con overrides, `pnpm-lock.yaml`). |
| Angular CLI / `@angular/build` | 22.2 | Build (`ng build`, builder `application` basado en esbuild) y dev server con proxy de `/api` (`proxy.conf.json`). |
| concurrently | 10 | `pnpm dev` levanta el servidor y la UI en paralelo. |
| cross-env | 10 | Variables de entorno en los scripts, para que funcionen en Windows, macOS y Linux. |
| Prettier | 3.9 | Formateo de código (`.prettierrc`). |
| EditorConfig | — | Convenciones de editor (`.editorconfig`). |
| MCP (Model Context Protocol) | — | Servidor MCP `angular-cli` configurado para asistentes de código (`.mcp.json`, `.vscode/mcp.json`). |

## 9. Scripts principales

```bash
pnpm dev              # Servidor + UI en desarrollo (http://localhost:4200)
pnpm start:ui         # Solo el dev server de Angular
pnpm start:runtime    # Solo el servidor (Hono, puerto 3210)
pnpm build            # Build de producción de Angular
pnpm start            # Producción: migraciones + servidor
pnpm db:generate      # Generar una migración después de cambiar el esquema
pnpm db:migrate       # Aplicar migraciones pendientes
```

## 10. Arquitectura en resumen

```
┌───────────────────────────┐    mismo origen (/api)    ┌──────────────────────────────┐
│  Angular 22               │ ────────────────────────▶ │  Servidor Hono (Node)        │
│  • Login con Google       │                           │  • Better Auth (/api/auth)   │
│  • MacroQuestStore        │ ◀──────────────────────── │  • API de comidas (/api/meals)│
│  • Chat de CopilotKit     │    AG-UI / activity msgs  │  • CopilotKit + analyze_meal │
└───────────────────────────┘                           └──────┬─────────────────┬─────┘
                                                               │                 │
                                                               ▼                 ▼
                                                      Postgres (Neon)   OpenRouter (Gemini)
```
