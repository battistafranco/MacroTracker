import { Service, computed, signal } from '@angular/core';
import { createAuthClient } from 'better-auth/client';

export interface SignedInUser {
  name: string;
  email: string;
  image?: string | null;
}

type AuthState =
  | { status: 'loading' }
  | { status: 'signed-out'; error?: string }
  | { status: 'signed-in'; user: SignedInUser };

/** Google sign-in through Better Auth, served by our own /api/auth routes. */
@Service()
export class AuthService {
  // Defaults to this page's origin and /api/auth.
  private readonly client = createAuthClient();
  private readonly state = signal<AuthState>({ status: 'loading' });

  readonly status = computed(() => this.state().status);
  readonly user = computed(() => {
    const state = this.state();
    return state.status === 'signed-in' ? state.user : undefined;
  });
  readonly error = computed(() => {
    const state = this.state();
    return state.status === 'signed-out' ? state.error : undefined;
  });

  constructor() {
    void this.loadSession();
  }

  async signInWithGoogle(): Promise<void> {
    const { error } = await this.client.signIn.social({ provider: 'google', callbackURL: '/' });
    if (error) {
      this.state.set({ status: 'signed-out', error: 'Google sign-in could not start. Try again.' });
    }
  }

  async signOut(): Promise<void> {
    await this.client.signOut();
    // Reload so the chat and meal log start clean for the next person.
    window.location.assign('/');
  }

  private async loadSession(): Promise<void> {
    const { data, error } = await this.client.getSession();
    if (error || !data) {
      this.state.set({
        status: 'signed-out',
        error: error ? 'Could not check your session. Refresh to try again.' : undefined,
      });
      return;
    }
    const { name, email, image } = data.user;
    this.state.set({ status: 'signed-in', user: { name, email, image } });
  }
}
