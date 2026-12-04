import { Component, inject, signal } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ApiError, Seccion } from '../../../core/models';
import { ConfirmacionService } from '../../../core/services/confirmacion.service';
import { SeccionService } from '../../../core/services/entidades.service';
import { NotificacionService } from '../../../core/services/notificacion.service';
import { EduValidators, SHARED } from '../../../shared';
import { aplicarErroresApi } from '../../../shared/utils/errores-formulario';

@Component({
  selector: 'app-secciones',
  imports: [...SHARED],
  template: `
    <app-encabezado-pagina titulo="Secciones" subtitulo="Grupos por periodo académico y su capacidad" icono="bi-grid-3x3-gap"
                           [migas]="[{ texto: 'Inicio', ruta: '/app/dashboard' }, { texto: 'Administración' }, { texto: 'Secciones' }]" />
    <div class="row g-3">
      <div class="col-lg-8">
        <div class="card border-0 shadow-sm">
          <div class="card-body">
            @if (secciones() === null) { <app-cargando /> } @else {
              <div class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                  <thead><tr><th>Sección</th><th>Periodo</th><th>Ocupación</th><th class="text-center">Cursos</th><th>Estado</th><th class="text-end">Acciones</th></tr></thead>
                  <tbody>
                    @for (s of secciones(); track s.idSeccion) {
                      <tr [class.table-primary]="editando()?.idSeccion === s.idSeccion">
                        <td class="fw-semibold">{{ s.nombreSeccion }}</td>
                        <td>{{ s.periodoAcademico }}</td>
                        <td style="min-width: 150px">
                          <div class="small mb-1">{{ s.totalMatriculados }} / {{ s.capacidadMaxima }}</div>
                          <div class="progress" style="height: 6px"><div class="progress-bar bg-warning" [style.width.%]="(s.totalMatriculados ?? 0) / s.capacidadMaxima * 100"></div></div>
                        </td>
                        <td class="text-center">{{ s.totalCursos }}</td>
                        <td><span class="badge {{ s.estado | estado:'clase' }}">{{ s.estado | estado }}</span></td>
                        <td class="text-end text-nowrap">
                          <button type="button" class="btn btn-sm btn-outline-primary me-1" (click)="editar(s)" title="Editar"><i class="bi bi-pencil"></i></button>
                          <button type="button" class="btn btn-sm btn-outline-danger" (click)="eliminar(s)" title="Eliminar"><i class="bi bi-trash"></i></button>
                        </td>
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
        <form class="card border-0 shadow-sm" [formGroup]="form" (ngSubmit)="guardar()" novalidate>
          <div class="card-body">
            <h2 class="h6 fw-bold mb-3">{{ editando() ? 'Editar sección' : 'Nueva sección' }}</h2>
            <div class="mb-3">
              <label class="form-label" for="nombreSeccion">Nombre *</label>
              <input id="nombreSeccion" class="form-control" formControlName="nombreSeccion" placeholder="DSI-3A">
              <app-error-campo [control]="form.controls.nombreSeccion" etiqueta="El nombre" />
            </div>
            <div class="mb-3">
              <label class="form-label" for="periodoAcademico">Periodo académico *</label>
              <input id="periodoAcademico" class="form-control" formControlName="periodoAcademico" placeholder="2026-II">
              <app-error-campo [control]="form.controls.periodoAcademico" etiqueta="El periodo" />
            </div>
            <div class="mb-3">
              <label class="form-label" for="capacidadMaxima">Capacidad máxima *</label>
              <input id="capacidadMaxima" type="number" class="form-control" formControlName="capacidadMaxima" min="1" max="100">
              <app-error-campo [control]="form.controls.capacidadMaxima" etiqueta="La capacidad" />
            </div>
            <div class="form-check form-switch">
              <input id="estadoSeccion" class="form-check-input" type="checkbox" formControlName="estado">
              <label class="form-check-label" for="estadoSeccion">Sección activa</label>
            </div>
          </div>
          <div class="card-footer bg-transparent d-flex gap-2">
            @if (editando()) { <button type="button" class="btn btn-outline-secondary" (click)="cancelar()">Cancelar</button> }
            <button type="submit" class="btn btn-primary ms-auto"><i class="bi bi-check-lg me-1"></i>{{ editando() ? 'Actualizar' : 'Registrar' }}</button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class Secciones {
  private readonly servicio = inject(SeccionService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly notificacion = inject(NotificacionService);

  protected readonly secciones = signal<Seccion[] | null>(null);
  protected readonly editando = signal<Seccion | null>(null);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    nombreSeccion: ['', [Validators.required, Validators.maxLength(50)]],
    periodoAcademico: ['2026-II', [Validators.required, EduValidators.periodo]],
    capacidadMaxima: [30, [Validators.required, Validators.min(1), Validators.max(100)]],
    estado: [true]
  });

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.servicio.listar().subscribe(lista => this.secciones.set(lista));
  }

  editar(s: Seccion): void {
    this.editando.set(s);
    this.form.setValue({ nombreSeccion: s.nombreSeccion, periodoAcademico: s.periodoAcademico, capacidadMaxima: s.capacidadMaxima, estado: !!s.estado });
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
    (actual ? this.servicio.actualizar(actual.idSeccion, datos) : this.servicio.crear(datos)).subscribe({
      next: s => {
        this.notificacion.exito(`Sección ${s.nombreSeccion} ${actual ? 'actualizada' : 'registrada'}.`);
        this.cancelar();
        this.cargar();
      },
      error: (e: ApiError) => this.notificacion.error(aplicarErroresApi(this.form, e))
    });
  }

  async eliminar(s: Seccion): Promise<void> {
    if (!(await this.confirmacion.confirmar({ titulo: 'Eliminar sección', mensaje: `¿Eliminar la sección ${s.nombreSeccion} (${s.periodoAcademico})?`, textoConfirmar: 'Sí, eliminar' }))) return;
    this.servicio.eliminar(s.idSeccion).subscribe({
      next: () => { this.notificacion.exito('Sección eliminada.'); this.cargar(); },
      error: (e: ApiError) => this.notificacion.error(e.mensaje)
    });
  }
}
