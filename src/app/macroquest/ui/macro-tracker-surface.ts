import { Component, computed, input, output } from '@angular/core';
import { A2UIClientEventMessage, injectAgentStore } from '@copilotkit/angular';
import { CopilotA2UISurface } from '@copilotkit/angular/a2ui';
import { catalog } from '../ai/catalog';

/** Renders, outside the chat, the A2UI surfaces whose id starts with `surfaceId`. */
@Component({
  selector: 'mq-surface',
  template: `@if (hasContent()) {
    <copilot-a2ui-surface [catalog]="catalog" [operations]="operations()" (action)="action.emit($event)" />
  }`,
  imports: [CopilotA2UISurface],
})
export class MacroQuestSurface {
  /**
   * Prefix of the surface ids this element shows. Not required: the cards read
   * `hasContent()` before this element's inputs are set on the first render.
   */
  readonly surfaceId = input('');
  readonly action = output<A2UIClientEventMessage>();

  private readonly agentStore = injectAgentStore('default');
  protected readonly catalog = catalog;

  protected readonly operations = computed(() => {
    const prefix = this.surfaceId();
    if (!prefix) return [];
    return this.agentStore()
      .messages()
      .flatMap((message) => {
        if (message.role !== 'activity' || message.activityType !== 'a2ui-surface') {
          return [];
        }

        // Missing while the surface is still being built.
        const operations = message.content['a2ui_operations'];
        return Array.isArray(operations) ? operations : [];
      })
      .filter((operation) => surfaceIdOf(operation)?.startsWith(prefix));
  });
  readonly hasContent = computed(() => this.operations().length > 0);
}

/** Every operation (createSurface, updateComponents, ...) names its surface inside its one key. */
function surfaceIdOf(operation: unknown): string | undefined {
  if (!operation || typeof operation !== 'object') return undefined;
  for (const value of Object.values(operation)) {
    if (value && typeof value === 'object' && 'surfaceId' in value && typeof value.surfaceId === 'string') {
      return value.surfaceId;
    }
  }
  return undefined;
}
