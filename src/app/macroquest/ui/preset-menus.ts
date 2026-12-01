import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PresetMenu } from '../../../../contracts/menu-schema';
import { getMenuTotals } from '../domain/preset-menu';

@Component({
  selector: 'mq-preset-menus',
  imports: [RouterLink],
  template: `
    <section class="card mq-card" aria-labelledby="preset-menus-title">
      <div class="card-body gap-3 p-6">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-xs font-bold uppercase tracking-wide text-base-content/60">One click</p>
            <h2 id="preset-menus-title" class="text-2xl font-black">Quick menus</h2>
          </div>
          @if (canManage()) {
            <a routerLink="/admin/menus" class="btn btn-ghost btn-sm rounded-full border border-base-300">
              Manage menus
            </a>
          }
        </div>

        @if (menus().length === 0) {
          <p class="text-sm text-base-content/60">No menus yet.</p>
        } @else {
          <p class="text-sm text-base-content/60">
            Pick one to add it to today's log as a draft. You can adjust portions before confirming.
          </p>
          <ul class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            @for (menu of menus(); track menu.id) {
              @let totals = menuTotals(menu);
              <li>
                <button
                  type="button"
                  class="flex h-full w-full cursor-pointer flex-col gap-1 rounded-2xl border border-base-300 bg-base-100 px-4 py-3 text-left transition hover:border-primary/50 hover:bg-base-200/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  [attr.aria-label]="'Add ' + menu.name + ' to today\\'s log, ' + totals.calories + ' kcal'"
                  (click)="menuSelected.emit(menu)"
                >
                  <span class="font-bold tracking-tight">{{ menu.name }}</span>
                  @if (menu.description) {
                    <span class="line-clamp-2 text-sm text-base-content/60">{{ menu.description }}</span>
                  }
                  <span class="mt-auto pt-1 text-sm">
                    <span class="font-black">{{ totals.calories }} kcal</span>
                    <span class="text-base-content/60">
                      · {{ totals.protein }}g P · {{ totals.carbs }}g C · {{ totals.fat }}g F
                    </span>
                  </span>
                </button>
              </li>
            }
          </ul>
        }
      </div>
    </section>
  `,
})
export class PresetMenus {
  readonly menus = input.required<PresetMenu[]>();
  readonly canManage = input(false);
  readonly menuSelected = output<PresetMenu>();

  protected readonly menuTotals = getMenuTotals;
}
