import { Component, input } from '@angular/core';

/** A short titled list, such as top foods or tips. */
@Component({
  selector: 'mq-a2ui-insight-list',
  template: `
    <section class="flex flex-col gap-2">
      <h3 class="text-sm font-bold">{{ title() }}</h3>
      <ul class="flex list-disc flex-col gap-1 pl-5 text-sm text-base-content/80">
        @for (item of items(); track $index) {
          <li>{{ item }}</li>
        }
      </ul>
    </section>
  `,
})
export class InsightList {
  readonly title = input.required<string>();
  readonly items = input.required<string[]>();
}
