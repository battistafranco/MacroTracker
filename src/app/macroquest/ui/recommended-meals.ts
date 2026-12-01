import { Component, inject, signal } from '@angular/core';
import {
  A2UIClientEventMessage,
  CopilotKit,
  connectAgentContext,
  injectAgentStore,
} from '@copilotkit/angular';
import z from 'zod';
import { mealDraftSchema } from '../../../../contracts/meal-draft-schema';
import { addMealAction, recommendedMealsPrompt } from '../ai/recommended-meals-prompt';
import { MacroQuestStore } from '../application/macro-quest-store';
import { MacroQuestSurface } from './macro-tracker-surface';

/** What an "add to log" button sends. The model may leave out notes and confidence. */
const recommendedMealSchema = mealDraftSchema.extend({
  notes: z.string().default(''),
  items: z
    .array(
      mealDraftSchema.shape.items.element.extend({
        confidence: z.number().min(0).max(1).default(0.7),
      }),
    )
    .min(1),
});

/** Shows the surfaces the agent generates, such as meal recommendations. */
@Component({
  selector: 'mq-recommended-meals',
  imports: [MacroQuestSurface],
  template: `
    <section class="mq-card p-6 sm:p-8" aria-labelledby="recommended-meals-title">
      <p class="text-xs font-bold uppercase tracking-[0.18em] text-base-content/50">For the rest of today</p>
      <h2 id="recommended-meals-title" class="text-2xl font-black tracking-tight">Recommended meals</h2>
      @if (surface.hasContent()) {
        <p class="sr-only" role="status">{{ status() }}</p>
      } @else {
        <p class="text-sm text-base-content/60">Ask the chat to recommend meals and they will appear here.</p>
      }
      @if (error()) {
        <div role="alert" class="alert alert-error mt-4">{{ error() }}</div>
      }
      <mq-surface #surface class="mt-4 block overflow-x-auto" (action)="handleAction($event)" />
    </section>
  `,
})
export class RecommendedMeals {
  private readonly store = inject(MacroQuestStore);
  private readonly copilotKit = inject(CopilotKit);
  private readonly agentStore = injectAgentStore('default');

  protected readonly error = signal('');
  protected readonly status = signal('');

  constructor() {
    connectAgentContext({
      description: 'How to show meal recommendations with render_a2ui',
      value: recommendedMealsPrompt,
    });
  }

  protected handleAction(event: A2UIClientEventMessage): void {
    this.error.set('');
    const { name, context } = event.userAction;
    if (name !== addMealAction) {
      void this.forwardToAgent(event);
      return;
    }
    const meal = recommendedMealSchema.safeParse(context);
    if (!meal.success) {
      console.error(meal.error);
      this.error.set('This recommendation is incomplete, so it could not be added. Ask the chat to try again.');
      return;
    }
    this.store.applyMealDraft(meal.data);
    this.status.set(`Added ${meal.data.title} to today's log as a draft.`);
  }

  /** Any other button (for example, picking a cuisine) is answered by the agent. */
  private async forwardToAgent(event: A2UIClientEventMessage): Promise<void> {
    const agent = this.agentStore().agent;
    if (agent.isRunning) return;
    const { core } = this.copilotKit;
    try {
      core.setProperties({ ...core.properties, a2uiAction: event });
      await core.runAgent({ agent });
    } catch (error) {
      console.error(error);
      this.error.set('The chat could not answer. Try again.');
    } finally {
      const { a2uiAction: _a2uiAction, ...rest } = core.properties;
      core.setProperties(rest);
    }
  }
}
