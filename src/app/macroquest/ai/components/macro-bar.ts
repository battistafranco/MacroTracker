import { Component, computed, input } from '@angular/core';
import { Tone } from './tone';

let nextId = 0;

/** Progress of one value toward its goal. */
@Component({
  selector: 'mq-a2ui-macro-bar',
  template: `
    <div class="flex flex-col gap-1.5" [attr.data-macro]="tone() ?? 'neutral'">
      <div class="flex items-baseline justify-between gap-3 text-sm">
        <span class="font-semibold" [id]="labelId">{{ label() }}</span>
        <span class="text-base-content/70">{{ value() }} / {{ goal() }} · {{ percent() }}%</span>
      </div>
      <div
        class="mq-bar"
        role="meter"
        aria-valuemin="0"
        [attr.aria-valuemax]="goal()"
        [attr.aria-valuenow]="value()"
        [attr.aria-valuetext]="value() + ' of ' + goal() + ', ' + percent() + '%'"
        [attr.aria-labelledby]="labelId"
      >
        <span class="mq-bar-fill" [style.width.%]="barWidth()"></span>
      </div>
    </div>
  `,
})
export class MacroBar {
  protected readonly labelId = `mq-macro-bar-${nextId++}`;

  readonly label = input.required<string>();
  readonly value = input.required<number>();
  readonly goal = input.required<number>();
  readonly tone = input<Tone>();

  protected readonly percent = computed(() =>
    this.goal() > 0 ? Math.round((this.value() / this.goal()) * 100) : 0,
  );
  protected readonly barWidth = computed(() => Math.min(100, Math.max(0, this.percent())));
}
