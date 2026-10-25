import { Injectable, signal } from '@angular/core';

export type Role = 'hr_manager' | 'payroll_analyst' | 'payroll_approver' | 'hcm_readonly';

const ROLE_SCOPES: Record<Role, string[]> = {
  hr_manager: [
    'hcm.employee.read', 'hcm.employee.write', 'hcm.employee.sensitive_read', 'hcm.employee.sensitive_write',
    'hcm.employee.terminate', 'hcm.contract.read', 'hcm.contract.write', 'hcm.leave.read', 'hcm.leave.write',
    'hcm.leave.approve', 'hcm.payroll.read', 'hcm.payroll.write', 'hcm.payroll.calculate', 'hcm.payroll.approve',
    'hcm.payroll.post', 'hcm.payroll.config', 'hcm.payroll.lines_read', 'hcm.payslip.read',
  ],
  payroll_analyst: [
    'hcm.employee.read', 'hcm.contract.read', 'hcm.payroll.read', 'hcm.payroll.write',
    'hcm.payroll.calculate', 'hcm.payroll.lines_read', 'hcm.payslip.read',
  ],
  payroll_approver: ['hcm.employee.read', 'hcm.payroll.read', 'hcm.payroll.approve', 'hcm.payroll.post'],
  hcm_readonly: ['hcm.employee.read', 'hcm.leave.read', 'hcm.payroll.read'],
};

const STORAGE = 'dio.hcm.session';

@Injectable({ providedIn: 'root' })
export class SessionService {
  readonly tenantId = signal('11111111-1111-4111-8111-111111111111');
  readonly actorId = signal('22222222-2222-4222-8222-222222222222');
  readonly role = signal<Role>('hr_manager');
  readonly licensed = signal(true);
  readonly version = signal(0);

  constructor() {
    const raw = localStorage.getItem(STORAGE);
    if (!raw) return;
    try {
      const saved = JSON.parse(raw) as { tenantId: string; actorId: string; role: Role; licensed: boolean };
      this.tenantId.set(saved.tenantId);
      this.actorId.set(saved.actorId);
      this.role.set(saved.role);
      this.licensed.set(saved.licensed);
    } catch {
      localStorage.removeItem(STORAGE);
    }
  }

  scopes(): string[] {
    return ROLE_SCOPES[this.role()];
  }

  can(scope: string): boolean {
    return this.scopes().includes(scope);
  }

  headers(): Record<string, string> {
    return {
      'X-Tenant-Id': this.tenantId(),
      'X-Actor-Id': this.actorId(),
      'X-Scopes': this.scopes().join(' '),
      'X-Licensed-Modules': this.licensed() ? 'hcm' : 'erp',
    };
  }

  setRole(role: Role): void {
    this.role.set(role);
    this.touch();
  }

  setLicensed(value: boolean): void {
    this.licensed.set(value);
    this.touch();
  }

  private touch(): void {
    localStorage.setItem(STORAGE, JSON.stringify({
      tenantId: this.tenantId(),
      actorId: this.actorId(),
      role: this.role(),
      licensed: this.licensed(),
    }));
    this.version.update((value) => value + 1);
  }
}
