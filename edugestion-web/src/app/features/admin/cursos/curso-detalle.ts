import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { AlumnoConNotas, Asignacion, Curso } from '../../../core/models';
import { AsignacionService, CursoService } from '../../../core/services/entidades.service';
import { SHARED } from '../../../shared';

/** /app/admin/cursos/:id → ficha del curso con docentes y alumnos (con notas). */
@Component({
  selector: 'app-curso-detalle',
  imports: [...SHARED, DatePipe],
  template: `
    @if (curso(); as c) {
      <app-encabezado-pagina [titulo]="c.nombre" [subtitulo]="c.nombreSeccion + ' · ' + c.periodoAcademico" icono="bi-journal-bookmark"
                             [migas]="[{ texto: 'Inicio', ruta: '/app/dashboard' }, { texto: 'Cursos', ruta: '/app/admin/cursos' }, { texto: c.nombre }]">
        <a acciones [routerLink]="['/app/admin/cursos', c.idCurso, 'editar']" class="btn btn-outline-primary"><i class="bi bi-pencil me-1"></i>Editar</a>
      </app-encabezado-pagina>

      <div class="row g-3">
        <div class="col-lg-4">
          <div class="card border-0 shadow-sm mb-3">
            <div class="card-body">
              <h2 class="h6 fw-bold">Información</h2>
              <p class="small text-secondary">{{ c.descripcion || 'Sin descripción' }}</p>
              <dl class="row small mb-0">
                <dt class="col-5 text-secondary">Estado</dt><dd class="col-7"><span class="badge {{ c.estado | estado:'clase' }}">{{ c.estado | estado }}</span></dd>
                <dt class="col-5 text-secondary">Creado</dt><dd class="col-7">{{ c.fechaCreacion | date: 'dd/MM/yyyy' }}</dd>
                <dt class="col-5 text-secondary">Alumnos</dt><dd class="col-7">{{ c.totalAlumnos }}</dd>
              </dl>
            </div>
          </div>
          <div class="card border-0 shadow-sm">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <h2 class="h6 fw-bold mb-0">Docentes asignados</h2>
                <a routerLink="/app/admin/asignaciones" class="small">Gestionar</a>
              </div>
              @for (a of asignaciones(); track a.idAsignacion) {
                <div class="d-flex align-items-center gap-2 py-2">
                  <span class="avatar">{{ a.docente | iniciales }}</span>
                  <span class="small fw-semibold">{{ a.docente }}</span>
                </div>
              } @empty { <p class="small text-secondary mb-0">Sin docentes asignados.</p> }
            </div>
          </div>
        </div>
        <div class="col-lg-8">
          <div class="card border-0 shadow-sm">
            <div class="card-body">
              <h2 class="h6 fw-bold mb-3">Alumnos matriculados y notas</h2>
              <div class="table-responsive">
                <table class="table align-middle mb-0">
                  <thead><tr><th>Alumno</th><th class="text-center">Evaluaciones</th><th class="text-end">Promedio</th><th>Estado</th></tr></thead>
                  <tbody>
                    @for (a of alumnos(); track a.idAlumno) {
                      <tr>
                        <td><div class="fw-semibold">{{ a | nombreCompleto:'apellido' }}</div><div class="small text-secondary">DNI {{ a.dni }}</div></td>
                        <td class="text-center">
                          @for (n of a.notas; track n.idNota) { <span class="badge text-bg-light border me-1" [title]="n.nombreEvaluacion"><span [appNotaColor]="n.calificacion">{{ n.calificacion | calificacion }}</span></span> }
                          @if (!a.notas.length) { <span class="text-secondary small">—</span> }
                        </td>
                        <td class="text-end"><span [appNotaColor]="a.promedio">{{ a.promedio | calificacion }}</span></td>
                        <td><span class="badge {{ a.estadoAcademico | estadoAcademico:'clase' }}">{{ a.estadoAcademico | estadoAcademico }}</span></td>
                      </tr>
                    } @empty {
                      <tr><td colspan="4"><app-estado-vacio icono="bi-people" titulo="Sin alumnos" mensaje="Nadie está matriculado en esta sección." /></td></tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    } @else {
      <app-cargando />
    }
  `
})
export class CursoDetalle implements OnInit {
  readonly id = input.required<string>();
  private readonly cursos = inject(CursoService);
  private readonly asignacionService = inject(AsignacionService);

  protected readonly curso = signal<Curso | null>(null);
  protected readonly alumnos = signal<AlumnoConNotas[]>([]);
  protected readonly asignaciones = signal<Asignacion[]>([]);

  ngOnInit(): void {
    const id = Number(this.id());
    // forkJoin: tres peticiones en paralelo y una sola actualización de la vista
    forkJoin({
      curso: this.cursos.obtener(id),
      alumnos: this.cursos.alumnos(id),
      asignaciones: this.asignacionService.listar({ idCurso: id })
    }).subscribe(({ curso, alumnos, asignaciones }) => {
      this.curso.set(curso);
      this.alumnos.set(alumnos);
      this.asignaciones.set(asignaciones);
    });
  }
}
