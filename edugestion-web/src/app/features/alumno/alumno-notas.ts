import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MAX_NOTAS } from '../../core/models';
import { NotaService } from '../../core/services/entidades.service';
import { SHARED } from '../../shared';

/** /app/alumno/notas → todas las notas del alumno, promedio por curso y promedio general. */
@Component({
  selector: 'app-alumno-notas',
  imports: [...SHARED],
  template: `
    <app-encabezado-pagina titulo="Mis notas" subtitulo="Evaluaciones y promedios ponderados por curso" icono="bi-clipboard-data"
                           [migas]="[{ texto: 'Inicio', ruta: '/app/dashboard' }, { texto: 'Mis notas' }]" />
    @if (datos(); as d) {
      <div class="card border-0 shadow-sm">
        <div class="card-body">
          <div class="table-responsive">
            <table class="table align-middle mb-0">
              <thead>
                <tr><th>Curso</th>@for (i of columnas; track i) { <th class="text-center">Evaluación {{ i + 1 }}</th> }<th class="text-end">Promedio</th><th>Estado</th></tr>
              </thead>
              <tbody>
                @for (c of d.cursos; track c.idCurso) {
                  <tr>
                    <td><a [routerLink]="['/app/alumno/cursos', c.idCurso]" class="fw-semibold text-decoration-none">{{ c.nombre }}</a></td>
                    @for (i of columnas; track i) {
                      <td class="text-center">
                        @if (c.notas[i]; as n) {
                          <span [appNotaColor]="n.calificacion">{{ n.calificacion | calificacion }}</span>
                          <div class="small text-secondary">{{ n.ponderacion }}%</div>
                        } @else { <span class="text-secondary">—</span> }
                      </td>
                    }
                    <td class="text-end fs-5"><span [appNotaColor]="c.promedio">{{ c.promedio | calificacion }}</span></td>
                    <td><span class="badge {{ c.estadoAcademico | estadoAcademico:'clase' }}">{{ c.estadoAcademico | estadoAcademico }}</span></td>
                  </tr>
                }
              </tbody>
              <tfoot>
                <tr class="table-light">
                  <th [attr.colspan]="columnas.length + 1">Promedio general</th>
                  <th class="text-end fs-4"><span [appNotaColor]="d.promedioGeneral">{{ d.promedioGeneral | calificacion }}</span></th>
                  <th></th>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    } @else { <app-cargando /> }
  `
})
export class AlumnoNotas {
  protected readonly columnas = Array.from({ length: MAX_NOTAS }, (_, i) => i);
  protected readonly datos = toSignal(inject(NotaService).misNotas());
}
