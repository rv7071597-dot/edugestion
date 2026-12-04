import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder } from '@angular/forms';
import { debounceTime, startWith, switchMap } from 'rxjs';
import { Curso, Seccion } from '../../../core/models';
import { ConfirmacionService } from '../../../core/services/confirmacion.service';
import { CursoService, SeccionService } from '../../../core/services/entidades.service';
import { NotificacionService } from '../../../core/services/notificacion.service';
import { SHARED } from '../../../shared';

@Component({
  selector: 'app-cursos-lista',
  imports: [...SHARED],
  template: `
    <app-encabezado-pagina titulo="Cursos" subtitulo="Cursos por sección, docentes asignados y alumnos" icono="bi-journal-bookmark"
                           [migas]="[{ texto: 'Inicio', ruta: '/app/dashboard' }, { texto: 'Administración' }, { texto: 'Cursos' }]">
      <a acciones routerLink="nuevo" class="btn btn-primary"><i class="bi bi-plus-lg me-1"></i>Nuevo curso</a>
    </app-encabezado-pagina>

    <form class="row g-2 mb-3" [formGroup]="filtros">
      <div class="col-md-8">
        <div class="input-group">
          <span class="input-group-text"><i class="bi bi-search"></i></span>
          <input type="search" class="form-control" formControlName="q" placeholder="Buscar curso por nombre">
        </div>
      </div>
      <div class="col-md-4">
        <select class="form-select" formControlName="idSeccion" aria-label="Filtrar por sección">
          <option value="">Todas las secciones</option>
          @for (s of secciones(); track s.idSeccion) { <option [value]="s.idSeccion">{{ s.nombreSeccion }} · {{ s.periodoAcademico }}</option> }
        </select>
      </div>
    </form>

    @if (cursos() === null) {
      <app-cargando />
    } @else {
      <div class="row g-3">
        @for (c of cursos(); track c.idCurso) {
          <div class="col-md-6 col-xl-4">
            <div class="card border-0 shadow-sm h-100">
              <div class="card-body">
                <div class="d-flex justify-content-between align-items-start mb-2">
                  <span class="badge text-bg-light border">{{ c.nombreSeccion }} · {{ c.periodoAcademico }}</span>
                  <span class="badge {{ c.estado | estado:'clase' }}">{{ c.estado | estado }}</span>
                </div>
                <h2 class="h6 fw-bold mb-1"><a [routerLink]="[c.idCurso]" class="text-decoration-none">{{ c.nombre }}</a></h2>
                <p class="small text-secondary mb-3">{{ c.descripcion || 'Sin descripción' }}</p>
                <div class="small mb-1"><i class="bi bi-person-workspace me-1 text-primary"></i>{{ c.docentes ?? 'Sin docente asignado' }}</div>
                <div class="small"><i class="bi bi-people me-1 text-success"></i>{{ c.totalAlumnos }} alumno(s)</div>
              </div>
              <div class="card-footer bg-transparent d-flex gap-2">
                <a [routerLink]="[c.idCurso]" class="btn btn-sm btn-outline-secondary"><i class="bi bi-eye me-1"></i>Ver</a>
                <a [routerLink]="[c.idCurso, 'editar']" class="btn btn-sm btn-outline-primary"><i class="bi bi-pencil me-1"></i>Editar</a>
                <button type="button" class="btn btn-sm btn-outline-danger ms-auto" (click)="eliminar(c)" title="Eliminar"><i class="bi bi-trash"></i></button>
              </div>
            </div>
          </div>
        } @empty {
          <div class="col-12"><app-estado-vacio icono="bi-journal-x" titulo="No hay cursos" mensaje="Prueba con otros filtros o registra un curso nuevo." /></div>
        }
      </div>
    }
  `
})
export class CursosLista {
  private readonly servicio = inject(CursoService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly notificacion = inject(NotificacionService);

  protected readonly secciones = toSignal(inject(SeccionService).listar(), { initialValue: [] as Seccion[] });
  protected readonly cursos = signal<Curso[] | null>(null);
  protected readonly filtros = inject(FormBuilder).nonNullable.group({ q: '', idSeccion: '' });

  constructor() {
    this.filtros.valueChanges.pipe(
      startWith(null),
      debounceTime(250),
      switchMap(() => this.servicio.listar(this.filtros.getRawValue())),
      takeUntilDestroyed()
    ).subscribe(cursos => this.cursos.set(cursos));
  }

  async eliminar(curso: Curso): Promise<void> {
    const ok = await this.confirmacion.confirmar({
      titulo: 'Eliminar curso',
      mensaje: `¿Eliminar "${curso.nombre}" de la sección ${curso.nombreSeccion}?`,
      detalle: 'Se eliminarán también sus asignaciones y las notas registradas.',
      textoConfirmar: 'Sí, eliminar'
    });
    if (!ok) return;
    this.servicio.eliminar(curso.idCurso).subscribe({
      next: () => {
        this.cursos.update(lista => lista?.filter(c => c.idCurso !== curso.idCurso) ?? null);
        this.notificacion.exito('Curso eliminado.');
      },
      error: e => this.notificacion.error(e.mensaje)
    });
  }
}
