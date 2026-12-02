import { Component, input } from '@angular/core';

@Component({
  selector: 'mq-a2ui-text',
  template: `<p>{{ text() }}</p>`,
})
export class Text {
  readonly text = input.required<string>();
}
