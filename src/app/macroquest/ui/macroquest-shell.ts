import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CopilotChat } from '@copilotkit/angular';
import { AuthService } from '../../auth/auth.service';
import { MacroQuestStore } from '../application/macro-quest-store';
import { MacroDashboard } from './macro-dashboard';
import { MealTimeline } from './meal-timeline';
import { PresetMenus } from './preset-menus';

@Component({
  selector: 'mq-shell',
  imports: [MacroDashboard, MealTimeline, PresetMenus, CopilotChat, RouterLink],
  templateUrl: './macroquest-shell.html',
})
export class MacroQuestShell {
  protected readonly store = inject(MacroQuestStore);
  protected readonly auth = inject(AuthService);

  constructor() {
    // Admins may have changed the menus since the last visit.
    this.store.loadMenus();
  }

  protected clearMealLog(): void {
    if (window.confirm('Delete every meal in your log? This cannot be undone.')) {
      this.store.clearMealLog();
    }
  }
}
