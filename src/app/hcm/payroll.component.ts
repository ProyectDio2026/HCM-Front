import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiProblem, HcmApi, PayrollPeriod, PayrollRun } from '../hcm-api.service';
import { cop, statusBadge } from '../format';
import { SessionService } from '../session.service';

@Component({
  selector: 'dio-payroll',
  imports: [FormsModule, RouterLink],
  template: `
    <main class="page">
      <header>
        <h1 class="page-title">Nómina</h1>
        <p class="page-lead">Una corrida pasa de borrador a calculada, aprobada y posteada. El ERP recibe solo el asiento agregado.</p>
      </header>
      @if (session.can('hcm.payroll.write')) {
        <form class="panel form-grid" (ngSubmit)="createPeriod()">
          <label class="field">Código <input class="control" name="code" [(ngModel)]="code" required /></label>
          <label class="field">Entidad legal <input class="control" name="legal" [(ngModel)]="legalEntity" required /></label>
          <label class="field">Inicio <input class="control" name="start" type="date" [(ngModel)]="start" required /></label>
          <label class="field">Fin <input class="control" name="end" type="date" [(ngModel)]="end" required /></label>
          <label class="field">Pago <input class="control" name="pay" type="date" [(ngModel)]="payDate" required /></label>
          <div class="flex items-end"><button class="btn" type="submit">Abrir periodo</button></div>
        </form>
      }
      @if (message()) { <p class="alert">{{ message() }}</p> }
      <section class="grid gap-3">
        <div class="toolbar">
          <h2 class="section-title">Periodos</h2>
          @if (session.can('hcm.payroll.write')) {
            <label class="field min-w-52">Tipo de corrida
              <select class="control" name="kind" [(ngModel)]="kind">
                <option value="regular">Nómina del periodo</option>
                <option value="prima">Prima de servicios</option>
                <option value="cesantias">Cesantías</option>
                <option value="final">Liquidación final</option>
              </select>
            </label>
          }
        </div>
        <div class="table-card">
          @if (periods().length) {
            <table class="data-table">
              <thead><tr><th>Código</th><th>Rango</th><th>Estado</th><th></th></tr></thead>
              <tbody>
                @for (item of periods(); track item.id) {
                  <tr>
                    <td class="font-semibold text-slate-950">{{ item.code }}</td>
                    <td>{{ item.start_date }} – {{ item.end_date }}</td>
                    <td><span [class]="statusBadge(item.status)">{{ item.status }}</span></td>
                    <td>
                      @if (session.can('hcm.payroll.write')) {
                        <button class="btn-soft" type="button" (click)="openRun(item)">Abrir {{ kindLabel(kind) }}</button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          } @else {
            <div class="empty">
              <strong>Sin periodos.</strong>
              <p>Abre el primer periodo para calcular la nómina.</p>
            </div>
          }
        </div>
      </section>
      <section class="grid gap-3">
        <h2 class="section-title">Corridas</h2>
        <div class="table-card">
          @if (runs().length) {
            <table class="data-table">
              <thead><tr><th>Tipo</th><th>Estado</th><th>Neto</th><th>Costo empleador</th><th></th></tr></thead>
              <tbody>
                @for (item of runs(); track item.id) {
                  <tr>
                    <td class="font-semibold text-slate-950">{{ kindLabel(item.run_kind) }}</td>
                    <td><span [class]="statusBadge(item.status)">{{ item.status }}</span></td>
                    <td class="tabular-nums">{{ cop(item.aggregate_totals.employee_net) }}</td>
                    <td class="tabular-nums">{{ cop(item.aggregate_totals.employer_cost) }}</td>
                    <td><a class="font-semibold text-indigo-700" [routerLink]="['/hcm/payroll/runs', item.id]">Abrir</a></td>
                  </tr>
                }
              </tbody>
            </table>
          } @else {
            <div class="empty">
              <strong>Sin corridas.</strong>
              <p>Cada periodo puede abrir nómina, prima, cesantías o liquidación.</p>
            </div>
          }
        </div>
      </section>
    </main>
  `,
})
export class PayrollComponent {
  private readonly api = inject(HcmApi);
  readonly session = inject(SessionService);
  readonly periods = signal<PayrollPeriod[]>([]);
  readonly runs = signal<PayrollRun[]>([]);
  readonly message = signal('');
  readonly cop = cop;
  readonly statusBadge = statusBadge;
  code = '2026-01';
  legalEntity = '33333333-3333-4333-8333-333333333333';
  start = '2026-01-01';
  end = '2026-01-31';
  payDate = '2026-02-05';
  kind: 'regular' | 'prima' | 'cesantias' | 'final' = 'regular';

  constructor() {
    effect(() => { this.session.version(); void this.reload(); });
  }

  async createPeriod(): Promise<void> {
    try {
      await this.api.createPeriod({
        legal_entity_master_id: this.legalEntity,
        code: this.code,
        start_date: this.start,
        end_date: this.end,
        pay_date: this.payDate,
      });
      this.message.set('');
      await this.reload();
    } catch (error) {
      this.message.set(error instanceof ApiProblem ? error.title : 'No se pudo abrir el periodo');
    }
  }

  async openRun(item: PayrollPeriod): Promise<void> {
    try {
      await this.api.createRun({
        period_id: item.id,
        legal_entity_master_id: item.legal_entity_master_id,
        run_kind: this.kind,
      });
      this.message.set('');
      await this.reload();
    } catch (error) {
      this.message.set(error instanceof ApiProblem ? error.title : 'No se pudo abrir la corrida');
    }
  }

  kindLabel(kind: string): string {
    if (kind === 'prima') return 'prima';
    if (kind === 'cesantias') return 'cesantías';
    if (kind === 'final') return 'liquidación';
    return 'nómina';
  }

  private async reload(): Promise<void> {
    try {
      // En paralelo: cada consulta va a la base remota.
      const [periods, runs] = await Promise.all([this.api.listPeriods(), this.api.listRuns()]);
      this.periods.set(periods.items);
      this.runs.set(runs.items);
    } catch (error) {
      this.message.set(error instanceof ApiProblem ? error.title : 'No se pudo cargar');
    }
  }
}
