import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiProblem, GlMap, HcmApi, PayElement } from '../hcm-api.service';
import { SessionService } from '../session.service';

@Component({
  selector: 'dio-catalog',
  imports: [FormsModule],
  template: `
    <main class="page">
      <header class="toolbar">
        <div>
          <h1 class="page-title">Conceptos y cuentas</h1>
          <p class="page-lead">
            El catálogo de Colombia se crea al entrar. El neto a pagar (NET_PAY) es la contrapartida del asiento:
            cada concepto con valor debe tener cuenta, y débitos y créditos tienen que cuadrar.
          </p>
        </div>
        <button class="btn" type="button" (click)="save()">Guardar mapa</button>
      </header>
      @if (message()) { <p [class]="ok() ? 'alert-ok' : 'alert'">{{ message() }}</p> }
      <div class="table-card">
        @if (elements().length) {
          <table class="data-table">
            <thead><tr><th>Código</th><th>Nombre</th><th>Clase</th><th>Débito</th><th>Crédito</th></tr></thead>
            <tbody>
              @for (item of elements(); track item.id) {
                <tr>
                  <td class="font-semibold text-slate-950">{{ item.code }}</td>
                  <td>{{ item.name }}</td>
                  <td><span class="badge">{{ item.element_class }}</span></td>
                  <td><input class="control" [name]="'d' + item.code" [(ngModel)]="debit[item.id]" /></td>
                  <td><input class="control" [name]="'c' + item.code" [(ngModel)]="credit[item.id]" /></td>
                </tr>
              }
            </tbody>
          </table>
        } @else {
          <div class="empty">
            <strong>Sin conceptos.</strong>
            <p>El catálogo aparece al cargar la nómina de Colombia.</p>
          </div>
        }
      </div>
    </main>
  `,
})
export class CatalogComponent {
  private readonly api = inject(HcmApi);
  private readonly session = inject(SessionService);
  readonly elements = signal<PayElement[]>([]);
  readonly message = signal('');
  readonly ok = signal(false);
  debit: Record<string, string> = {};
  credit: Record<string, string> = {};

  constructor() {
    effect(() => { this.session.version(); void this.reload(); });
  }

  async save(): Promise<void> {
    const items: GlMap['items'] = [];
    for (const element of this.elements()) {
      const debit = (this.debit[element.id] ?? '').trim();
      const credit = (this.credit[element.id] ?? '').trim();
      if (debit) items.push({ pay_element_id: element.id, account_code: debit, side: 'debit' });
      if (credit) items.push({ pay_element_id: element.id, account_code: credit, side: 'credit' });
    }
    try {
      await this.api.putGlMap({ items });
      this.ok.set(true);
      this.message.set('Mapa guardado.');
    } catch (error) {
      this.ok.set(false);
      this.message.set(error instanceof ApiProblem ? error.title : 'No se pudo guardar');
    }
  }

  private async reload(): Promise<void> {
    try {
      const [elements, map] = await Promise.all([this.api.listElements(), this.api.getGlMap()]);
      this.elements.set(elements.items);
      this.debit = {};
      this.credit = {};
      for (const item of map.items) {
        if (item.side === 'debit') this.debit[item.pay_element_id] = item.account_code;
        else this.credit[item.pay_element_id] = item.account_code;
      }
    } catch (error) {
      this.ok.set(false);
      this.message.set(error instanceof ApiProblem ? error.title : 'No se pudo cargar');
    }
  }
}
