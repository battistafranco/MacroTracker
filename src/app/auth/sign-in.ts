import { Component, inject, signal } from '@angular/core';
import { AuthService } from './auth.service';

@Component({
  selector: 'mq-sign-in',
  template: `
    <main class="flex min-h-dvh items-center justify-center bg-base-200 px-5 text-base-content">
      <section
        class="flex w-full max-w-sm flex-col gap-6 rounded-2xl border border-base-300/70 bg-base-100 p-8 shadow-xl"
        aria-labelledby="sign-in-title"
      >
        <div>
          <p class="text-xs font-bold uppercase tracking-[0.18em] text-base-content/50">
            Nutrition log
          </p>
          <h1 id="sign-in-title" class="text-4xl font-black tracking-tight">MacroTracker</h1>
        </div>
        <p class="text-base-content/70">Sign in to keep your meal log between visits.</p>

        <button
          type="button"
          class="btn btn-primary rounded-full"
          [disabled]="pending()"
          (click)="signIn()"
        >
          @if (pending()) {
            <span class="loading loading-spinner loading-sm" aria-hidden="true"></span>
            Opening Google…
          } @else {
            Continue with Google
          }
        </button>

        @if (auth.error(); as error) {
          <p role="alert" class="text-sm text-error">{{ error }}</p>
        }
      </section>
    </main>
  `,
})
export class SignIn {
  protected readonly auth = inject(AuthService);
  protected readonly pending = signal(false);

  protected async signIn(): Promise<void> {
    this.pending.set(true);
    await this.auth.signInWithGoogle();
    // Still here means the redirect did not happen.
    this.pending.set(false);
  }
}
