import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionControlsComponent } from './session-controls.component';

@Component({
  selector: 'dio-home',
  imports: [RouterLink, SessionControlsComponent],
  template: `
    <main class="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center gap-6 px-6 py-16">
      <div>
        <p class="text-xs font-semibold tracking-[0.16em] text-indigo-600 uppercase">DIO</p>
        <h1 class="page-title">Experience Shell</h1>
        <p class="page-lead">Un solo frente para Dio. El HCM vive en <code class="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">/hcm</code> y habla con <code class="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">/v1/hcm</code>.</p>
      </div>
      <div class="panel max-w-md">
        <dio-session-controls />
      </div>
      <a class="btn w-fit" routerLink="/hcm/employees">Entrar a HCM</a>
    </main>
  `,
})
export class HomeComponent {}
