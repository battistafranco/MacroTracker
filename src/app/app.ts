import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthService } from './auth/auth.service';
import { SignIn } from './auth/sign-in';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SignIn],
  templateUrl: './app.html',
})
export class App {
  protected readonly auth = inject(AuthService);
}
