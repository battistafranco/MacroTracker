import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import { HumanInTheLoopToolCall } from '@copilotkit/angular';
import { MenuDraft, menuDraftSchema } from '../../../../contracts/menu-schema';
import { MacroQuestStore } from '../application/macro-quest-store';
import { getMenuTotals } from '../domain/preset-menu';

/** Shows the menu the agent proposes. Nothing is saved until an admin confirms. */
@Component({
  selector: 'mq-menu-draft-confirmation',
  template: `
    <section
      class="my-2 rounded-2xl border border-base-300 bg-base-100 p-4"
      [attr.aria-label]="'New menu: ' + (toolCall().args.name ?? '')"
    >
      <p class="text-xs font-bold uppercase tracking-wide text-base-content/60">New menu</p>
      <p class="text-lg font-bold">{{ toolCall().args.name }}</p>

      @if (draft(); as menu) {
        @if (menu.description) {
          <p class="text-sm text-base-content/70">{{ menu.description }}</p>
        }
        <ul class="mt-2 flex flex-col gap-2">
          @for (item of menu.items; track $index) {
            <li class="text-sm">
              <span class="font-semibold">{{ item.name }}</span>
              · {{ item.servings }} × {{ item.servingLabel }}
              <span class="block text-xs text-base-content/60">
                Per serving: {{ item.calories }} kcal, {{ item.protein }} g protein,
                {{ item.carbs }} g carbs, {{ item.fat }} g fat
              </span>
            </li>
          }
        </ul>
        @let totals = menuTotals(menu);
        <p class="mt-2 text-sm font-semibold">
          Total: {{ totals.calories }} kcal, {{ totals.protein }} g protein, {{ totals.carbs }} g carbs,
          {{ totals.fat }} g fat
        </p>
      } @else if (toolCall().status === 'executing') {
        <p role="alert" class="mt-2 text-sm text-error">
          The proposed menu has missing or invalid values, so it cannot be created.
        </p>
      }

      @if (error()) {
        <p role="alert" class="mt-2 text-sm text-error">{{ error() }}</p>
      }
      @if (toolCall().status === 'executing') {
        <div class="mt-3 flex gap-2">
          @if (draft()) {
            <button type="button" class="btn btn-primary btn-sm" [disabled]="saving()" (click)="confirm()">
              {{ saving() ? 'Creating…' : 'Create menu' }}
            </button>
          }
          <button type="button" class="btn btn-ghost btn-sm" [disabled]="saving()" (click)="cancel()">
            Cancel
          </button>
        </div>
      }
      <p role="status" class="text-sm text-base-content/70">{{ outcome() }}</p>
    </section>
  `,
})
export class MenuDraftConfirmation {
  readonly toolCall = input.required<HumanInTheLoopToolCall<MenuDraft>>();

  private readonly store = inject(MacroQuestStore);

  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly menuTotals = getMenuTotals;

  /** The proposed menu once its arguments are complete and valid. */
  protected readonly draft = computed(() => {
    const call = this.toolCall();
    if (call.status === 'in-progress') return undefined;
    return menuDraftSchema.safeParse(call.args).data;
  });

  protected readonly outcome = computed(() => {
    const call = this.toolCall();
    if (call.status !== 'complete') return '';
    return wasAccepted(call.result) ? 'Menu created.' : 'Menu not created.';
  });

  protected confirm(): void {
    const call = this.toolCall();
    const draft = this.draft();
    if (call.status !== 'executing' || !draft || this.saving()) return;
    this.saving.set(true);
    this.error.set('');
    // Answer the agent only once the server has saved the menu.
    this.store.createMenu(draft).subscribe({
      next: (menu) => {
        // Stay disabled until the answer arrives, so the menu is not created twice.
        call.respond({ accepted: true, menuId: menu.id, name: menu.name });
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(messageFor(error));
      },
    });
  }

  protected cancel(): void {
    const call = this.toolCall();
    if (call.status !== 'executing' || this.saving()) return;
    const reason = this.draft()
      ? this.error() || 'The user cancelled.'
      : 'The menu had missing or invalid values.';
    call.respond({ accepted: false, reason });
  }
}

function wasAccepted(result: string): boolean {
  try {
    return JSON.parse(result)?.accepted === true;
  } catch {
    return false;
  }
}

function messageFor(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 401) return 'Your session expired. Sign in again.';
    if (error.status === 403) return 'You do not have permission to manage menus.';
  }
  return 'Could not create the menu. Try again.';
}
