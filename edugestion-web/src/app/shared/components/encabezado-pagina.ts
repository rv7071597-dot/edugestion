import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface Miga {
  texto: string;
  ruta?: string;
}

/**
 * Encabezado reutilizable de cada página: migas de pan, título, subtítulo y acciones.
 *   <app-encabezado-pagina titulo="Usuarios" icono="bi-people" [migas]="[...]">
 *     <button acciones>Nuevo</button>
 *   </app-encabezado-pagina>
 */
@Component({
  selector: 'app-encabezado-pagina',
  imports: [RouterLink],
  template: `
    @if (migas().length) {
      <nav aria-label="Ruta de navegación">
        <ol class="breadcrumb small mb-2">
          @for (miga of migas(); track miga.texto; let ultima = $last) {
            @if (miga.ruta && !ultima) {
              <li class="breadcrumb-item"><a [routerLink]="miga.ruta">{{ miga.texto }}</a></li>
            } @else {
              <li class="breadcrumb-item active" aria-current="page">{{ miga.texto }}</li>
            }
          }
        </ol>
      </nav>
    }
    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
      <div class="d-flex align-items-center gap-3">
        @if (icono()) {
          <span class="icono-pagina"><i class="bi {{ icono() }}"></i></span>
        }
        <div>
          <h1 class="h3 mb-0 fw-bold">{{ titulo() }}</h1>
          @if (subtitulo()) {
            <p class="text-secondary mb-0">{{ subtitulo() }}</p>
          }
        </div>
      </div>
      <div class="d-flex flex-wrap gap-2"><ng-content select="[acciones]" /></div>
    </div>
  `,
  styles: `
    .icono-pagina {
      display: grid; place-items: center; width: 52px; height: 52px; border-radius: 14px;
      background: var(--edu-primario-suave); color: var(--edu-primario); font-size: 1.5rem;
    }
  `
})
export class EncabezadoPagina {
  readonly titulo = input.required<string>();
  readonly subtitulo = input('');
  readonly icono = input('');
  readonly migas = input<Miga[]>([]);
}
