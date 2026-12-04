import { Component, input } from '@angular/core';

/** Indicador de carga para bloques de contenido. */
@Component({
  selector: 'app-cargando',
  template: `
    <div class="d-flex align-items-center justify-content-center gap-2 py-5 text-secondary" role="status">
      <div class="spinner-border spinner-border-sm text-primary"></div>
      <span>{{ texto() }}</span>
    </div>
  `
})
export class Cargando {
  readonly texto = input('Cargando...');
}
