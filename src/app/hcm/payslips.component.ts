import { Component, effect, inject, signal } from '@angular/core';
import { HcmApi, Payslip } from '../hcm-api.service';
import { ApiProblem } from '../hcm-api.service';
import { cop, lookupName, statusBadge } from '../format';
import { SessionService } from '../session.service';

@Component({
  selector: 'dio-payslips',
  template: `
    <main class="page">
      <header>
        <h1 class="page-title">Desprendibles</h1>
        <p class="page-lead">El neto es visible para quien tiene permiso de desprendible. El detalle de líneas pide otro permiso.</p>
      </header>
      @if (message()) { <p class="alert">{{ message() }}</p> }
      <div class="table-card">
        @if (items().length) {
          <table class="data-table">
            <thead><tr><th>Empleado</th><th>Neto</th><th>Estado</th></tr></thead>
            <tbody>
              @for (item of items(); track item.id) {
                <tr>
                  <td class="font-semibold text-slate-950">{{ name(item.employee_id) }}</td>
                  <td class="tabular-nums">{{ cop(item.net_pay) }}</td>
                  <td><span [class]="statusBadge(item.status)">{{ item.status }}</span></td>
                </tr>
              }
            </tbody>
          </table>
        } @else {
          <div class="empty">
            <strong>Sin desprendibles.</strong>
            <p>Aparecen cuando una corrida queda calculada.</p>
          </div>
        }
      </div>
    </main>
  `,
})
export class PayslipsComponent {
  private readonly api = inject(HcmApi);
  private readonly session = inject(SessionService);
  readonly items = signal<Payslip[]>([]);
  readonly message = signal('');
  readonly cop = cop;
  readonly statusBadge = statusBadge;

  constructor() {
    effect(() => { this.session.version(); void this.reload(); });
  }

  name(id: string): string { return lookupName(id) || id.slice(0, 8); }

  private async reload(): Promise<void> {
    try {
      this.items.set((await this.api.listPayslips()).items);
    } catch (error) {
      this.message.set(error instanceof ApiProblem ? error.title : 'No se pudo cargar');
    }
  }
}
