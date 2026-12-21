import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiProblem, Employee, HcmApi, PayElement, PayrollInput, PayrollLine, PayrollRun } from '../hcm-api.service';
import { cop, statusBadge } from '../format';
import { SessionService } from '../session.service';

@Component({
  selector: 'dio-run',
  imports: [RouterLink, FormsModule],
  template: `
    <main class="page">
      <a class="text-sm font-semibold text-indigo-700" routerLink="/hcm/payroll">Nómina</a>
      @if (run(); as item) {
        <header class="toolbar">
          <div>
            <h1 class="page-title">{{ kindLabel(item.run_kind) }}</h1>
            <p class="page-lead">Del borrador al asiento agregado que recibe el ERP.</p>
          </div>
          <span [class]="statusBadge(item.status)">{{ item.status }}</span>
        </header>
        <div class="overflow-hidden rounded-3xl bg-slate-950 p-6 text-white shadow-sm sm:p-8">
          <p class="text-sm text-slate-300">Neto empleados</p>
          <p class="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">{{ cop(item.aggregate_totals.employee_net) }}</p>
          @if (item.erp_journal_id) {
            <p class="mt-3 text-sm text-slate-400">Asiento ERP {{ item.erp_journal_id }}</p>
          }
        </div>
        <div class="grid gap-3 sm:grid-cols-3">
          <div class="panel">
            <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">Costo empleador</p>
            <p class="mt-2 text-2xl font-semibold tracking-tight text-slate-950 tabular-nums">{{ cop(item.aggregate_totals.employer_cost) }}</p>
          </div>
          <div class="panel">
            <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">Devengado</p>
            <p class="mt-2 text-2xl font-semibold tracking-tight text-slate-950 tabular-nums">{{ cop(item.aggregate_totals.total_earnings) }}</p>
          </div>
          <div class="panel">
            <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">Deducciones</p>
            <p class="mt-2 text-2xl font-semibold tracking-tight text-slate-950 tabular-nums">{{ cop(item.aggregate_totals.total_deductions) }}</p>
          </div>
        </div>
        <div class="flex flex-wrap gap-2">
          @if (session.can('hcm.payroll.calculate') && (item.status === 'draft' || item.status === 'calculated')) {
            <button class="btn" type="button" (click)="act('calculate')">Calcular</button>
          }
          @if (session.can('hcm.payroll.approve') && item.status === 'calculated') {
            <button class="btn" type="button" (click)="act('approve')">Aprobar</button>
          }
          @if (session.can('hcm.payroll.post') && item.status === 'approved') {
            <button class="btn" type="button" (click)="act('post')">Postear al ERP</button>
          }
        </div>
        @if (item.run_kind === 'regular' && session.can('hcm.payroll.write') && (item.status === 'draft' || item.status === 'calculated')) {
          <section class="grid gap-3">
            <div>
              <h2 class="section-title">Horas del periodo</h2>
              <p class="page-lead">La extra diurna y la nocturna se pagan completas. El recargo nocturno y el dominical se suman a la hora que ya está en el salario.</p>
            </div>
            <form class="panel form-grid" (ngSubmit)="saveHours()">
              <label class="field">Empleado
                <select class="control" name="employee" [(ngModel)]="employeeId" required>
                  <option value="">Elegir</option>
                  @for (person of employees(); track person.id) {
                    <option [value]="person.id">{{ person.position_title || 'Empleado' }} · {{ person.id.slice(0, 8) }}</option>
                  }
                </select>
              </label>
              <label class="field">Extra diurna <input class="control" name="ot" [(ngModel)]="overtime" /></label>
              <label class="field">Extra nocturna <input class="control" name="night" [(ngModel)]="night" /></label>
              <label class="field">Recargo nocturno <input class="control" name="nightRecargo" [(ngModel)]="nightRecargo" /></label>
              <label class="field">Recargo dominical <input class="control" name="sunday" [(ngModel)]="sunday" /></label>
              <div class="flex items-end"><button class="btn" type="submit">Guardar horas</button></div>
            </form>
          </section>
        }
        @if (message()) { <p class="alert">{{ message() }}</p> }
        @if (session.can('hcm.payroll.lines_read')) {
          <section class="grid gap-3">
            <h2 class="section-title">Líneas</h2>
            <div class="table-card">
              @if (lines().length) {
                <table class="data-table">
                  <thead><tr><th>Concepto</th><th>Empleado</th><th>Valor</th></tr></thead>
                  <tbody>
                    @for (line of lines(); track line.id) {
                      <tr>
                        <td class="font-semibold text-slate-950">{{ concept(line.pay_element_id) }}</td>
                        <td>{{ line.employee_id.slice(0, 8) }}</td>
                        <td class="tabular-nums">{{ cop(line.amount) }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              } @else {
                <div class="empty">
                  <strong>Sin líneas.</strong>
                  <p>Calcula la corrida para ver el detalle.</p>
                </div>
              }
            </div>
          </section>
        }
      }
    </main>
  `,
})
export class RunComponent {
  private readonly api = inject(HcmApi);
  private readonly route = inject(ActivatedRoute);
  readonly session = inject(SessionService);
  readonly run = signal<PayrollRun | null>(null);
  readonly lines = signal<PayrollLine[]>([]);
  readonly elements = signal<PayElement[]>([]);
  readonly employees = signal<Employee[]>([]);
  readonly inputs = signal<PayrollInput[]>([]);
  readonly message = signal('');
  readonly cop = cop;
  readonly statusBadge = statusBadge;
  employeeId = '';
  overtime = '';
  night = '';
  nightRecargo = '';
  sunday = '';
  private runId = '';

