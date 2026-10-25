import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiProblem, HcmApi } from '../hcm-api.service';
import { SessionService } from '../session.service';

interface Bracket {
  from: string;
  to: string;
  rate: string;
  subtract: string;
}

interface Row {
  key: string;
  kind: 'text' | 'bool' | 'brackets';
  text: string;
  flag: boolean;
  brackets: Bracket[];
  effective_from: string;
  effective_to: string;
}

const LABELS: Record<string, string> = {
  smmlv: 'Salario mínimo',
  transport_allowance: 'Auxilio de transporte',
  transport_max_multiple: 'Múltiplo máximo del auxilio',
  health_ee_rate: 'Salud empleado',
  pension_ee_rate: 'Pensión empleado',
  health_er_rate: 'Salud empleador',
  pension_er_rate: 'Pensión empleador',
  sena_er_rate: 'SENA',
  icbf_er_rate: 'ICBF',
  caja_er_rate: 'Caja de compensación',
  parafiscal_exempt: 'Exoneración de parafiscales',
  ibc_ceiling_multiple: 'Tope del IBC en mínimos',
  vacation_days_year: 'Días de vacaciones al año',
  require_dual_approve: 'Exigir aprobador distinto',
  dian_ne_enabled: 'Marcar nómina electrónica pendiente',
  retefuente_rate: 'Tasa plana si no hay tabla',
  retefuente_brackets: 'Tabla de retención',
  ordinary_hours_month: 'Horas ordinarias del mes',
  overtime_day_rate: 'Recargo hora extra diurna',
  overtime_night_rate: 'Recargo hora extra nocturna',
  night_surcharge_rate: 'Recargo nocturno',
  sunday_surcharge_rate: 'Recargo dominical o festivo',
  cesantias_interest_rate: 'Interés de cesantías',
  benefit_divisor: 'Divisor de prima y cesantías',
  vacation_pay_divisor: 'Divisor de vacaciones',
};

@Component({
  selector: 'dio-params',
  imports: [FormsModule],
  template: `
    <main class="page">
      <header class="toolbar">
        <div>
          <h1 class="page-title">Parámetros de nómina</h1>
          <p class="page-lead">Cada fila vale desde su fecha. La tabla de retención va en pesos: impuesto = base × tasa − resta. Si la tabla está vacía, se usa la tasa plana.</p>
        </div>
        @if (session.can('hcm.payroll.config')) {
          <div class="flex flex-wrap gap-2">
            <button class="btn-soft" type="button" (click)="addVigencia()">Nueva vigencia del mínimo</button>
            <button class="btn" type="button" (click)="save()">Guardar parámetros</button>
          </div>
        }
      </header>
      @if (message()) { <p class="alert">{{ message() }}</p> }
      <div class="grid gap-3 lg:grid-cols-2">
      @for (row of rows(); track $index) {
        <section [class]="row.kind === 'brackets' ? 'panel lg:col-span-2' : 'panel'">
          <div class="mb-4 flex items-start justify-between gap-3">
            <div class="flex min-w-0 flex-wrap items-center gap-2">
              <strong class="text-sm font-semibold text-slate-950">{{ label(row.key) }}</strong>
              <span class="badge">{{ row.key }}</span>
            </div>
            @if (session.can('hcm.payroll.config')) {
              <button class="btn-soft" type="button" (click)="remove($index)">Quitar</button>
            }
          </div>
          <div class="form-grid">
            <label class="field">Desde <input class="control" type="date" [(ngModel)]="row.effective_from" [name]="'from' + $index" /></label>
            <label class="field">Hasta <input class="control" type="date" [(ngModel)]="row.effective_to" [name]="'to' + $index" /></label>
            @if (row.kind === 'bool') {
              <label class="field field-wide">Valor
                <select class="control" [(ngModel)]="row.flag" [name]="'flag' + $index">
                  <option [ngValue]="true">Sí</option>
                  <option [ngValue]="false">No</option>
                </select>
              </label>
            } @else if (row.kind !== 'brackets') {
              <label class="field field-wide">Valor <input class="control" [(ngModel)]="row.text" [name]="'text' + $index" /></label>
            }
          </div>
          @if (row.kind === 'brackets') {
            <div class="mt-4 overflow-hidden rounded-xl border border-slate-200">
              <table class="data-table">
                <thead><tr><th>Desde</th><th>Hasta</th><th>Tasa</th><th>Resta</th><th></th></tr></thead>
                <tbody>
                  @for (bracket of row.brackets; track $index) {
                    <tr>
                      <td><input class="control" [(ngModel)]="bracket.from" [name]="'bfrom' + $index" /></td>
                      <td><input class="control" [(ngModel)]="bracket.to" [name]="'bto' + $index" placeholder="abierto" /></td>
                      <td><input class="control" [(ngModel)]="bracket.rate" [name]="'brate' + $index" /></td>
                      <td><input class="control" [(ngModel)]="bracket.subtract" [name]="'bsub' + $index" /></td>
                      <td><button class="btn-soft" type="button" (click)="row.brackets.splice($index, 1)">Quitar</button></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <button class="btn-soft mt-3" type="button" (click)="row.brackets.push({ from: '0', to: '', rate: '0', subtract: '0' })">Añadir tramo</button>
          }
        </section>
      }
      </div>
    </main>
  `,
})
export class ParamsComponent {
  private readonly api = inject(HcmApi);
  readonly session = inject(SessionService);
  readonly rows = signal<Row[]>([]);
  readonly message = signal('');

