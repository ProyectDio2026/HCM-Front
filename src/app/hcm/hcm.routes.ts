import { Routes } from '@angular/router';

export const HCM_ROUTES: Routes = [
  {
    path: '',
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
