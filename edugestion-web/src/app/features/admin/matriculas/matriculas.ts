import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, Validators } from '@angular/forms';
import { Alumno, ApiError, Matricula, Seccion } from '../../../core/models';
import { ConfirmacionService } from '../../../core/services/confirmacion.service';
import { AlumnoService, MatriculaService, SeccionService } from '../../../core/services/entidades.service';
import { NotificacionService } from '../../../core/services/notificacion.service';
import { SHARED } from '../../../shared';
import { aplicarErroresApi } from '../../../shared/utils/errores-formulario';

const hoy = () => new Date().toISOString().slice(0, 10);

@Component({
  selector: 'app-matriculas',
  imports: [...SHARED, DatePipe],
  template: `
    <app-encabezado-pagina titulo="Matrículas" subtitulo="Inscripción de alumnos en secciones" icono="bi-person-check"
                           [migas]="[{ texto: 'Inicio', ruta: '/app/dashboard' }, { texto: 'Administración' }, { texto: 'Matrículas' }]" />
    <div class="row g-3">
      <div class="col-lg-8">
        <div class="card border-0 shadow-sm">
          <div class="card-body">
            <select class="form-select mb-3" style="max-width: 280px" [value]="filtroSeccion()" (change)="filtrar($any($event.target).value)" aria-label="Filtrar por sección">
              <option value="">Todas las secciones</option>
              @for (s of secciones(); track s.idSeccion) { <option [value]="s.idSeccion">{{ s.nombreSeccion }} · {{ s.periodoAcademico }}</option> }
            </select>
            @if (matriculas() === null) { <app-cargando /> } @else {
              <div class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                  <thead><tr><th>Alumno</th><th>Sección</th><th>Fecha</th><th>Estado</th><th class="text-end">Acciones</th></tr></thead>
                  <tbody>
                    @for (m of matriculas(); track m.idMatricula) {
                      <tr [class.table-primary]="editando()?.idMatricula === m.idMatricula">
                        <td><div class="fw-semibold">{{ m.alumno }}</div><div class="small text-secondary">DNI {{ m.dni }}</div></td>
                        <td>{{ m.nombreSeccion }} <span class="small text-secondary">· {{ m.periodoAcademico }}</span></td>
                        <td class="text-nowrap">{{ m.fechaMatricula | date: 'dd/MM/yyyy' }}</td>
                        <td><span class="badge {{ m.estado | estado:'clase' }}">{{ m.estado | estado }}</span></td>
                        <td class="text-end text-nowrap">
                          <button type="button" class="btn btn-sm btn-outline-primary me-1" (click)="editar(m)" title="Editar"><i class="bi bi-pencil"></i></button>
                          <button type="button" class="btn btn-sm btn-outline-danger" (click)="eliminar(m)" title="Eliminar"><i class="bi bi-trash"></i></button>
                        </td>
                      </tr>
                    } @empty {
                      <tr><td colspan="5"><app-estado-vacio titulo="Sin matrículas" /></td></tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        </div>
      </div>
      <div class="col-lg-4">
        <form class="card border-0 shadow-sm" [formGroup]="form" (ngSubmit)="guardar()" novalidate>
          <div class="card-body">
            <h2 class="h6 fw-bold mb-3">{{ editando() ? 'Editar matrícula' : 'Nueva matrícula' }}</h2>
            <div class="mb-3">
              <label class="form-label" for="idAlumno">Alumno *</label>
              <select id="idAlumno" class="form-select" formControlName="idAlumno">
                <option [ngValue]="0" disabled>Selecciona un alumno</option>
                @for (a of alumnos(); track a.idAlumno) { <option [ngValue]="a.idAlumno">{{ a | nombreCompleto:'apellido' }} · {{ a.dni }}</option> }
              </select>
              <app-error-campo [control]="form.controls.idAlumno" etiqueta="El alumno" />
            </div>
            <div class="mb-3">
              <label class="form-label" for="idSeccion">Sección *</label>
              <select id="idSeccion" class="form-select" formControlName="idSeccion">
                <option [ngValue]="0" disabled>Selecciona una sección</option>
                @for (s of secciones(); track s.idSeccion) {
                  <option [ngValue]="s.idSeccion" [disabled]="!s.estado">{{ s.nombreSeccion }} · {{ s.periodoAcademico }} ({{ s.totalMatriculados }}/{{ s.capacidadMaxima }})</option>
                }
              </select>
              <app-error-campo [control]="form.controls.idSeccion" etiqueta="La sección" />
            </div>
            <div class="mb-3">
              <label class="form-label" for="fechaMatricula">Fecha *</label>
              <input id="fechaMatricula" type="date" class="form-control" formControlName="fechaMatricula">
            </div>
            <div class="form-check form-switch">
              <input id="estadoMatricula" class="form-check-input" type="checkbox" formControlName="estado">
              <label class="form-check-label" for="estadoMatricula">Matrícula activa</label>
            </div>
          </div>
          <div class="card-footer bg-transparent d-flex gap-2">
            @if (editando()) { <button type="button" class="btn btn-outline-secondary" (click)="cancelar()">Cancelar</button> }
            <button type="submit" class="btn btn-primary ms-auto"><i class="bi bi-check-lg me-1"></i>{{ editando() ? 'Actualizar' : 'Matricular' }}</button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class Matriculas {
  private readonly servicio = inject(MatriculaService);
  private readonly seccionService = inject(SeccionService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly notificacion = inject(NotificacionService);

  protected readonly alumnos = toSignal(inject(AlumnoService).listar(), { initialValue: [] as Alumno[] });
  protected readonly secciones = signal<Seccion[]>([]);
  protected readonly matriculas = signal<Matricula[] | null>(null);
  protected readonly editando = signal<Matricula | null>(null);
  protected readonly filtroSeccion = signal('');

  protected readonly form = inject(FormBuilder).nonNullable.group({
    idAlumno: [0, Validators.min(1)],
    idSeccion: [0, Validators.min(1)],
    fechaMatricula: [hoy(), Validators.required],
    estado: [true]
  });

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.servicio.listar({ idSeccion: this.filtroSeccion() }).subscribe(lista => this.matriculas.set(lista));
    this.seccionService.listar().subscribe(lista => this.secciones.set(lista));
  }

  filtrar(idSeccion: string): void {
    this.filtroSeccion.set(idSeccion);
    this.cargar();
  }

  editar(m: Matricula): void {
    this.editando.set(m);
    this.form.setValue({ idAlumno: m.idAlumno, idSeccion: m.idSeccion, fechaMatricula: m.fechaMatricula.slice(0, 10), estado: !!m.estado });
  }

  cancelar(): void {
    this.editando.set(null);
    this.form.reset();
  }

  guardar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const datos = { ...v, estado: v.estado ? 1 : 0 };
    const actual = this.editando();
    (actual ? this.servicio.actualizar(actual.idMatricula, datos) : this.servicio.crear(datos)).subscribe({
      next: m => {
        this.notificacion.exito(`${m.alumno} quedó matriculado(a) en ${m.nombreSeccion}.`, 'Matrícula guardada');
        this.cancelar();
        this.cargar();
      },
      error: (e: ApiError) => this.notificacion.error(aplicarErroresApi(this.form, e), 'No se pudo matricular')
    });
  }

  async eliminar(m: Matricula): Promise<void> {
    if (!(await this.confirmacion.confirmar({ titulo: 'Eliminar matrícula', mensaje: `¿Retirar a ${m.alumno} de la sección ${m.nombreSeccion}?`, textoConfirmar: 'Sí, eliminar' }))) return;
    this.servicio.eliminar(m.idMatricula).subscribe({
      next: () => { this.notificacion.exito('Matrícula eliminada.'); this.cargar(); },
      error: (e: ApiError) => this.notificacion.error(e.mensaje)
    });
  }
}
