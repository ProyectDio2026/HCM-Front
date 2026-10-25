import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Role, SessionService } from './session.service';

@Component({
  selector: 'dio-session-controls',
  imports: [FormsModule],
  template: `
    <div class="grid gap-3">
      <label class="field">Rol
        <select class="control" [ngModel]="session.role()" (ngModelChange)="onRole($event)">
          <option value="hr_manager">HR manager</option>
          <option value="payroll_analyst">Analista de nómina</option>
          <option value="payroll_approver">Aprobador de nómina</option>
          <option value="hcm_readonly">Solo lectura</option>
        </select>
      </label>
      <label class="check">
        <input type="checkbox" [ngModel]="session.licensed()" (ngModelChange)="onLicensed($event)" />
        HCM licenciado
      </label>
    </div>
  `,
})
export class SessionControlsComponent {
  readonly session = inject(SessionService);
  private readonly router = inject(Router);

  onRole(role: Role): void {
    this.session.setRole(role);
  }

  onLicensed(value: boolean): void {
    this.session.setLicensed(value);
    if (!value && this.router.url.startsWith('/hcm') && !this.router.url.includes('no-licenciado')) {
      void this.router.navigateByUrl('/hcm/no-licenciado');
    }
    if (value && this.router.url.includes('no-licenciado')) {
      void this.router.navigateByUrl('/hcm/employees');
    }
  }
}
