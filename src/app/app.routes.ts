import { Routes } from '@angular/router';
import { roleGuard } from './auth/role.guard';
import { MacroQuestShell } from './macroquest/ui/macroquest-shell';

export const routes: Routes = [
  { path: '', component: MacroQuestShell, title: 'MacroTracker' },
  {
    path: 'admin/menus',
    canMatch: [roleGuard('admin')],
    loadComponent: () => import('./admin/menu-admin').then((m) => m.MenuAdmin),
    title: 'Menus · MacroTracker',
  },
  {
    path: 'admin/users',
    canMatch: [roleGuard('super_admin')],
    loadComponent: () => import('./admin/user-admin').then((m) => m.UserAdmin),
    title: 'Users · MacroTracker',
  },
  { path: '**', redirectTo: '' },
];
