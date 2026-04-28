import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { AuthService } from '@core/auth/services/auth.service';

export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const expectedRoles = (route.data['roles'] as string[] | undefined) ?? [];

  if (auth.hasAnyRole(expectedRoles)) {
    return true;
  }

  if (!auth.isAuthenticated) {
    return router.createUrlTree(['/login']);
  }

  return router.createUrlTree([auth.getDefaultRoute()]);
};
