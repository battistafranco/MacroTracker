import { Component, computed, output } from '@angular/core';
import { A2UIClientEventMessage, injectAgentStore } from '@copilotkit/angular';
import { CopilotA2UISurface } from '@copilotkit/angular/a2ui';
import { catalog } from '../ai/catalog';

/** Renders the A2UI surfaces of the conversation outside the chat. */
@Component({
  selector: 'mq-surface',
  template: `@if (hasContent()) {
    <copilot-a2ui-surface [catalog]="catalog" [operations]="operations()" (action)="action.emit($event)" />
  }`,
  imports: [CopilotA2UISurface],
})
export class MacroQuestSurface {
  readonly action = output<A2UIClientEventMessage>();

  private readonly agentStore = injectAgentStore('default');
  protected readonly catalog = catalog;

  protected readonly operations = computed(() =>
    this.agentStore()
      .messages()
      .flatMap((message) => {
        if (message.role !== 'activity' || message.activityType !== 'a2ui-surface') {
          return [];
        }

        // Missing while the surface is still being built.
        const operations = message.content['a2ui_operations'];
        return Array.isArray(operations) ? operations : [];
      }),
  );
  readonly hasContent = computed(() => this.operations().length > 0);
}
