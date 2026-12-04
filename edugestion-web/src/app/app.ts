import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BarraCarga } from './shared/components/barra-carga';
import { ContenedorToasts } from './shared/components/contenedor-toasts';
import { DialogoConfirmacion } from './shared/components/dialogo-confirmacion';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, BarraCarga, DialogoConfirmacion, ContenedorToasts],
  template: `
    <app-barra-carga />
    <router-outlet />
    <app-dialogo-confirmacion />
    <app-contenedor-toasts />
  `
})
export class App {}
