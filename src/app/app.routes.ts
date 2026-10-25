import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./home.component').then((m) => m.HomeComponent) },
  { path: 'hcm', loadChildren: () => import('./hcm/hcm.routes').then((m) => m.HCM_ROUTES) },
];
