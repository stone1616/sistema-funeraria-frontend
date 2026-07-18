import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { LoginService } from '../../features/login/login.service';

export const authGuard: CanActivateFn = (route) => {
  const loginService = inject(LoginService);
  const router = inject(Router);

  if (!loginService.isLoggedIn()) {
    router.navigate(['/login']);
    return false;
  }

  const role = loginService.currentUserRole();
  const allowedRoles = route.data?.['roles'] as string[] | undefined;

  if (allowedRoles && (!role || !allowedRoles.includes(role))) {
    router.navigate(['/dashboard']);
    return false;
  }

  return true;
};
