import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { LOGIN_URL, SessionService } from './session.service';

/**
 * Entrada desde el portal Login: /sso#token=<jwt>.
 * El token va en el fragmento para que no llegue a ningún servidor ni a los logs.
 */
@Component({
  selector: 'dio-sso',
  template: `
    <main class="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-6 text-center">
      @if (failed()) {
        <h1 class="page-title">No se pudo ingresar</h1>
        <p class="page-lead">El acceso venció o no es válido. Ingresa de nuevo desde el portal.</p>
        <a class="btn mx-auto w-fit" [href]="loginUrl">Volver al portal</a>
      } @else {
        <p class="page-lead">Ingresando a HCM…</p>
        @if (session.waking()) {
          <p class="text-sm text-slate-500">Estamos encendiendo el servicio, puede tardar hasta un minuto.</p>
        }
      }
    </main>
  `,
})
export class SsoComponent implements OnInit {
  readonly session = inject(SessionService);
  private readonly router = inject(Router);

  readonly loginUrl = `${LOGIN_URL}/login`;
  readonly failed = signal(false);

  ngOnInit(): void {
    const token = new URLSearchParams(window.location.hash.slice(1)).get('token');
    history.replaceState(null, '', window.location.pathname);
    if (!token) {
      this.failed.set(true);
      return;
    }
    // HCM-Back verifica la firma del portal y entrega la sesión de HCM.
    void this.session.exchange(token).then((ok) => {
      if (ok) void this.router.navigateByUrl('/hcm/employees');
      else this.failed.set(true);
    });
  }
}
