import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { hasRole, type Role } from '../../../contracts/roles';
import { AuthService } from './auth.service';

/** Lets the route match only for users with at least `minimum`; others go to the meal log. */
export function roleGuard(minimum: Role): CanMatchFn {
  return async () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    await auth.ready;
    return hasRole(auth.role(), minimum) || router.parseUrl('/');
  };
}
