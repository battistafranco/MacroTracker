import { Component, inject } from '@angular/core';
import { CopilotChat } from '@copilotkit/angular';
import { AuthService } from '../../auth/auth.service';
import { MacroQuestStore } from '../application/macro-quest-store';
import { MacroDashboard } from './macro-dashboard';
import { MealTimeline } from './meal-timeline';

@Component({
  selector: 'mq-shell',
  imports: [MacroDashboard, MealTimeline, CopilotChat],
  templateUrl: './macroquest-shell.html',
})
export class MacroQuestShell {
  protected readonly store = inject(MacroQuestStore);
  protected readonly auth = inject(AuthService);

  protected clearMealLog(): void {
    if (window.confirm('Delete every meal in your log? This cannot be undone.')) {
      this.store.clearMealLog();
    }
  }
}
