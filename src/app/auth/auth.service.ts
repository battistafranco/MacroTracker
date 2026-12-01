import { Service, computed, signal } from '@angular/core';
import { createAuthClient } from 'better-auth/client';
import { hasRole, type Role } from '../../../contracts/roles';

export interface SignedInUser {
  name: string;
  email: string;
  image?: string | null;
  role: Role;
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
  readonly role = computed(() => this.user()?.role);
  readonly isAdmin = computed(() => hasRole(this.role(), 'admin'));
  readonly isSuperAdmin = computed(() => hasRole(this.role(), 'super_admin'));
  readonly error = computed(() => {
    const state = this.state();
    return state.status === 'signed-out' ? state.error : undefined;
  });

  /** Resolves once we know whether someone is signed in (route guards wait for it). */
  readonly ready: Promise<void> = this.loadSession();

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
    try {
      const response = await fetch('/api/me');
      if (response.status === 401) {
        this.state.set({ status: 'signed-out' });
        return;
      }
      if (!response.ok) throw new Error(`GET /api/me failed with ${response.status}`);
      this.state.set({ status: 'signed-in', user: (await response.json()) as SignedInUser });
    } catch (error) {
      console.error(error);
      this.state.set({
        status: 'signed-out',
        error: 'Could not check your session. Refresh to try again.',
      });
    }
  }
}
