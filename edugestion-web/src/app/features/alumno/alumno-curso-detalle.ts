import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Curso, MisNotas } from '../../core/models';
import { CursoService, NotaService } from '../../core/services/entidades.service';
import { SHARED } from '../../shared';

/** /app/alumno/cursos/:id → datos del curso y las notas del alumno en él. */
@Component({
  selector: 'app-alumno-curso-detalle',
  imports: [...SHARED],
  template: `
    @if (curso(); as c) {
      <app-encabezado-pagina [titulo]="c.nombre" [subtitulo]="c.nombreSeccion + ' · ' + c.periodoAcademico" icono="bi-journal-text"
                             [migas]="[{ texto: 'Inicio', ruta: '/app/dashboard' }, { texto: 'Mis cursos', ruta: '/app/alumno/cursos' }, { texto: c.nombre }]" />
      <div class="row g-3">
        <div class="col-lg-5">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <h2 class="h6 fw-bold">Sobre el curso</h2>
              <p class="text-secondary">{{ c.descripcion }}</p>
              <p class="mb-1"><i class="bi bi-person-workspace me-2 text-primary"></i>{{ c.docentes ?? 'Docente por asignar' }}</p>
              <p class="mb-0"><i class="bi bi-people me-2 text-success"></i>{{ c.totalAlumnos }} compañeros en la sección</p>
            </div>
          </div>
        </div>
        <div class="col-lg-7">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <h2 class="h6 fw-bold mb-3">Mis notas</h2>
              @if (detalle(); as d) {
                <table class="table align-middle">
                  <thead><tr><th>Evaluación</th><th>Estado</th><th class="text-end">Peso</th><th class="text-end">Nota</th></tr></thead>
                  <tbody>
                    @for (ev of d.evaluaciones; track ev.orden) {
                      <tr>
                        <td>{{ ev.nombre }}</td>
                        <td>@if (ev.estado === 'CALIFICADA') { <span class="badge text-bg-success"><i class="bi bi-check2 me-1"></i>Calificada</span> } @else { <span class="badge text-bg-warning"><i class="bi bi-hourglass-split me-1"></i>Pendiente</span> }</td>
                        <td class="text-end">{{ ev.ponderacion }}%</td>
                        <td class="text-end fs-5">@if (ev.estado === 'CALIFICADA') { <span [appNotaColor]="ev.calificacion">{{ ev.calificacion | calificacion }}</span> } @else { <span class="text-secondary">—</span> }</td>
                      </tr>
                    }
                  </tbody>
                </table>
                <div class="d-flex justify-content-between align-items-center p-3 rounded-3 bg-light">
                  <span class="fw-semibold">Promedio ponderado</span>
                  <span class="d-flex align-items-center gap-3">
                    <span class="badge {{ d.estadoAcademico | estadoAcademico:'clase' }}">{{ d.estadoAcademico | estadoAcademico }}</span>
                    <span class="fs-3" [appNotaColor]="d.promedio">{{ d.promedio | calificacion }}</span>
                  </span>
                </div>
              }
            </div>
          </div>
        </div>
      </div>
    } @else { <app-cargando /> }
  `
})
export class AlumnoCursoDetalle implements OnInit {
  readonly id = input.required<string>();
  private readonly cursos = inject(CursoService);
  private readonly notas = inject(NotaService);
  private readonly router = inject(Router);

  protected readonly curso = signal<Curso | null>(null);
  private readonly misNotas = signal<MisNotas | null>(null);
  protected readonly detalle = computed(() => this.misNotas()?.cursos.find(c => c.idCurso === Number(this.id())) ?? null);

  ngOnInit(): void {
    forkJoin({ curso: this.cursos.obtener(Number(this.id())), notas: this.notas.misNotas() }).subscribe({
      next: ({ curso, notas }) => {
        this.curso.set(curso);
        this.misNotas.set(notas);
      },
      error: () => this.router.navigate(['/app/alumno/cursos'])
    });
  }
}
