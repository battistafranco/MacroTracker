import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { isRole, roleLabels, roles, type Role } from '../../../contracts/roles';
import { AuthService } from '../auth/auth.service';

interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** Super Admin through SUPER_ADMIN_EMAILS; the role cannot be changed here. */
  locked: boolean;
}

/** Lists users and lets a Super Admin change their role. */
@Component({
  selector: 'mq-user-admin',
  imports: [RouterLink],
  template: `
    <main class="min-h-dvh bg-base-200 text-base-content">
      <div class="mx-auto flex w-full max-w-5xl flex-col gap-6 px-5 py-8 sm:px-8 sm:py-10">
        <header class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p class="text-xs font-bold uppercase tracking-[0.18em] text-base-content/50">Super Admin</p>
            <h1 class="text-4xl font-black tracking-tight">Users</h1>
          </div>
          <a routerLink="/" class="btn btn-ghost rounded-full border border-base-300/80">Back to log</a>
        </header>

        <p class="sr-only" aria-live="polite">{{ status() }}</p>
        @if (error()) {
          <div role="alert" class="alert alert-error">{{ error() }}</div>
        }

        <section class="card mq-card" aria-labelledby="user-list-title">
          <div class="card-body gap-3 p-6">
            <h2 id="user-list-title" class="text-2xl font-black">Roles</h2>
            <p class="text-sm text-base-content/60">
              User: logs meals and uses menus. Admin: also manages menus. Super Admin: also manages
              roles. Changes apply the next time that person loads the app.
            </p>
            @if (loading()) {
              <span class="loading loading-spinner" aria-label="Loading users"></span>
            } @else {
              <div class="overflow-x-auto rounded-2xl border border-base-300">
                <table class="table mq-table">
                  <thead>
                    <tr>
                      <th scope="col">Name</th>
                      <th scope="col">Email</th>
                      <th scope="col">Role</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (user of users(); track user.id) {
                      @let fixed = user.locked || user.email === auth.user()?.email;
                      <tr>
                        <th scope="row" class="font-semibold">{{ user.name }}</th>
                        <td>{{ user.email }}</td>
                        <td>
                          <select
                            class="select select-bordered select-sm"
                            [attr.aria-label]="'Role for ' + user.name"
                            [disabled]="fixed || savingId() === user.id"
                            #roleSelect
                            (change)="changeRole(user, roleSelect)"
                          >
                            @for (role of roles; track role) {
                              <option [value]="role" [selected]="role === user.role">{{ roleLabels[role] }}</option>
                            }
                          </select>
                          @if (user.locked) {
                            <span class="ml-2 text-xs text-base-content/60">Set by SUPER_ADMIN_EMAILS</span>
                          } @else if (fixed) {
                            <span class="ml-2 text-xs text-base-content/60">You</span>
                          }
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        </section>
      </div>
    </main>
  `,
})
export class UserAdmin {
  private readonly http = inject(HttpClient);
  protected readonly auth = inject(AuthService);

  protected readonly roles = roles;
  protected readonly roleLabels = roleLabels;
  protected readonly users = signal<ManagedUser[]>([]);
  protected readonly loading = signal(true);
  protected readonly savingId = signal('');
  protected readonly error = signal('');
  protected readonly status = signal('');

  constructor() {
    this.reload();
  }

  protected changeRole(user: ManagedUser, select: HTMLSelectElement): void {
    const value = select.value;
    if (!isRole(value) || value === user.role) return;
    this.savingId.set(user.id);
    this.error.set('');
    this.http.put(`/api/users/${encodeURIComponent(user.id)}/role`, { role: value }).subscribe({
      next: () => {
        this.savingId.set('');
        this.users.update((list) => list.map((u) => (u.id === user.id ? { ...u, role: value } : u)));
        this.status.set(`${user.name} is now ${roleLabels[value]}.`);
      },
      error: (error: unknown) => {
        this.savingId.set('');
        this.error.set(messageFor(error));
        // Put the select back to the saved role.
        select.value = user.role;
      },
    });
  }

  private reload(): void {
    this.http.get<ManagedUser[]>('/api/users').subscribe({
      next: (users) => {
        this.users.set(users);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(messageFor(error));
      },
    });
  }
}

function messageFor(error: unknown): string {
  if (error instanceof HttpErrorResponse && typeof error.error?.error === 'string') {
    return error.error.error;
  }
  return 'Something went wrong. Try again.';
}
