import { Component, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiProblem, Employee, HcmApi } from '../hcm-api.service';
import { initials, lookupName, rememberName, statusBadge } from '../format';
import { SessionService } from '../session.service';

@Component({
  selector: 'dio-employees',
  imports: [FormsModule, RouterLink],
  template: `
    <main class="page">
      <header>
        <h1 class="page-title">Empleados</h1>
        <p class="page-lead">El alta propone la identidad a MDM. El salario no vive en esta ficha.</p>
      </header>
      @if (session.can('hcm.employee.write')) {
        <form class="panel form-grid" (ngSubmit)="create()">
          <label class="field">Documento
            <select class="control" name="doc" [(ngModel)]="docType">
              <option>CC</option><option>CE</option><option>PA</option><option>NIT</option><option>OTHER</option>
            </select>
          </label>
          <label class="field">Número <input class="control" name="num" [(ngModel)]="docNumber" required /></label>
          <label class="field">Nombres <input class="control" name="first" [(ngModel)]="firstName" required /></label>
          <label class="field">Apellidos <input class="control" name="last" [(ngModel)]="lastName" required /></label>
          <label class="field">Correo <input class="control" name="email" type="email" [(ngModel)]="email" /></label>
          <label class="field">Cargo <input class="control" name="title" [(ngModel)]="title" /></label>
          <label class="field">Ingreso <input class="control" name="hire" type="date" [(ngModel)]="hireDate" required /></label>
          <label class="field">Entidad legal <input class="control" name="legal" [(ngModel)]="legalEntity" required /></label>
          <div class="field-wide"><button class="btn" type="submit" [disabled]="saving()">Vincular</button></div>
          @if (message()) { <p class="field-wide" [class]="ok() ? 'alert-ok' : 'alert'">{{ message() }}</p> }
        </form>
      }
      <div class="table-card">
        @if (items().length) {
          <table class="data-table">
            <thead><tr><th>Persona</th><th>Cargo</th><th>Ingreso</th><th>Estado</th></tr></thead>
            <tbody>
              @for (item of items(); track item.id) {
                <tr>
                  <td>
                    <a class="inline-flex items-center font-semibold text-slate-950" [routerLink]="['/hcm/employees', item.id]">
                      <span class="mr-3 inline-grid size-8 place-items-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-700">{{ initials(nameOf(item)) }}</span>
                      {{ nameOf(item) }}
                    </a>
                  </td>
                  <td>{{ item.position_title || '—' }}</td>
                  <td>{{ item.hire_date }}</td>
                  <td><span [class]="statusBadge(item.employment_status)">{{ item.employment_status }}</span></td>
                </tr>
              }
            </tbody>
          </table>
        } @else {
          <div class="empty">
            <strong>Todavía no hay empleados.</strong>
            <p>Vincula a la primera persona de este tenant.</p>
          </div>
        }
      </div>
    </main>
  `,
})
export class EmployeesComponent {
  private readonly api = inject(HcmApi);
  readonly session = inject(SessionService);
  readonly items = signal<Employee[]>([]);
  readonly message = signal('');
  readonly ok = signal(false);
  readonly saving = signal(false);
  readonly initials = initials;
  readonly statusBadge = statusBadge;
  docType = 'CC';
  docNumber = '';
  firstName = '';
  lastName = '';
  email = '';
  title = '';
  hireDate = '2026-01-01';
  legalEntity = '33333333-3333-4333-8333-333333333333';

  constructor() {
    effect(() => {
      this.session.version();
      void this.reload();
    });
  }

  nameOf(item: Employee): string {
    return lookupName(item.id) || item.work_email || item.position_title || item.id.slice(0, 8);
  }

  async create(): Promise<void> {
    this.saving.set(true);
    this.message.set('');
    try {
      const created = await this.api.createEmployee({
        legal_entity_master_id: this.legalEntity,
        hire_date: this.hireDate,
        person_doc_type: this.docType,
        person_doc_number: this.docNumber,
        first_name: this.firstName,
        last_name: this.lastName,
        work_email: this.email || undefined,
        position_title: this.title || undefined,
      });
      rememberName(created.id, `${this.firstName} ${this.lastName}`.trim());
      this.ok.set(true);
      this.message.set('Empleado vinculado.');
      this.docNumber = '';
      await this.reload();
    } catch (error) {
      this.ok.set(false);
      this.message.set(error instanceof ApiProblem ? error.title : 'No se pudo vincular');
    } finally {
      this.saving.set(false);
    }
  }

  private async reload(): Promise<void> {
    try {
      this.items.set((await this.api.listEmployees()).items);
    } catch (error) {
      this.ok.set(false);
      this.message.set(error instanceof ApiProblem ? error.title : 'No se pudo cargar');
    }
  }
}
