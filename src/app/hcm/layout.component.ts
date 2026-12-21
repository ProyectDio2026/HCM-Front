import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { LOGIN_URL, Role, SessionService } from '../session.service';

interface NavLink {
  path: string;
  label: string;
  scope: string | null;
  icon: string;
}

const ROLE_LABELS: Record<Role, string> = {
  hr_manager: 'Gestión humana',
  payroll_analyst: 'Analista de nómina',
  payroll_approver: 'Aprobador de nómina',
  hcm_readonly: 'Solo lectura',
};

@Component({
  selector: 'dio-hcm-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="min-h-screen lg:grid lg:grid-cols-[16.5rem_1fr]">
      <!-- Barra superior en celular -->
      <header class="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-ink-950 px-4 lg:hidden">
        <a routerLink="/hcm/employees" class="flex items-center gap-2.5">
          <img src="logo-dio.svg" alt="DIO" class="h-6 w-auto" />
          <span class="rounded-md bg-accent-400/15 px-1.5 py-0.5 text-[10px] font-bold tracking-widest text-accent-300">HCM</span>
        </a>
        <button type="button" class="grid size-10 place-items-center rounded-xl border border-white/15 text-white" (click)="menu.set(true)" aria-label="Abrir menú" [attr.aria-expanded]="menu()">
          <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
      </header>

      @if (menu()) {
        <div class="fixed inset-0 z-40 bg-ink-950/60 backdrop-blur-sm lg:hidden" (click)="menu.set(false)" aria-hidden="true"></div>
      }

      <!-- Menú lateral -->
      <aside
        class="fixed inset-y-0 left-0 z-50 flex w-[16.5rem] flex-col overflow-hidden bg-ink-950 text-white transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0"
        [class.-translate-x-full]="!menu()"
      >
        <div class="pointer-events-none absolute -left-24 -top-24 size-64 rounded-full bg-brand-600/30 blur-3xl" aria-hidden="true"></div>
        <div class="pointer-events-none absolute -bottom-24 -right-24 size-64 rounded-full bg-accent-500/15 blur-3xl" aria-hidden="true"></div>

        <div class="relative flex items-center justify-between px-5 pb-4 pt-6">
          <a routerLink="/hcm/employees" class="flex items-center gap-2.5" (click)="menu.set(false)">
            <img src="logo-dio.svg" alt="DIO" class="h-7 w-auto" />
          </a>
          <button type="button" class="grid size-9 place-items-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white lg:hidden" (click)="menu.set(false)" aria-label="Cerrar menú">
            <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        <div class="relative mx-4 mb-5 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
          <span class="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-accent-600 to-accent-400 shadow-lg shadow-accent-500/30">
            <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM21 19v-1a3.5 3.5 0 0 0-2.5-3.35M16.5 5.1a3 3 0 0 1 0 5.8" /></svg>
          </span>
          <span>
            <span class="block text-sm font-extrabold tracking-tight">HCM</span>
            <span class="block text-xs text-slate-400">Talento y nómina</span>
          </span>
        </div>

        <p class="relative px-6 pb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">Módulo</p>
        <nav class="relative grid content-start gap-1 overflow-y-auto px-3 lg:flex-1">
          @for (item of links(); track item.path) {
            <a [routerLink]="item.path" routerLinkActive="is-active" class="nav-link" (click)="menu.set(false)">
              <svg class="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <path [attr.d]="item.icon" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              {{ item.label }}
            </a>
          }
        </nav>

        <div class="relative mt-auto grid gap-2 border-t border-white/10 p-4">
          <div class="flex items-center gap-3 rounded-2xl bg-white/[0.04] p-3">
            <span class="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-accent-500 text-xs font-extrabold">{{ initials() }}</span>
            <span class="min-w-0">
              <span class="block truncate text-sm font-semibold">{{ session.userName() ?? 'Usuario' }}</span>
              <span class="block truncate text-xs text-slate-400">{{ roleLabel() }}</span>
            </span>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <a [href]="portalUrl" class="btn-ghost-dark">
              <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" /></svg>
              Portal
            </a>
            <button type="button" class="btn-ghost-dark" (click)="session.logout()">
              <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>
              Salir
            </button>
          </div>
        </div>
      </aside>

      <!-- Contenido -->
      <div class="min-w-0">
        <div class="sticky top-0 z-20 hidden h-16 items-center justify-between border-b border-slate-200/70 bg-[#f6f5fb]/80 px-8 backdrop-blur lg:flex">
          <nav class="flex items-center gap-2 text-sm" aria-label="Ruta">
            <a [href]="portalUrl" class="text-slate-400 transition hover:text-brand-700">DIO</a>
            <span class="text-slate-300">/</span>
            <a routerLink="/hcm/employees" class="text-slate-400 transition hover:text-brand-700">HCM</a>
            <span class="text-slate-300">/</span>
            <span class="font-semibold text-slate-900">{{ current() }}</span>
          </nav>
          <span class="rounded-full bg-accent-50 px-3 py-1 text-xs font-semibold text-accent-700 ring-1 ring-inset ring-accent-200/70">{{ roleLabel() }}</span>
        </div>
        <div class="px-4 py-6 sm:px-8 sm:py-8">
          <router-outlet />
        </div>
      </div>
    </div>
  `,
})
export class HcmLayoutComponent {
  readonly session = inject(SessionService);
  private readonly router = inject(Router);
  readonly portalUrl = `${LOGIN_URL}/dashboard`;
  readonly menu = signal(false);
  private readonly entries: NavLink[] = [
    { path: '/hcm/employees', label: 'Empleados', scope: null, icon: 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 19v-1a3.5 3.5 0 0 0-2.5-3.35M16.5 5.1a3 3 0 0 1 0 5.8' },
    { path: '/hcm/contracts', label: 'Contratos', scope: 'hcm.contract.read', icon: 'M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5M8 13h8M8 17h5' },
    { path: '/hcm/leave', label: 'Ausencias', scope: 'hcm.leave.read', icon: 'M8 3v3M16 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z' },
    { path: '/hcm/payroll', label: 'Nómina', scope: 'hcm.payroll.read', icon: 'M4 6h5v12H4zM10.5 10h4v8h-4zM16 4h4v14h-4z' },
    { path: '/hcm/catalog', label: 'Conceptos y cuentas', scope: 'hcm.payroll.config', icon: 'M6 6h15l-1.5 9h-12zM6 6 5 3H2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z' },
    { path: '/hcm/params', label: 'Parámetros', scope: 'hcm.payroll.config', icon: 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19.4 15a7.8 7.8 0 0 0 .1-2l2-1.2-2-3.4-2.3.6a8 8 0 0 0-1.7-1L15 5h-4l-.5 2.9a8 8 0 0 0-1.7 1L6.5 8.4l-2 3.4L6.5 13a7.8 7.8 0 0 0 .1 2l-2 1.2 2 3.4 2.3-.6a8 8 0 0 0 1.7 1L11 22h4l.5-2.9a8 8 0 0 0 1.7-1l2.3.6 2-3.4z' },
    { path: '/hcm/payslips', label: 'Desprendibles', scope: 'hcm.payslip.read', icon: 'M7 3h10a1 1 0 0 1 1 1v17l-2-1.2L14 21l-2-1.2L10 21l-2-1.2L6 21V4a1 1 0 0 1 1-1zM9 8h6M9 12h6' },
  ];

  private readonly url = toSignal(
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), map(() => this.router.url)),
    { initialValue: this.router.url },
  );

  /** Nombre de la pantalla actual para la ruta de navegación. */
  readonly current = computed(() => {
    const url = this.url();
    if (url.startsWith('/hcm/employees/')) return 'Ficha de empleado';
    if (url.startsWith('/hcm/payroll/runs/')) return 'Corrida de nómina';
    return this.entries.find((e) => url.startsWith(e.path))?.label ?? 'HCM';
  });

  readonly roleLabel = computed(() => ROLE_LABELS[this.session.role()]);

  readonly initials = computed(() =>
    (this.session.userName() ?? 'U').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join(''),
  );

  links(): NavLink[] {
    return this.entries.filter((item) => !item.scope || this.session.can(item.scope));
  }
}
