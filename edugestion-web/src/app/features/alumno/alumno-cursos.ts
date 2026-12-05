import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NotaService } from '../../core/services/entidades.service';
import { SHARED } from '../../shared';

/** /app/alumno/cursos → cursos de las secciones en las que está matriculado. */
@Component({
  selector: 'app-alumno-cursos',
  imports: [...SHARED],
  template: `
    <app-encabezado-pagina titulo="Mis cursos" subtitulo="Cursos de tu sección en el periodo actual" icono="bi-journal-bookmark"
                           [migas]="[{ texto: 'Inicio', ruta: '/app/dashboard' }, { texto: 'Mis cursos' }]" />
    @if (datos(); as d) {
      <div class="row g-3">
        @for (c of d.cursos; track c.idCurso) {
          <div class="col-md-6 col-xl-4">
            <a [routerLink]="[c.idCurso]" class="card border-0 shadow-sm h-100 text-decoration-none text-body tarjeta-curso">
              <div class="card-body">
                <div class="d-flex justify-content-between mb-2">
                  <span class="badge text-bg-light border">{{ c.nombreSeccion }}</span>
                  <span class="badge {{ c.estadoAcademico | estadoAcademico:'clase' }}">{{ c.estadoAcademico | estadoAcademico }}</span>
                </div>
                <h2 class="h6 fw-bold">{{ c.nombre }}</h2>
                <p class="small text-secondary mb-3"><i class="bi bi-person-workspace me-1"></i>{{ c.docentes ?? 'Docente por asignar' }}</p>
                <div class="d-flex justify-content-between align-items-end">
                  <span class="small text-secondary">{{ 3 - c.pendientes }} de 3 evaluaciones calificadas
                    @if (c.pendientes) { <span class="d-block text-warning-emphasis"><i class="bi bi-hourglass-split me-1"></i>{{ c.pendientes }} pendiente(s)</span> }</span>
                  <span class="fs-4" [appNotaColor]="c.promedio">{{ c.promedio | calificacion }}</span>
                </div>
              </div>
            </a>
          </div>
        } @empty {
          <div class="col-12"><app-estado-vacio icono="bi-journal-x" titulo="No tienes cursos" mensaje="Aún no estás matriculado en una sección activa." /></div>
        }
      </div>
    } @else { <app-cargando /> }
  `,
  styles: `.tarjeta-curso { transition: transform .15s, box-shadow .15s; } .tarjeta-curso:hover { transform: translateY(-2px); box-shadow: 0 .5rem 1rem rgba(0,0,0,.08) !important; }`
})
export class AlumnoCursos {
  protected readonly datos = toSignal(inject(NotaService).misNotas());
}