  constructor() {
    effect(() => {
      this.session.version();
      this.runId = this.route.snapshot.paramMap.get('id') ?? '';
      void this.reload();
    });
  }

  kindLabel(kind: string): string {
    if (kind === 'prima') return 'Prima';
    if (kind === 'cesantias') return 'Cesantías';
    if (kind === 'final') return 'Liquidación';
    return 'Nómina';
  }

  async saveHours(): Promise<void> {
    const mine = [
      ['OVERTIME', this.overtime],
      ['OT_NIGHT', this.night],
      ['RECARGO_NOCTURNO', this.nightRecargo],
      ['RECARGO_DOMINICAL', this.sunday],
    ].filter(([, quantity]) => quantity.trim() !== '' && quantity.trim() !== '0')
      .map(([code, quantity]) => ({ employee_id: this.employeeId, code, quantity: quantity.trim() }));
    const others = this.inputs().filter((item) => item.employee_id !== this.employeeId);
    try {
      const saved = await this.api.putInputs(this.runId, { items: [...others, ...mine] });
      this.inputs.set(saved.items);
      this.message.set('');
      await this.reload();
    } catch (error) {
      this.message.set(error instanceof ApiProblem ? error.title : 'No se pudieron guardar las horas');
    }
  }

  concept(id: string): string {
    return this.elements().find((item) => item.id === id)?.code ?? id.slice(0, 8);
  }

  async act(kind: 'calculate' | 'approve' | 'post'): Promise<void> {
    try {
      const next = kind === 'calculate'
        ? await this.api.calculate(this.runId)
        : kind === 'approve'
          ? await this.api.approveRun(this.runId)
          : await this.api.postRun(this.runId);
      this.run.set(next);
      this.message.set('');
      await this.reload();
    } catch (error) {
      this.message.set(error instanceof ApiProblem ? error.title : 'No se pudo completar');
    }
  }

  private async reload(): Promise<void> {
    if (!this.runId) return;
    try {
      // En paralelo: cada consulta va a la base remota.
      const can = (scope: string) => this.session.can(scope);
      const [runs, elements, lines, employees, inputs] = await Promise.all([
        this.api.listRuns(),
        can('hcm.payroll.config') ? this.api.listElements() : null,
        can('hcm.payroll.lines_read') ? this.api.getLines(this.runId) : null,
        can('hcm.employee.read') ? this.api.listEmployees() : null,
        can('hcm.payroll.read') ? this.api.getInputs(this.runId) : null,
      ]);
      this.run.set(runs.items.find((item) => item.id === this.runId) ?? null);
      if (elements) this.elements.set(elements.items);
      if (lines) this.lines.set(lines.items);
      if (employees) this.employees.set(employees.items);
      if (inputs) this.inputs.set(inputs.items);
    } catch (error) {
      this.message.set(error instanceof ApiProblem ? error.title : 'No se pudo cargar');
    }
  }
}
