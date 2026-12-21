import { inject } from '@angular/core';
import { CanActivateFn, Routes } from '@angular/router';
import { LOGIN_URL, SessionService } from './session.service';

/** Sin sesión del portal Login no se entra a HCM. */
export const authGuard: CanActivateFn = () => {
  if (inject(SessionService).authenticated()) return true;
  window.location.href = `${LOGIN_URL}/login`;
  return false;
};

export const routes: Routes = [
  { path: '', loadComponent: () => import('./home.component').then((m) => m.HomeComponent) },
  { path: 'sso', loadComponent: () => import('./sso.component').then((m) => m.SsoComponent) },
  { path: 'hcm', canActivate: [authGuard], loadChildren: () => import('./hcm/hcm.routes').then((m) => m.HCM_ROUTES) },
];
