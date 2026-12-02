import { Component, computed, input } from '@angular/core';
import { A2UIChildRef, CopilotA2UIChild } from '@copilotkit/angular/a2ui';

const columnClasses: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
};

/** Lays out its children in up to 4 columns; one column on small screens. */
@Component({
  selector: 'mq-a2ui-grid',
  imports: [CopilotA2UIChild],
  template: `
    <div class="grid gap-4" [class]="columnClass()">
      @for (child of children(); track $index) {
        <copilot-a2ui-child [child]="child" />
      }
    </div>
  `,
})
export class Grid {
  readonly columns = input<number | undefined>(1);
  readonly children = input.required<A2UIChildRef[]>();

  protected readonly columnClass = computed(
    () => columnClasses[Math.min(4, Math.max(1, Math.round(this.columns() ?? 1)))],
  );
}
