import { Component, inject } from '@angular/core';
import { CargandoService } from '../../core/services/cargando.service';

/** Barra fina en la parte superior mientras hay peticiones HTTP en curso. */
@Component({
  selector: 'app-barra-carga',
  template: `@if (cargando.activo()) { <div class="barra" role="progressbar" aria-label="Cargando"></div> }`,
  styles: `
    .barra { position: fixed; top: 0; left: 0; right: 0; height: 3px; z-index: 2000; overflow: hidden; background: rgb(13 110 253 / 15%); }
    .barra::after { content: ''; position: absolute; inset: 0; width: 40%; background: var(--edu-primario); animation: avanzar 1s ease-in-out infinite; }
    @keyframes avanzar { from { transform: translateX(-100%); } to { transform: translateX(250%); } }
  `
})
export class BarraCarga {
  protected readonly cargando = inject(CargandoService);
}
