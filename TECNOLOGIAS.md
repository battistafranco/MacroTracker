# Tecnologías aplicadas en el proyecto

Proyecto: **MacroQuest** (`angular-a2ui-macroquest`) — una aplicación de registro de comidas (meal log) con chat agéntico, código de ejemplo del artículo *Agentic UI with Angular and CopilotKit*. Esta rama corresponde al capítulo 6 del artículo: **Activity Messages**.

## 1. Frontend (SPA)

| Tecnología | Versión | Uso en el proyecto |
|---|---|---|
| [Angular](https://angular.dev) | 22.2 | Framework principal. Componentes standalone y estado basado en **signals** (`MacroQuestStore` mantiene el meal log en una sola signal). |
| Angular CDK | 22.2 | Utilidades de UI (accesibilidad, comportamiento). |
| Angular Router / Forms / HttpClient | 22.2 | Navegación, formularios e HTTP. Incluye un interceptor funcional (`mockMealsInterceptor`) para datos de comidas simulados. |
| RxJS | 7.8 | Programación reactiva (fijado por override de pnpm). |
| TypeScript | ~6.0 | Lenguaje de todo el proyecto (frontend y backend). |

### Estructura del feature (`src/app/macroquest/`)

- `domain/` — tipos de nutrición y cálculos puros (modelos, factorías, quest days).
- `application/` — servicio del meal log (`MacroQuestStore`) e interceptores.
- `ui/` — componentes Angular standalone (dashboard de macros, timeline de comidas, workbench, confirmación de borradores, actividad de análisis de comida).

## 2. Estilos

| Tecnología | Versión | Uso |
|---|---|---|
| [Tailwind CSS](https://tailwindcss.com) | 4.3 | Framework CSS utility-first, integrado vía `@tailwindcss/postcss`. |
| [daisyUI](https://daisyui.com) | 5.7 | Biblioteca de componentes sobre Tailwind. |
| PostCSS | 8.5 | Pipeline de procesamiento CSS (`.postcssrc.json`). |

## 3. Capa agéntica / IA

| Tecnología | Versión | Uso |
|---|---|---|
| [CopilotKit Angular](https://docs.copilotkit.ai) (`@copilotkit/angular`) | 0.5 | Chat de CopilotKit en el frontend (`provideCopilotKit`, labels del chat). |
| CopilotKit Runtime (`@copilotkit/runtime/v2`) | 1.79 | Runtime del agente en el servidor: `CopilotRuntime`, `BuiltInAgent`, `InMemoryAgentRunner`, `defineTool`. |
| [AG-UI Protocol](https://ag-ui.com) (`@ag-ui/core`) | 1.0 | Protocolo de eventos agente↔UI (base de los *activity messages*). |
| [Zod](https://zod.dev) | 4.6 | Validación/esquemas de los parámetros de las tools del agente (p. ej. `analyze_meal`). |

### Agente

- Un único `BuiltInAgent` de CopilotKit que responde desde un system prompt.
- Tool de servidor `analyze_meal`: analiza una comida (imagen/descripción) y devuelve la nutrición (calorías, carbohidratos, grasas, etc.).
- Middleware del agente que reenvía el progreso del análisis como **activity messages** hacia la UI (`forwardMealAnalysis`).

## 4. Backend / Runtime (`server/`)

| Tecnología | Versión | Uso |
|---|---|---|
| Node.js | (según `.nvmrc`) | Entorno de ejecución del runtime. |
| [Hono](https://hono.dev) | 4.13 | Framework HTTP ligero: endpoint `/health`, CORS para `http://localhost:4200` y montaje del handler de CopilotKit en `/api/copilotkit`. |
| `@hono/node-server` | 2.1 | Adaptador de Hono para Node (puerto 3210 por defecto). |
| tsx | 4.23 | Ejecución de TypeScript con watch (`tsx watch server/index.ts`). |
| dotenv | 18 | Carga de configuración desde `.env` (proveedor de modelo, claves, etc.). |

## 5. Modelos de lenguaje (LLM)

Configurable mediante `COPILOT_MODEL_PROVIDER` en `.env`:

- **OpenRouter** (por defecto en el README): API compatible con OpenAI en `https://openrouter.ai/api/v1`. Modelo por defecto: `google/gemma-4-26b-a4b-it`. Requiere `OPENROUTER_API_KEY`.
- **Local — llama.cpp**: servidor local compatible con OpenAI en `http://127.0.0.1:8080/v1` con el modelo **Gemma 4 26B (QAT)**; el script `scripts/start-llama-server.sh` descarga el modelo en el primer uso.

## 6. Testing

| Tecnología | Versión | Uso |
|---|---|---|
| [Playwright](https://playwright.dev) (`@playwright/test`) | 1.64 | Tests de integración end-to-end (`tests/integration/macroquest-workflow.spec.ts`, con fixtures de fotos de comidas). |
| `ng test` | — | Script de tests unitarios de Angular disponible en `package.json`. |

## 7. Herramientas de desarrollo y build

| Tecnología | Versión | Uso |
|---|---|---|
| [pnpm](https://pnpm.io) | 10.33 | Gestor de paquetes (con overrides, `pnpm-lock.yaml`). |
| Angular CLI / `@angular/build` | 22.2 | Build (`ng build`, builder `application` basado en esbuild) y dev server. |
| concurrently | 10 | Orquestación de procesos: `start:all` levanta llama.cpp + runtime + UI en paralelo. |
| Prettier | 3.9 | Formateo de código (`.prettierrc`). |
| EditorConfig | — | Convenciones de editor (`.editorconfig`). |
| MCP (Model Context Protocol) | — | Servidor MCP `angular-cli` configurado para asistentes de código (`.mcp.json`, `.vscode/mcp.json`). |

## 8. Scripts principales

```bash
pnpm run start:ui              # Dev server de Angular (http://localhost:4200)
pnpm run start:runtime         # Runtime CopilotKit (Hono, puerto 3210)
pnpm run start:llama           # Servidor local llama.cpp
pnpm run start:all             # Todo junto con modelo local
pnpm run start:all:openrouter  # Runtime + UI usando OpenRouter
pnpm run build                 # Build de producción
pnpm run test:integration      # Tests Playwright
```

## 9. Arquitectura en resumen

```
┌───────────────────────────┐        AG-UI / HTTP        ┌─────────────────────────────┐
│  Angular 22 (localhost:   │ ─────────────────────────▶ │  Runtime CopilotKit (Hono,  │
│  4200)                    │                            │  Node, puerto 3210)         │
│  • MacroQuestStore        │ ◀───────────────────────── │  • BuiltInAgent             │
│  • CopilotKit chat        │   activity messages        │  • Tool analyze_meal        │
│  • UI Tailwind + daisyUI  │                            └──────────────┬──────────────┘
└───────────────────────────┘                                           │ OpenAI-compatible API
                                                                        ▼
                                                        llama.cpp local u OpenRouter (Gemma 4)
```
