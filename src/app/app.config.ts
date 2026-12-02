import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { anyActivityContentSchema, provideCopilotKit, registerRenderActivityMessage } from '@copilotkit/angular';
import { routes } from './app.routes';
import { catalog } from './macroquest/ai/catalog';
import { NoopActivity } from './macroquest/ai/noop-activity';

if (typeof globalThis.fetch === 'function') {
  globalThis.fetch = globalThis.fetch.bind(globalThis);
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideRouter(routes),
    provideCopilotKit({      // Same origin as the page: the server in production, the dev proxy locally.

      runtimeUrl: '/api/copilotkit',
      a2ui: { catalog, includeSchema: true },
      suggestionsConfig: [
        {
          suggestions: [
            {
              title: 'Recommend meals',
              message: `Ask me from which cuisine I should recommend meals.
                After that show me a few recommendations and add an option to add them to the meal log.`,
            },
            {
              title: 'How was my week?',
              message: 'How was my week? Show me an insights dashboard of my last 7 days.',
            },
          ],
          available: 'always',
        },
      ],
    }),
    provideAppInitializer(() => {
      registerRenderActivityMessage({
        activityType: 'a2ui-surface',
        component: NoopActivity,
        content: anyActivityContentSchema,
      });
    }),

  ],
};
