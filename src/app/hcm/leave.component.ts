import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiProblem, Employee, HcmApi, LeaveBalance, LeaveRequest } from '../hcm-api.service';
import { lookupName, statusBadge } from '../format';
import { SessionService } from '../session.service';

@Component({
  selector: 'dio-leave',
  imports: [FormsModule],
  template: `
    <main class="page">
      <header>
        <h1 class="page-title">Ausencias</h1>
        <p class="page-lead">Al vincular, el saldo de vacaciones abre con los días de la vigencia.</p>
      </header>
      @if (session.can('hcm.leave.write')) {
        <form class="panel form-grid" (ngSubmit)="create()">
          <label class="field">Empleado
            <select class="control" name="employee" [(ngModel)]="employeeId" required>
              <option value="">Seleccione</option>
              @for (item of employees(); track item.id) {
                <option [value]="item.id">{{ label(item) }}</option>
              }
            </select>
          </label>
          <label class="field">Tipo
            <select class="control" name="type" [(ngModel)]="leaveType">
              <option value="vacation">Vacaciones</option>
              <option value="sick">Incapacidad</option>
              <option value="unpaid">No remunerada</option>
              <option value="other">Otra</option>
            </select>
          </label>
          <label class="field">Desde <input class="control" name="start" type="date" [(ngModel)]="start" required /></label>
          <label class="field">Hasta <input class="control" name="end" type="date" [(ngModel)]="end" required /></label>
          <div class="field-wide"><button class="btn" type="submit">Solicitar</button></div>
        </form>
      }
      @if (message()) { <p class="alert">{{ message() }}</p> }
      <section class="grid gap-3">
        <h2 class="section-title">Saldos</h2>
        <div class="table-card">
          @if (balances().length) {
            <table class="data-table">
              <thead><tr><th>Empleado</th><th>Tipo</th><th>Días</th></tr></thead>
              <tbody>
                @for (item of balances(); track item.employee_id + item.leave_type) {
                  <tr>
                    <td class="font-semibold text-slate-950">{{ name(item.employee_id) }}</td>
                    <td>{{ item.leave_type }}</td>
                    <td class="tabular-nums">{{ item.balance_days }}</td>
                  </tr>
                }
              </tbody>
            </table>
          } @else {
            <div class="empty">
              <strong>Sin saldos.</strong>
              <p>Los días aparecen al vincular a la persona.</p>
            </div>
          }
        </div>
      </section>
      <section class="grid gap-3">
        <h2 class="section-title">Solicitudes</h2>
        <div class="table-card">
          @if (requests().length) {
            <table class="data-table">
              <thead><tr><th>Empleado</th><th>Tipo</th><th>Rango</th><th>Días</th><th>Estado</th><th></th></tr></thead>
              <tbody>
                @for (item of requests(); track item.id) {
                  <tr>
                    <td class="font-semibold text-slate-950">{{ name(item.employee_id) }}</td>
                    <td>{{ item.leave_type }}</td>
                    <td>{{ item.start_date }} – {{ item.end_date }}</td>
                    <td class="tabular-nums">{{ item.days }}</td>
                    <td><span [class]="statusBadge(item.status)">{{ item.status }}</span></td>
                    <td>
                      @if (item.status === 'pending' && session.can('hcm.leave.approve')) {
                        <button class="btn-soft" type="button" (click)="approve(item.id)">Aprobar</button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          } @else {
            <div class="empty">
              <strong>Sin solicitudes.</strong>
              <p>Las ausencias del periodo quedan en esta lista.</p>
            </div>
          }
        </div>
      </section>
    </main>
  `,
})
export class LeaveComponent {
  private readonly api = inject(HcmApi);
  readonly session = inject(SessionService);
  readonly employees = signal<Employee[]>([]);
  readonly requests = signal<LeaveRequest[]>([]);
  readonly balances = signal<LeaveBalance[]>([]);
  readonly message = signal('');
  readonly statusBadge = statusBadge;
  employeeId = '';
  leaveType = 'vacation';
  start = '2026-02-02';
  end = '2026-02-02';

  constructor() {
    effect(() => { this.session.version(); void this.reload(); });
  }

  label(item: Employee): string { return lookupName(item.id) || item.work_email || item.id.slice(0, 8); }
  name(id: string): string { return lookupName(id) || id.slice(0, 8); }

  async create(): Promise<void> {
    try {
      await this.api.createLeave({
        employee_id: this.employeeId,
        leave_type: this.leaveType,
        start_date: this.start,
        end_date: this.end,
      });
      this.message.set('');
      await this.reload();
    } catch (error) {
      this.message.set(error instanceof ApiProblem ? error.title : 'No se pudo solicitar');
    }
  }

  async approve(id: string): Promise<void> {
    try {
      await this.api.approveLeave(id);
      await this.reload();
    } catch (error) {
      this.message.set(error instanceof ApiProblem ? error.title : 'No se pudo aprobar');
    }
  }

  private async reload(): Promise<void> {
    try {
      // En paralelo: cada consulta va a la base remota.
      const [employees, requests, balances] = await Promise.all([
        this.session.can('hcm.employee.read') ? this.api.listEmployees() : null,
        this.api.listLeave(),
        this.api.listBalances(),
      ]);
      if (employees) this.employees.set(employees.items);
      this.requests.set(requests.items);
      this.balances.set(balances.items);
    } catch (error) {
      this.message.set(error instanceof ApiProblem ? error.title : 'No se pudo cargar');
    }
  }
}
