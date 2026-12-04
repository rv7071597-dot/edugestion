import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, Validators } from '@angular/forms';
import { ApiError, Asignacion, Curso, Docente } from '../../../core/models';
import { ConfirmacionService } from '../../../core/services/confirmacion.service';
import { AsignacionService, CursoService, DocenteService } from '../../../core/services/entidades.service';
import { NotificacionService } from '../../../core/services/notificacion.service';
import { SHARED } from '../../../shared';

@Component({
  selector: 'app-asignaciones',
  imports: [...SHARED, DatePipe],
  template: `
    <app-encabezado-pagina titulo="Asignación de cursos" subtitulo="Qué docente dicta cada curso" icono="bi-diagram-3"
                           [migas]="[{ texto: 'Inicio', ruta: '/app/dashboard' }, { texto: 'Administración' }, { texto: 'Asignaciones' }]" />
    <div class="row g-3">
      <div class="col-lg-8">
        <div class="card border-0 shadow-sm">
          <div class="card-body">
            @if (asignaciones() === null) { <app-cargando /> } @else {
              <div class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                  <thead><tr><th>Docente</th><th>Curso</th><th>Sección</th><th>Asignado</th><th>Estado</th><th class="text-end">Acciones</th></tr></thead>
                  <tbody>
                    @for (a of asignaciones(); track a.idAsignacion) {
                      <tr>
                        <td><div class="d-flex align-items-center gap-2"><span class="avatar">{{ a.docente | iniciales }}</span><span class="fw-semibold">{{ a.docente }}</span></div></td>
                        <td>{{ a.curso }}</td>
                        <td>{{ a.nombreSeccion }}</td>
                        <td class="small text-nowrap">{{ a.fechaAsignacion | date: 'dd/MM/yyyy' }}</td>
                        <td>
                          <button type="button" class="badge border-0 {{ a.estado | estado:'clase' }}" (click)="alternarEstado(a)" title="Clic para activar o desactivar">
                            {{ a.estado | estado }} <i class="bi bi-arrow-repeat"></i>
                          </button>
                        </td>
                        <td class="text-end"><button type="button" class="btn btn-sm btn-outline-danger" (click)="eliminar(a)" title="Quitar asignación"><i class="bi bi-trash"></i></button></td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        </div>
      </div>
      <div class="col-lg-4">
        <form class="card border-0 shadow-sm" [formGroup]="form" (ngSubmit)="asignar()" novalidate>
          <div class="card-body">
            <h2 class="h6 fw-bold mb-3">Nueva asignación</h2>
            <div class="mb-3">
              <label class="form-label" for="idDocente">Docente *</label>
              <select id="idDocente" class="form-select" formControlName="idDocente">
                <option [ngValue]="0" disabled>Selecciona un docente</option>
                @for (d of docentes(); track d.idDocente) { <option [ngValue]="d.idDocente">{{ d | nombreCompleto }} · {{ d.especialidad }}</option> }
              </select>
            </div>
            <div class="mb-1">
              <label class="form-label" for="idCurso">Curso *</label>
              <select id="idCurso" class="form-select" formControlName="idCurso">
                <option [ngValue]="0" disabled>Selecciona un curso</option>
                @for (c of cursos(); track c.idCurso) { <option [ngValue]="c.idCurso">{{ c.nombre }} · {{ c.nombreSeccion }}</option> }
              </select>
            </div>
          </div>
          <div class="card-footer bg-transparent"><button type="submit" class="btn btn-primary w-100" [disabled]="form.invalid"><i class="bi bi-link-45deg me-1"></i>Asignar</button></div>
        </form>
      </div>
    </div>
  `
})
export class Asignaciones {
  private readonly servicio = inject(AsignacionService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly notificacion = inject(NotificacionService);

  protected readonly docentes = toSignal(inject(DocenteService).listar(), { initialValue: [] as Docente[] });
  protected readonly cursos = toSignal(inject(CursoService).listar(), { initialValue: [] as Curso[] });
  protected readonly asignaciones = signal<Asignacion[] | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    idDocente: [0, Validators.min(1)],
    idCurso: [0, Validators.min(1)]
  });

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.servicio.listar().subscribe(lista => this.asignaciones.set(lista));
  }

  asignar(): void {
    this.servicio.crear(this.form.getRawValue()).subscribe({
      next: a => {
        this.notificacion.exito(`${a.docente} dictará ${a.curso} (${a.nombreSeccion}).`, 'Curso asignado');
        this.form.reset();
        this.cargar();
      },
      error: (e: ApiError) => this.notificacion.error(e.mensaje, 'No se pudo asignar')
    });
  }

  alternarEstado(a: Asignacion): void {
    this.servicio.actualizar(a.idAsignacion, { estado: a.estado ? 0 : 1 }).subscribe(() => this.cargar());
  }

  async eliminar(a: Asignacion): Promise<void> {
    if (!(await this.confirmacion.confirmar({ titulo: 'Quitar asignación', mensaje: `¿Quitar a ${a.docente} del curso ${a.curso} (${a.nombreSeccion})?`, textoConfirmar: 'Sí, quitar' }))) return;
    this.servicio.eliminar(a.idAsignacion).subscribe(() => {
      this.notificacion.exito('Asignación eliminada.');
      this.cargar();
    });
  }
}
