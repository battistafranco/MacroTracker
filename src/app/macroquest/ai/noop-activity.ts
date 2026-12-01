import { ActivityMessage } from '@ag-ui/core';
import { Component, input } from '@angular/core';
import { ActivityRenderer } from '@copilotkit/angular';

/** Keeps A2UI surfaces out of the chat; `mq-surface` shows them on the main screen. */
@Component({
  template: '',
})
export class NoopActivity implements ActivityRenderer {
  readonly agent = input(undefined);
  readonly activityType = input('');
  readonly content = input('');
  readonly message = input.required<ActivityMessage>();
}