  constructor() {
    effect(() => { this.session.version(); void this.reload(); });
  }

  label(key: string): string {
    return LABELS[key] ?? key;
  }

  remove(index: number): void {
    this.rows.update((items) => items.filter((_, position) => position !== index));
  }

  addVigencia(): void {
    this.rows.update((items) => [...items, {
      key: 'smmlv',
      kind: 'text',
      text: '',
      flag: false,
      brackets: [],
      effective_from: '2027-01-01',
      effective_to: '',
    }]);
  }

  async save(): Promise<void> {
    try {
      const saved = await this.api.putParams({
        items: this.rows().map((row) => {
          const item: { key: string; value: unknown; effective_from: string; effective_to?: string } = {
            key: row.key,
            value: this.valueOf(row),
            effective_from: row.effective_from,
          };
          if (row.effective_to) item.effective_to = row.effective_to;
          return item;
        }),
      });
      this.rows.set(saved.items.map((item) => this.toRow(item.key, item.value, item.effective_from, item.effective_to)));
      this.message.set('');
    } catch (error) {
      this.message.set(error instanceof ApiProblem ? error.title : 'No se pudieron guardar');
    }
  }

  private async reload(): Promise<void> {
    try {
      const page = await this.api.getParams();
      this.rows.set(page.items.map((item) => this.toRow(item.key, item.value, item.effective_from, item.effective_to)));
      this.message.set('');
    } catch (error) {
      this.message.set(error instanceof ApiProblem ? error.title : 'No se pudieron cargar');
    }
  }

  private toRow(key: string, value: unknown, effectiveFrom: string, effectiveTo?: string): Row {
    if (key === 'retefuente_brackets' && Array.isArray(value)) {
      return {
        key,
        kind: 'brackets',
        text: '',
        flag: false,
        brackets: value.map((item) => {
          const bracket = item as { from?: string; to?: string | null; rate?: string; subtract?: string };
          return {
            from: String(bracket.from ?? '0'),
            to: bracket.to == null ? '' : String(bracket.to),
            rate: String(bracket.rate ?? '0'),
            subtract: String(bracket.subtract ?? '0'),
          };
        }),
        effective_from: effectiveFrom,
        effective_to: effectiveTo ?? '',
      };
    }
    if (typeof value === 'boolean') {
      return { key, kind: 'bool', text: '', flag: value, brackets: [], effective_from: effectiveFrom, effective_to: effectiveTo ?? '' };
    }
    return { key, kind: 'text', text: String(value ?? ''), flag: false, brackets: [], effective_from: effectiveFrom, effective_to: effectiveTo ?? '' };
  }

  private valueOf(row: Row): unknown {
    if (row.kind === 'bool') return row.flag;
    if (row.kind === 'brackets') {
      return row.brackets.map((bracket) => ({
        from: bracket.from,
        to: bracket.to.trim() ? bracket.to.trim() : null,
        rate: bracket.rate,
        subtract: bracket.subtract || '0',
      }));
    }
    return row.text.trim();
  }
}
