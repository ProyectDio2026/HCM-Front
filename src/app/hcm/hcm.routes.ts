import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { SessionService } from '../session.service';

export const licenseGuard: CanActivateFn = () => {
  const session = inject(SessionService);
  const router = inject(Router);
  if (!session.licensed()) return router.createUrlTree(['/hcm/no-licenciado']);
  return true;
};

export const HCM_ROUTES: Routes = [
  {
    path: 'no-licenciado',
    loadComponent: () => import('./not-licensed.component').then((m) => m.NotLicensedComponent),
  },
  {
    path: '',
    canActivate: [licenseGuard],
    loadComponent: () => import('./layout.component').then((m) => m.HcmLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'employees' },
      { path: 'employees', loadComponent: () => import('./employees.component').then((m) => m.EmployeesComponent) },
      { path: 'employees/:id', loadComponent: () => import('./employee-detail.component').then((m) => m.EmployeeDetailComponent) },
      { path: 'contracts', loadComponent: () => import('./contracts.component').then((m) => m.ContractsComponent) },
      { path: 'leave', loadComponent: () => import('./leave.component').then((m) => m.LeaveComponent) },
      { path: 'payroll', loadComponent: () => import('./payroll.component').then((m) => m.PayrollComponent) },
      { path: 'payroll/runs/:id', loadComponent: () => import('./run.component').then((m) => m.RunComponent) },
      { path: 'catalog', loadComponent: () => import('./catalog.component').then((m) => m.CatalogComponent) },
      { path: 'params', loadComponent: () => import('./params.component').then((m) => m.ParamsComponent) },
      { path: 'payslips', loadComponent: () => import('./payslips.component').then((m) => m.PayslipsComponent) },
    ],
  },
];
