import { Component, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Collapsible header menu with the account and log actions.
 * Disclosure pattern: a button with aria-expanded that shows a list of links and buttons.
 */
@Component({
  selector: 'mq-account-menu',
  imports: [RouterLink],
  host: {
    class: 'relative inline-block',
    '(document:click)': 'closeOnOutsideClick($event)',
    '(keydown.escape)': 'close(true)',
    '(focusout)': 'closeOnFocusOut($event)',
  },
  template: `
    <button
      #toggle
      type="button"
      class="btn btn-ghost rounded-full border border-base-300/80"
      aria-controls="account-menu-panel"
      [attr.aria-expanded]="open()"
      (click)="open.set(!open())"
    >
      <span class="max-w-40 truncate">{{ userName() }}</span>
      <svg aria-hidden="true" viewBox="0 0 20 20" class="size-4 transition-transform" [class.rotate-180]="open()">
        <path fill="currentColor" d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4Z" />
      </svg>
    </button>

    @if (open()) {
      <div
        id="account-menu-panel"
        class="absolute right-0 z-30 mt-2 w-60 rounded-box border border-base-300 bg-base-100 p-2 shadow-lg"
      >
        <p class="truncate px-3 py-2 text-xs text-base-content/60" [title]="userEmail()">{{ userEmail() }}</p>
        <ul class="menu w-full p-0">
          @if (canManageMenus()) {
            <li><a routerLink="/admin/menus" (click)="close()">Manage menus</a></li>
          }
          @if (canManageUsers()) {
            <li><a routerLink="/admin/users" (click)="close()">Users and roles</a></li>
          }
          <li>
            <button type="button" (click)="close(); resetLog.emit()">Reset log</button>
          </li>
          <li>
            <button type="button" (click)="close(); signOut.emit()">Sign out</button>
          </li>
        </ul>
      </div>
    }
  `,
})
export class AccountMenu {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly toggle = viewChild.required<ElementRef<HTMLButtonElement>>('toggle');

  readonly userName = input.required<string>();
  readonly userEmail = input.required<string>();
  readonly canManageMenus = input(false);
  readonly canManageUsers = input(false);
  readonly resetLog = output<void>();
  readonly signOut = output<void>();

  protected readonly open = signal(false);

  protected close(returnFocus = false): void {
    if (!this.open()) return;
    this.open.set(false);
    if (returnFocus) this.toggle().nativeElement.focus();
  }

  protected closeOnOutsideClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.close();
  }

  /** Close when keyboard focus moves past the last item. */
  protected closeOnFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && !this.host.nativeElement.contains(next)) this.close();
  }
}
