import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionControlsComponent } from '../session-controls.component';

@Component({
  selector: 'dio-not-licensed',
  imports: [RouterLink, SessionControlsComponent],
  template: `
    <main class="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center gap-5 px-6 py-16">
      <div>
        <p class="text-xs font-semibold tracking-[0.16em] text-indigo-600 uppercase">HCM</p>
        <h1 class="page-title">Módulo no licenciado</h1>
        <p class="page-lead">Este tenant no tiene el SKU de HCM. La ruta sigue existiendo para cuando se active la licencia.</p>
      </div>
      <div class="panel">
        <dio-session-controls />
      </div>
      <a class="text-sm font-semibold text-indigo-700" routerLink="/">Volver al inicio</a>
    </main>
  `,
})
export class NotLicensedComponent {}
