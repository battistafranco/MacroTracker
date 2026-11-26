import { Component, inject } from '@angular/core';
import { AuthService } from './auth/auth.service';
import { SignIn } from './auth/sign-in';
import { MacroQuestShell } from './macroquest/ui/macroquest-shell';

@Component({
  selector: 'app-root',
  imports: [MacroQuestShell, SignIn],
  templateUrl: './app.html',
})
export class App {
  protected readonly auth = inject(AuthService);
}
