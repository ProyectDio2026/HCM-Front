export function cop(value: string | undefined): string {
  if (!value) return '—';
  const amount = Number(value);
  if (Number.isNaN(amount)) return value;
  return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 2 }).format(amount);
}

const NAMES = 'dio.hcm.names';

export function rememberName(id: string, name: string): void {
  const all = readNames();
  all[id] = name;
  localStorage.setItem(NAMES, JSON.stringify(all));
}

export function lookupName(id: string): string {
  return readNames()[id] ?? '';
}

function readNames(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(NAMES) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

const WON = new Set(['active', 'approved', 'posted', 'paid', 'open']);
const OPEN = new Set(['pending', 'draft', 'calculated', 'processing']);
const LOST = new Set(['terminated', 'rejected', 'cancelled', 'closed', 'void']);

export function statusBadge(status: string): string {
  if (WON.has(status)) return 'badge badge-won';
  if (LOST.has(status)) return 'badge badge-lost';
  if (OPEN.has(status)) return 'badge badge-open';
  return 'badge';
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean).slice(0, 2);
  const letters = parts.map((part) => part.charAt(0).toUpperCase()).join('');
  return letters || '·';
}
