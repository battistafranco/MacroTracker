import { Component, input } from '@angular/core';
import { Tone } from './tone';

/** One number with a label, like the macro cards of the dashboard. */
@Component({
  selector: 'mq-a2ui-stat-tile',
  template: `
    <article class="mq-stat h-full" [attr.data-macro]="tone() ?? 'neutral'">
      <div class="mq-stat-glow"></div>
      <p class="mq-stat-label">{{ label() }}</p>
      <p class="mq-stat-value mt-0.5">{{ value() }}</p>
      @if (hint()) {
        <p class="mq-stat-sub mt-2">{{ hint() }}</p>
      }
    </article>
  `,
})
export class StatTile {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly hint = input<string>();
  readonly tone = input<Tone>();
}
