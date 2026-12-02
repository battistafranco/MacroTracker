import { Component, computed, input } from '@angular/core';
import { Tone } from './tone';

export interface ChartBar {
  label: string;
  value: number;
}

/** Share of the height the tallest bar takes; the rest is room for the value above it. */
const maxBarHeight = 85;

/** Vertical bars, such as calories per day. Screen readers get the same data as a table. */
@Component({
  selector: 'mq-a2ui-bar-chart',
  template: `
    <figure class="flex flex-col gap-3" [attr.data-macro]="tone() ?? 'neutral'">
      <figcaption class="text-sm font-bold">{{ title() }}</figcaption>
      <div class="relative flex h-40 items-end gap-2" aria-hidden="true">
        @if (goalOffset(); as offset) {
          <div class="absolute inset-x-0 border-t border-dashed border-base-content/40" [style.bottom.%]="offset">
            <span class="absolute -top-5 right-0 text-xs text-base-content/60">Goal {{ goal() }} {{ unit() }}</span>
          </div>
        }
        @for (bar of scaled(); track $index) {
          <div class="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            <span class="text-[0.65rem] font-semibold text-base-content/70">{{ bar.value }}</span>
            <span class="mq-bar-fill block w-full rounded-t-md" [style.height.%]="bar.height"></span>
          </div>
        }
      </div>
      <div class="flex gap-2" aria-hidden="true">
        @for (bar of bars(); track $index) {
          <span class="min-w-0 flex-1 truncate text-center text-xs text-base-content/60">{{ bar.label }}</span>
        }
      </div>
      <table class="sr-only">
        <thead>
          <tr>
            <th scope="col">Label</th>
            <th scope="col">{{ unit() || 'Value' }}</th>
          </tr>
        </thead>
        <tbody>
          @for (bar of bars(); track $index) {
            <tr>
              <th scope="row">{{ bar.label }}</th>
              <td>{{ bar.value }}</td>
            </tr>
          }
        </tbody>
      </table>
      @if (goal() !== undefined) {
        <p class="sr-only">Goal: {{ goal() }} {{ unit() }}</p>
      }
    </figure>
  `,
})
export class BarChart {
  readonly title = input.required<string>();
  readonly bars = input.required<ChartBar[]>();
  readonly unit = input<string>('');
  readonly goal = input<number>();
  readonly tone = input<Tone>();

  private readonly max = computed(() =>
    Math.max(1, this.goal() ?? 0, ...this.bars().map((bar) => bar.value)),
  );
  protected readonly scaled = computed(() =>
    this.bars().map((bar) => ({
      value: bar.value,
      height: Math.max(0, (bar.value / this.max()) * maxBarHeight),
    })),
  );
  protected readonly goalOffset = computed(() => {
    const goal = this.goal();
    return goal ? (goal / this.max()) * maxBarHeight : undefined;
  });
}
