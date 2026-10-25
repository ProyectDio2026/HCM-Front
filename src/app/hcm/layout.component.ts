import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SessionControlsComponent } from '../session-controls.component';
import { SessionService } from '../session.service';

interface NavLink {
  path: string;
  label: string;
  scope: string | null;
  icon: string;
}

@Component({
  selector: 'dio-hcm-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, SessionControlsComponent],
  template: `
    <div class="min-h-screen bg-[#f4f5f8] lg:grid lg:grid-cols-[15.5rem_1fr]">
      <aside class="flex flex-col border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:h-screen lg:border-r lg:border-b-0">
        <a routerLink="/hcm/employees" class="flex items-center gap-3 px-5 py-5">
          <span class="grid size-9 place-items-center rounded-xl bg-indigo-600 text-sm font-bold text-white">D</span>
          <span>
            <span class="block text-sm font-semibold tracking-tight text-slate-950">DIO HCM</span>
            <span class="block text-xs text-slate-400">Talento</span>
          </span>
        </a>
        <nav class="grid content-start gap-0.5 px-3 lg:flex-1 lg:overflow-y-auto">
          @for (item of links(); track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="bg-indigo-50 text-indigo-700"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-950"
            >
              <svg class="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <path [attr.d]="item.icon" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              {{ item.label }}
            </a>
          }
        </nav>
        <div class="mt-4 border-t border-slate-100 p-3 lg:mt-auto">
          <div class="mb-3 rounded-xl bg-slate-50 px-3 py-3">
            <dio-session-controls />
          </div>
          <a routerLink="/" class="btn-soft w-full">Inicio</a>
        </div>
      </aside>
      <div class="min-w-0">
        <div class="px-4 py-6 sm:px-8">
          <router-outlet />
        </div>
      </div>
    </div>
  `,
})
export class HcmLayoutComponent {
  readonly session = inject(SessionService);
  private readonly entries: NavLink[] = [
    { path: '/hcm/employees', label: 'Empleados', scope: null, icon: 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 19v-1a3.5 3.5 0 0 0-2.5-3.35M16.5 5.1a3 3 0 0 1 0 5.8' },
    { path: '/hcm/contracts', label: 'Contratos', scope: 'hcm.contract.read', icon: 'M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5M8 13h8M8 17h5' },
    { path: '/hcm/leave', label: 'Ausencias', scope: 'hcm.leave.read', icon: 'M8 3v3M16 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z' },
    { path: '/hcm/payroll', label: 'Nómina', scope: 'hcm.payroll.read', icon: 'M4 6h5v12H4zM10.5 10h4v8h-4zM16 4h4v14h-4z' },
    { path: '/hcm/catalog', label: 'Conceptos y cuentas', scope: 'hcm.payroll.config', icon: 'M6 6h15l-1.5 9h-12zM6 6 5 3H2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z' },
    { path: '/hcm/params', label: 'Parámetros', scope: 'hcm.payroll.config', icon: 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19.4 15a7.8 7.8 0 0 0 .1-2l2-1.2-2-3.4-2.3.6a8 8 0 0 0-1.7-1L15 5h-4l-.5 2.9a8 8 0 0 0-1.7 1L6.5 8.4l-2 3.4L6.5 13a7.8 7.8 0 0 0 .1 2l-2 1.2 2 3.4 2.3-.6a8 8 0 0 0 1.7 1L11 22h4l.5-2.9a8 8 0 0 0 1.7-1l2.3.6 2-3.4z' },
    { path: '/hcm/payslips', label: 'Desprendibles', scope: 'hcm.payslip.read', icon: 'M7 3h10a1 1 0 0 1 1 1v17l-2-1.2L14 21l-2-1.2L10 21l-2-1.2L6 21V4a1 1 0 0 1 1-1zM9 8h6M9 12h6' },
  ];

  links(): NavLink[] {
    return this.entries.filter((item) => !item.scope || this.session.can(item.scope));
  }
}
