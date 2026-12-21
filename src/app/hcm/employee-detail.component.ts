import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiProblem, Employee, HcmApi, Sensitive } from '../hcm-api.service';
import { lookupName, statusBadge } from '../format';
import { SessionService } from '../session.service';

@Component({
  selector: 'dio-employee',
  imports: [FormsModule, RouterLink],
  template: `
    <main class="page">
      <a class="text-sm font-semibold text-indigo-700" routerLink="/hcm/employees">Empleados</a>
      @if (employee(); as item) {
        <header class="toolbar">
          <div>
            <h1 class="page-title">{{ lookupName(item.id) || item.work_email || item.position_title || 'Empleado' }}</h1>
            <p class="page-lead">{{ item.position_title || 'Sin cargo' }} · Ingreso {{ item.hire_date }}</p>
          </div>
          <span [class]="statusBadge(item.employment_status)">{{ item.employment_status }}</span>
        </header>
        <div class="panel">
          <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">Identidad MDM</p>
          <p class="mt-2 break-all text-sm font-medium text-slate-900">{{ item.employee_master_id }}</p>
        </div>
        @if (session.can('hcm.employee.terminate') && item.employment_status !== 'terminated') {
          <section class="panel">
            <h2 class="section-title">Terminación</h2>
            <form class="mt-4 flex flex-wrap items-end gap-3" (ngSubmit)="terminate(item.id)">
              <label class="field min-w-48 flex-1">Fecha
                <input class="control" type="date" name="end" [(ngModel)]="terminationDate" required />
              </label>
              <button class="btn" type="submit">Terminar</button>
            </form>
          </section>
        }
        @if (session.can('hcm.employee.sensitive_read')) {
          <section class="panel">
            <h2 class="section-title">Datos sensibles</h2>
            <p class="page-lead">La cuenta se guarda cifrada y la ficha muestra solo la máscara.</p>
            @if (sensitive()) {
              <p class="mt-4 text-sm text-slate-700">Cuenta {{ sensitive()?.bank_account_masked || '—' }} · Banco {{ sensitive()?.bank_code || '—' }}</p>
            }
            @if (session.can('hcm.employee.sensitive_write')) {
              <form class="form-grid mt-4" (ngSubmit)="saveSensitive(item.id)">
                <label class="field">Cuenta <input class="control" name="account" [(ngModel)]="account" /></label>
                <label class="field">Banco <input class="control" name="bank" [(ngModel)]="bank" /></label>
                <label class="field">Tipo <input class="control" name="type" [(ngModel)]="accountType" /></label>
                <div class="field-wide"><button class="btn" type="submit">Guardar</button></div>
              </form>
            }
          </section>
        }
        @if (message()) { <p [class]="ok() ? 'alert-ok' : 'alert'">{{ message() }}</p> }
      }
    </main>
  `,
})
export class EmployeeDetailComponent {
  private readonly api = inject(HcmApi);
  private readonly route = inject(ActivatedRoute);
  readonly session = inject(SessionService);
  readonly employee = signal<Employee | null>(null);
  readonly sensitive = signal<Sensitive | null>(null);
  readonly message = signal('');
  readonly ok = signal(false);
  readonly lookupName = lookupName;
  readonly statusBadge = statusBadge;
  terminationDate = '2026-03-31';
  account = '';
  bank = '';
  accountType = 'savings';

  constructor() {
    effect(() => {
      this.session.version();
      const id = this.route.snapshot.paramMap.get('id');
      if (id) void this.load(id);
    });
  }

  async terminate(id: string): Promise<void> {
    try {
      this.employee.set(await this.api.terminate(id, this.terminationDate));
      this.ok.set(true);
      this.message.set('Empleado terminado.');
    } catch (error) {
      this.fail(error);
    }
  }

  async saveSensitive(id: string): Promise<void> {
    try {
      this.sensitive.set(await this.api.putSensitive(id, {
        bank_account_masked: this.account,
        bank_code: this.bank,
        account_type: this.accountType,
      }));
      this.account = '';
      this.ok.set(true);
      this.message.set('Datos sensibles actualizados.');
    } catch (error) {
      this.fail(error);
    }
  }

  private async load(id: string): Promise<void> {
    try {
      // En paralelo: la ficha y los datos sensibles (si falla este, queda en null).
      const [employee, sensitive] = await Promise.all([
        this.api.getEmployee(id),
        this.session.can('hcm.employee.sensitive_read') ? this.api.getSensitive(id).catch(() => null) : undefined,
      ]);
      this.employee.set(employee);
      if (sensitive !== undefined) this.sensitive.set(sensitive);
    } catch (error) {
      this.fail(error);
    }
  }

  private fail(error: unknown): void {
    this.ok.set(false);
    this.message.set(error instanceof ApiProblem ? error.title : 'No se pudo completar');
  }
}
