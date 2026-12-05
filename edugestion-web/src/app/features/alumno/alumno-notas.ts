import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { PLAN_EVALUACION } from '../../core/models';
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
                <tr><th>Curso</th>@for (e of plan; track e.nombre) { <th class="text-center">{{ e.nombre }}<div class="small text-secondary fw-normal">{{ e.ponderacion }}%</div></th> }<th class="text-end">Promedio</th><th>Estado</th></tr>
              </thead>
              <tbody>
                @for (c of d.cursos; track c.idCurso) {
                  <tr>
                    <td><a [routerLink]="['/app/alumno/cursos', c.idCurso]" class="fw-semibold text-decoration-none">{{ c.nombre }}</a></td>
                    @for (ev of c.evaluaciones; track ev.orden) {
                      <td class="text-center">
                        @if (ev.estado === 'CALIFICADA') {
                          <span [appNotaColor]="ev.calificacion">{{ ev.calificacion | calificacion }}</span>
                        } @else { <span class="badge text-bg-warning"><i class="bi bi-hourglass-split me-1"></i>Pendiente</span> }
                      </td>
                    }
                    <td class="text-end fs-5"><span [appNotaColor]="c.promedio">{{ c.promedio | calificacion }}</span></td>
                    <td><span class="badge {{ c.estadoAcademico | estadoAcademico:'clase' }}">{{ c.estadoAcademico | estadoAcademico }}</span></td>
                  </tr>
                }
              </tbody>
              <tfoot>
                <tr class="table-light">
                  <th [attr.colspan]="plan.length + 1">Promedio general</th>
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
  /** Encabezados: las 3 evaluaciones del plan del curso. */
  protected readonly plan = PLAN_EVALUACION;
  protected readonly datos = toSignal(inject(NotaService).misNotas());
}
