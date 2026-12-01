import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { CopilotChat } from '@copilotkit/angular';
import { Observable } from 'rxjs';
import { MenuInput, MenuItem, PresetMenu } from '../../../contracts/menu-schema';
import { MacroQuestStore } from '../macroquest/application/macro-quest-store';
import { MenusApi } from '../macroquest/application/menus-api';
import { getMenuTotals } from '../macroquest/domain/preset-menu';

/** Create, edit, deactivate, and delete preset menus. Admins only. */
@Component({
  selector: 'mq-menu-admin',
  imports: [CopilotChat, ReactiveFormsModule, RouterLink],
  templateUrl: './menu-admin.html',
})
export class MenuAdmin {
  private readonly api = inject(MenusApi);
  // Also registers the chat tools when this screen is opened directly.
  protected readonly store = inject(MacroQuestStore);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly menus = signal<PresetMenu[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly status = signal('');
  /** `null`: no form open. `''`: creating a new menu. Otherwise the id being edited. */
  protected readonly editingId = signal<string | null>(null);
  protected readonly menuTotals = getMenuTotals;

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    description: ['', Validators.maxLength(500)],
    active: [true],
    items: this.fb.array([this.itemGroup()]),
  });

  constructor() {
    this.reload();
    this.store.menuCreated.pipe(takeUntilDestroyed()).subscribe((menu) => {
      this.status.set(`Created "${menu.name}".`);
      this.reload();
    });
  }

  protected get items(): FormArray {
    return this.form.controls.items;
  }

  protected newMenu(): void {
    this.openForm('', { name: '', description: '', active: true, items: [emptyItem()] });
  }

  protected edit(menu: PresetMenu): void {
    this.openForm(menu.id, menu);
  }

  protected cancel(): void {
    this.editingId.set(null);
  }

  protected addItem(): void {
    this.items.push(this.itemGroup());
  }

  protected removeItem(index: number): void {
    if (this.items.length > 1) this.items.removeAt(index);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Check the highlighted fields.');
      return;
    }
    const id = this.editingId();
    const menu = this.form.getRawValue() as MenuInput;
    this.run(id ? this.api.update(id, menu) : this.api.create(menu), () => {
      this.editingId.set(null);
      this.status.set(`Saved "${menu.name}".`);
    });
  }

  protected toggleActive(menu: PresetMenu): void {
    const { id, ...input } = menu;
    this.run(this.api.update(id, { ...input, active: !menu.active }), () =>
      this.status.set(`${menu.active ? 'Deactivated' : 'Activated'} "${menu.name}".`),
    );
  }

  protected remove(menu: PresetMenu): void {
    if (!window.confirm(`Delete the menu "${menu.name}"? This cannot be undone.`)) return;
    this.run(this.api.remove(menu.id), () => this.status.set(`Deleted "${menu.name}".`));
  }

  protected invalid(path: string): boolean {
    const control = this.form.get(path);
    return !!control && control.invalid && control.touched;
  }

  private openForm(id: string, menu: MenuInput): void {
    this.form.controls.items.clear();
    for (const item of menu.items) this.items.push(this.itemGroup(item));
    this.form.reset({ name: menu.name, description: menu.description, active: menu.active });
    this.error.set('');
    this.status.set('');
    this.editingId.set(id);
  }

  private itemGroup(item: MenuItem = emptyItem()) {
    return this.fb.group({
      name: [item.name, [Validators.required, Validators.maxLength(200)]],
      servingLabel: [item.servingLabel, [Validators.required, Validators.maxLength(200)]],
      servings: [item.servings, [Validators.required, Validators.min(0.1), Validators.max(20)]],
      calories: [item.calories, [Validators.required, Validators.min(0)]],
      protein: [item.protein, [Validators.required, Validators.min(0)]],
      carbs: [item.carbs, [Validators.required, Validators.min(0)]],
      fat: [item.fat, [Validators.required, Validators.min(0)]],
    });
  }

  /** Runs a change, then reloads the list. */
  private run(request: Observable<unknown>, done: () => void): void {
    this.saving.set(true);
    this.error.set('');
    request.subscribe({
      next: () => {
        this.saving.set(false);
        done();
        this.reload();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.error.set(messageFor(error));
      },
    });
  }

  private reload(): void {
    this.api.list(true).subscribe({
      next: (menus) => {
        this.menus.set(menus);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(messageFor(error));
      },
    });
  }
}

function emptyItem(): MenuItem {
  return { name: '', servingLabel: '1 serving', servings: 1, calories: 0, protein: 0, carbs: 0, fat: 0 };
}

function messageFor(error: unknown): string {
  if (error instanceof HttpErrorResponse && error.status === 403) {
    return 'You do not have permission to manage menus.';
  }
  return 'Something went wrong. Try again.';
}
