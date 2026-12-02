import { Component, inject, signal } from '@angular/core';
import { A2UIClientEventMessage, connectAgentContext } from '@copilotkit/angular';
import { insightsPrompt } from '../ai/insights-prompt';
import { insightsSurface } from '../ai/surface-ids';
import { injectA2UIActionForwarder } from '../application/a2ui-actions';
import { MacroQuestStore } from '../application/macro-quest-store';
import { MacroQuestSurface } from './macro-tracker-surface';

/** The dashboard the agent generates when asked about the meal history. */
@Component({
  selector: 'mq-insights',
  imports: [MacroQuestSurface],
  template: `
    <section class="mq-card p-6 sm:p-8" aria-labelledby="insights-title">
      <p class="text-xs font-bold uppercase tracking-[0.18em] text-base-content/50">Last 14 days</p>
      <h2 id="insights-title" class="text-2xl font-black tracking-tight">Insights</h2>
      <p class="sr-only" role="status">{{ surface.hasContent() ? 'The insights dashboard is ready.' : '' }}</p>
      @if (!surface.hasContent()) {
        <p class="text-sm text-base-content/60">
          Ask the chat about your week, such as "How was my week?", and the dashboard will appear here.
        </p>
      }
      @if (error()) {
        <div role="alert" class="alert alert-error mt-4">{{ error() }}</div>
      }
      <mq-surface
        #surface
        class="mt-4 block"
        [surfaceId]="surfaceId"
        (action)="handleAction($event)"
      />
    </section>
  `,
})
export class Insights {
  private readonly store = inject(MacroQuestStore);
  private readonly forwardToAgent = injectA2UIActionForwarder();

  protected readonly surfaceId = insightsSurface;
  protected readonly error = signal('');

  constructor() {
    connectAgentContext({
      description: 'How to show insights about the meal history with render_a2ui',
      value: insightsPrompt,
    });
    connectAgentContext(() => ({
      description:
        'Meal history summary for insights: totals per day for the last 14 days (oldest first, today last), the goals, and top foods',
      value: JSON.stringify(this.store.insightsSummary()),
    }));
  }

  /** Buttons in the dashboard (for example, "Show protein") are answered by the agent. */
  protected async handleAction(event: A2UIClientEventMessage): Promise<void> {
    this.error.set('');
    if (!(await this.forwardToAgent(event))) {
      this.error.set('The chat could not answer. Try again.');
    }
  }
}
