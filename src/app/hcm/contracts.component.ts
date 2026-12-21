import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiProblem, Contract, Employee, HcmApi } from '../hcm-api.service';
import { cop, lookupName, statusBadge } from '../format';
import { SessionService } from '../session.service';

@Component({
  selector: 'dio-contracts',
  imports: [FormsModule],
  template: `
    <main class="page">
      <header>
        <h1 class="page-title">Contratos</h1>
        <p class="page-lead">El salario base queda en HCM. No se publica en MDM ni en los eventos de nómina.</p>
      </header>
      @if (session.can('hcm.contract.write')) {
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
            <select class="control" name="type" [(ngModel)]="contractType">
              <option value="indefinite">Indefinido</option>
              <option value="fixed_term">Término fijo</option>
              <option value="apprentice">Aprendiz</option>
              <option value="services_other">Otro</option>
            </select>
          </label>
          <label class="field">Inicio <input class="control" name="start" type="date" [(ngModel)]="start" required /></label>
          <label class="field">Salario base COP <input class="control" name="salary" [(ngModel)]="salary" required /></label>
          <label class="field">Frecuencia
            <select class="control" name="freq" [(ngModel)]="frequency">
              <option value="monthly">Mensual</option>
              <option value="biweekly">Quincenal</option>
              <option value="weekly">Semanal</option>
            </select>
          </label>
          <div class="field-wide"><button class="btn" type="submit">Crear contrato</button></div>
        </form>
      }
      @if (message()) { <p class="alert">{{ message() }}</p> }
      <div class="table-card">
        @if (contracts().length) {
          <table class="data-table">
            <thead><tr><th>Empleado</th><th>Tipo</th><th>Inicio</th><th>Salario</th><th>Estado</th></tr></thead>
            <tbody>
              @for (item of contracts(); track item.id) {
                <tr>
                  <td class="font-semibold text-slate-950">{{ name(item.employee_id) }}</td>
                  <td>{{ item.contract_type }}</td>
                  <td>{{ item.start_date }}</td>
                  <td class="tabular-nums">{{ cop(item.salary_base) }}</td>
                  <td><span [class]="statusBadge(item.status)">{{ item.status }}</span></td>
                </tr>
              }
            </tbody>
          </table>
        } @else {
          <div class="empty">
            <strong>Sin contratos.</strong>
            <p>El salario base aparece aquí cuando exista un contrato.</p>
          </div>
        }
      </div>
    </main>
  `,
})
export class ContractsComponent {
  private readonly api = inject(HcmApi);
  readonly session = inject(SessionService);
  readonly employees = signal<Employee[]>([]);
  readonly contracts = signal<Contract[]>([]);
  readonly message = signal('');
  readonly cop = cop;
  readonly statusBadge = statusBadge;
  employeeId = '';
  contractType = 'indefinite';
  start = '2026-01-01';
  salary = '5000000';
  frequency = 'monthly';

  constructor() {
    effect(() => {
      this.session.version();
      void this.reload();
    });
  }

  label(item: Employee): string {
    return lookupName(item.id) || item.work_email || item.id.slice(0, 8);
  }

  name(id: string): string {
    return lookupName(id) || id.slice(0, 8);
  }

  async create(): Promise<void> {
    try {
      await this.api.createContract({
        employee_id: this.employeeId,
        contract_type: this.contractType,
        start_date: this.start,
        salary_base: this.salary,
        salary_currency: 'COP',
        pay_frequency: this.frequency,
      });
      this.message.set('');
      await this.reload();
    } catch (error) {
      this.message.set(error instanceof ApiProblem ? error.title : 'No se pudo crear el contrato');
    }
  }

  private async reload(): Promise<void> {
    try {
      // En paralelo: cada consulta va a la base remota.
      const [employees, contracts] = await Promise.all([
        this.api.listEmployees(),
        this.session.can('hcm.contract.read') ? this.api.listContracts() : null,
      ]);
      this.employees.set(employees.items);
      if (contracts) this.contracts.set(contracts.items);
    } catch (error) {
      this.message.set(error instanceof ApiProblem ? error.title : 'No se pudo cargar');
    }
  }
}
