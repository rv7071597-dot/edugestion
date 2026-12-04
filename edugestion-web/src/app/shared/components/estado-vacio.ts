import { Component, input } from '@angular/core';

/** Mensaje para listas vacías o sin resultados. */
@Component({
  selector: 'app-estado-vacio',
  template: `
    <div class="text-center py-5 px-3 text-secondary">
      <i class="bi {{ icono() }} display-5 d-block mb-3 opacity-50"></i>
      <h2 class="h5 text-body">{{ titulo() }}</h2>
      @if (mensaje()) { <p class="mb-3">{{ mensaje() }}</p> }
      <ng-content />
    </div>
  `
})
export class EstadoVacio {
  readonly icono = input('bi-inbox');
  readonly titulo = input('No hay registros');
  readonly mensaje = input('');
}
