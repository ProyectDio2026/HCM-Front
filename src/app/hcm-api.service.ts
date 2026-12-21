import { Injectable, inject } from '@angular/core';
import { SessionService } from './session.service';

export class ApiProblem extends Error {
  constructor(readonly status: number, readonly code: string, readonly title: string) {
    super(title);
  }
}

@Injectable({ providedIn: 'root' })
export class HcmApi {
  private readonly session = inject(SessionService);

  listEmployees() { return this.request<{ items: Employee[] }>('GET', '/v1/hcm/employees'); }
  createEmployee(body: unknown) { return this.command<Employee>('POST', '/v1/hcm/employees', body); }
  getEmployee(id: string) { return this.request<Employee>('GET', `/v1/hcm/employees/${id}`); }
  terminate(id: string, terminationDate: string) {
    return this.command<Employee>('POST', `/v1/hcm/employees/${id}/terminate`, { termination_date: terminationDate });
  }
  getSensitive(id: string) { return this.request<Sensitive>('GET', `/v1/hcm/employees/${id}/sensitive`); }
  putSensitive(id: string, body: unknown) { return this.command<Sensitive>('PUT', `/v1/hcm/employees/${id}/sensitive`, body); }

  listContracts(employeeId?: string) {
    const query = employeeId ? `?employee_id=${employeeId}` : '';
    return this.request<{ items: Contract[] }>('GET', `/v1/hcm/contracts${query}`);
  }
  createContract(body: unknown) { return this.command<Contract>('POST', '/v1/hcm/contracts', body); }

  listLeave(employeeId?: string) {
    const query = employeeId ? `?employee_id=${employeeId}` : '';
    return this.request<{ items: LeaveRequest[] }>('GET', `/v1/hcm/leave-requests${query}`);
  }
  listBalances(employeeId?: string) {
    const query = employeeId ? `?employee_id=${employeeId}` : '';
    return this.request<{ items: LeaveBalance[] }>('GET', `/v1/hcm/leave-balances${query}`);
  }
  createLeave(body: unknown) { return this.command<LeaveRequest>('POST', '/v1/hcm/leave-requests', body); }
  approveLeave(id: string) { return this.command<LeaveRequest>('POST', `/v1/hcm/leave-requests/${id}/approve`); }

  listElements() { return this.request<{ items: PayElement[] }>('GET', '/v1/hcm/pay-elements'); }
  getParams() { return this.request<PayrollParams>('GET', '/v1/hcm/payroll-params'); }
  putParams(body: PayrollParams) { return this.command<PayrollParams>('PUT', '/v1/hcm/payroll-params', body); }
  listPeriods() { return this.request<{ items: PayrollPeriod[] }>('GET', '/v1/hcm/payroll-periods'); }
  createPeriod(body: unknown) { return this.command<PayrollPeriod>('POST', '/v1/hcm/payroll-periods', body); }
  listRuns() { return this.request<{ items: PayrollRun[] }>('GET', '/v1/hcm/payroll-runs'); }
  createRun(body: unknown) { return this.command<PayrollRun>('POST', '/v1/hcm/payroll-runs', body); }
  getInputs(id: string) { return this.request<PayrollInputs>('GET', `/v1/hcm/payroll-runs/${id}/inputs`); }
  putInputs(id: string, body: PayrollInputs) { return this.command<PayrollInputs>('PUT', `/v1/hcm/payroll-runs/${id}/inputs`, body); }
  getLines(id: string) { return this.request<{ items: PayrollLine[] }>('GET', `/v1/hcm/payroll-runs/${id}/lines`); }
  calculate(id: string) { return this.command<PayrollRun>('POST', `/v1/hcm/payroll-runs/${id}/calculate`); }
  approveRun(id: string) { return this.command<PayrollRun>('POST', `/v1/hcm/payroll-runs/${id}/approve`); }
  postRun(id: string) { return this.command<PayrollRun>('POST', `/v1/hcm/payroll-runs/${id}/post`); }
  listPayslips() { return this.request<{ items: Payslip[] }>('GET', '/v1/hcm/payslips'); }
  getGlMap() { return this.request<GlMap>('GET', '/v1/hcm/payroll-gl-map'); }
  putGlMap(body: GlMap) { return this.command<GlMap>('PUT', '/v1/hcm/payroll-gl-map', body); }

  private command<T>(method: string, url: string, body?: unknown): Promise<T> {
    return this.request<T>(method, url, body, { 'Idempotency-Key': crypto.randomUUID() });
  }

  private async request<T>(method: string, url: string, body?: unknown, extra: Record<string, string> = {}): Promise<T> {
    const headers: Record<string, string> = { ...this.session.headers(), ...extra };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    const payload = (text ? JSON.parse(text) : {}) as T & { title?: string; error_code?: string };
    if (response.status === 401) this.session.expired();
    if (!response.ok) {
      throw new ApiProblem(response.status, payload.error_code ?? 'ERROR', payload.title ?? 'No se pudo completar');
    }
    return payload;
  }
}

export interface Employee {
  id: string;
  employee_master_id: string;
  legal_entity_master_id: string;
  work_email?: string;
  position_title?: string;
  hire_date: string;
  termination_date?: string;
  employment_status: string;
  version: number;
}

export interface Sensitive {
  employee_id: string;
  bank_account_masked?: string;
  bank_code?: string;
  account_type?: string;
}

export interface Contract {
  id: string;
  employee_id: string;
  contract_type: string;
  start_date: string;
  salary_base: string;
  salary_currency: string;
  pay_frequency: string;
  status: string;
}

export interface LeaveRequest {
  id: string;
  employee_id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  days: string;
  status: string;
}

export interface LeaveBalance {
  employee_id: string;
  leave_type: string;
  balance_days: string;
  as_of_date: string;
}

export interface PayElement {
  id: string;
  code: string;
  name: string;
  element_class: string;
  calc_method: string;
  taxable: boolean;
  status: string;
}

export interface PayrollPeriod {
  id: string;
  code: string;
  start_date: string;
  end_date: string;
  pay_date: string;
  status: string;
  legal_entity_master_id: string;
}

export interface PayrollParam {
  key: string;
  value: unknown;
  effective_from: string;
  effective_to?: string;
}

export interface PayrollParams {
  items: PayrollParam[];
}

export interface PayrollInput {
  employee_id: string;
  code: string;
  quantity: string;
}

export interface PayrollInputs {
  items: PayrollInput[];
}

export interface PayrollRun {
  id: string;
  period_id: string;
  run_kind: 'regular' | 'prima' | 'cesantias' | 'final';
  status: string;
  aggregate_totals: {
    total_earnings?: string;
    total_deductions?: string;
    employee_net: string;
    employer_cost: string;
  };
  erp_journal_id?: string;
  version: number;
}

export interface PayrollLine {
  id: string;
  employee_id: string;
  pay_element_id: string;
  amount: string;
  employee_master_id: string;
}

export interface Payslip {
  id: string;
  employee_id: string;
  payroll_run_id: string;
  net_pay: string;
  currency: string;
  status: string;
}

export interface GlMap {
  items: { pay_element_id: string; account_code: string; side: 'debit' | 'credit' }[];
}
