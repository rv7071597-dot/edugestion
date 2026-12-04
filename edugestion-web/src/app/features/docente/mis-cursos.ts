import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { CursoService } from '../../core/services/entidades.service';
import { SHARED } from '../../shared';

/** /app/docente/cursos → GET /cursos (la API filtra por las asignaciones del docente) */
@Component({
  selector: 'app-docente-mis-cursos',
  imports: [...SHARED],
  template: `
    <app-encabezado-pagina titulo="Mis cursos" subtitulo="Cursos que tienes asignados en el periodo" icono="bi-journal-bookmark"
                           [migas]="[{ texto: 'Inicio', ruta: '/app/dashboard' }, { texto: 'Mis cursos' }]" />
    @if (cursos(); as lista) {
      <div class="row g-3">
        @for (c of lista; track c.idCurso) {
          <div class="col-md-6 col-xl-4">
            <div class="card border-0 shadow-sm h-100">
              <div class="card-body">
                <span class="badge text-bg-light border mb-2">{{ c.nombreSeccion }} · {{ c.periodoAcademico }}</span>
                <h2 class="h6 fw-bold">{{ c.nombre }}</h2>
                <p class="small text-secondary">{{ c.descripcion }}</p>
                <span class="small"><i class="bi bi-people me-1 text-success"></i>{{ c.totalAlumnos }} alumno(s)</span>
              </div>
              <div class="card-footer bg-transparent">
                <a [routerLink]="[c.idCurso]" class="btn btn-sm btn-primary"><i class="bi bi-clipboard-check me-1"></i>Alumnos y notas</a>
              </div>
            </div>
          </div>
        } @empty {
          <div class="col-12"><app-estado-vacio icono="bi-journal-x" titulo="No tienes cursos asignados" /></div>
        }
      </div>
    } @else { <app-cargando /> }
  `
})
export class DocenteMisCursos {
  protected readonly cursos = toSignal(inject(CursoService).listar());
}
