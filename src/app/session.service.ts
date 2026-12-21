import { Injectable, signal } from '@angular/core';

import { environment } from '../environments/environment';

export type Role = 'hr_manager' | 'payroll_analyst' | 'payroll_approver' | 'hcm_readonly';

/** Portal de inicio de sesión único (proyecto Login): el único login de DIO. */
export const LOGIN_URL = environment.loginUrl;

const STORAGE = 'dio.hcm.session';

interface StoredSession {
  token: string;
  expiresAt: number;
  name: string;
  role: Role;
  scopes: string[];
}

interface SsoResponse {
  access_token: string;
  expires_in: number;
  user: { name: string; role: Role };
  scopes: string[];
}

/**
 * Sesión de HCM. Se obtiene solo canjeando el token del portal en HCM-Back, que verifica
 * su firma y devuelve una sesión firmada. El navegador no decide tenant, actor ni permisos:
 * solo envía esa sesión; los permisos que guarda aquí sirven para mostrar u ocultar menús.
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly current = signal<StoredSession | null>(this.restore());

  readonly userName = () => this.current()?.name ?? null;
  readonly role = () => this.current()?.role ?? 'hcm_readonly';
  /** Se mantiene para las pantallas que recargan al cambiar la sesión. */
  readonly version = signal(0);

  /** Hay sesión si se entró desde el portal y no ha vencido. */
  authenticated(): boolean {
    const session = this.current();
    return !!session && session.expiresAt > Date.now();
  }

  /** Canjea el token del portal (/sso#token=…) por una sesión de HCM. */
  async exchange(portalToken: string): Promise<boolean> {
    const response = await fetch('/v1/hcm/auth/sso', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: portalToken }),
    }).catch(() => null);
    if (!response?.ok) return false;
    const body = (await response.json()) as SsoResponse;
    const session: StoredSession = {
      token: body.access_token,
      expiresAt: Date.now() + body.expires_in * 1000,
      name: body.user.name,
      role: body.user.role,
      scopes: body.scopes,
    };
    localStorage.setItem(STORAGE, JSON.stringify(session));
    this.current.set(session);
    this.version.update((v) => v + 1);
    return true;
  }

  can(scope: string): boolean {
    return this.current()?.scopes.includes(scope) ?? false;
  }

  headers(): Record<string, string> {
    const session = this.current();
    return session ? { Authorization: `Bearer ${session.token}` } : {};
  }

  /** Sesión vencida o rechazada por la API: se vuelve a entrar por el portal. */
  expired(): void {
    this.clear();
    window.location.href = `${LOGIN_URL}/login`;
  }

  logout(): void {
    this.clear();
    // Cierra también la sesión del portal; si no, volvería a entrar solo.
    window.location.href = `${LOGIN_URL}/logout`;
  }

  private clear(): void {
    localStorage.removeItem(STORAGE);
    this.current.set(null);
  }

  private restore(): StoredSession | null {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE) ?? 'null') as StoredSession | null;
      if (saved?.token && saved.expiresAt > Date.now()) return saved;
    } catch {
      /* sesión vieja o dañada */
    }
    localStorage.removeItem(STORAGE);
    return null;
  }
}
