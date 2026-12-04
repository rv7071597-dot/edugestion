import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiError, Curso, Seccion } from '../../../core/models';
import { CursoService, SeccionService } from '../../../core/services/entidades.service';
import { NotificacionService } from '../../../core/services/notificacion.service';
import { SHARED } from '../../../shared';
import { aplicarErroresApi } from '../../../shared/utils/errores-formulario';

/** /app/admin/cursos/nuevo  ·  /app/admin/cursos/:id/editar */
@Component({
  selector: 'app-curso-form',
  imports: [...SHARED],
  template: `
    <app-encabezado-pagina [titulo]="esEdicion() ? 'Editar curso' : 'Nuevo curso'" icono="bi-journal-plus"
                           [migas]="[{ texto: 'Inicio', ruta: '/app/dashboard' }, { texto: 'Cursos', ruta: '/app/admin/cursos' }, { texto: esEdicion() ? 'Editar' : 'Nuevo' }]" />
    <form class="card border-0 shadow-sm" style="max-width: 760px" [formGroup]="form" (ngSubmit)="guardar()" novalidate>
      <div class="card-body p-4">
        @if (error()) { <div class="alert alert-danger py-2">{{ error() }}</div> }
        <div class="row g-3">
          <div class="col-md-8">
            <label class="form-label" for="nombre">Nombre del curso *</label>
            <input id="nombre" class="form-control" formControlName="nombre">
            <app-error-campo [control]="form.controls.nombre" etiqueta="El nombre" />
          </div>
          <div class="col-md-4">
            <label class="form-label" for="idSeccion">Sección *</label>
            <select id="idSeccion" class="form-select" formControlName="idSeccion">
              <option [ngValue]="0" disabled>Selecciona</option>
              @for (s of secciones(); track s.idSeccion) { <option [ngValue]="s.idSeccion">{{ s.nombreSeccion }} · {{ s.periodoAcademico }}</option> }
            </select>
            <app-error-campo [control]="form.controls.idSeccion" etiqueta="La sección" />
          </div>
          <div class="col-12">
            <label class="form-label" for="descripcion">Descripción</label>
            <textarea id="descripcion" rows="3" class="form-control" formControlName="descripcion"></textarea>
            <app-error-campo [control]="form.controls.descripcion" etiqueta="La descripción" />
          </div>
          <div class="col-12">
            <div class="form-check form-switch">
              <input id="estado" class="form-check-input" type="checkbox" formControlName="estado">
              <label class="form-check-label" for="estado">Curso activo (visible para los alumnos)</label>
            </div>
          </div>
        </div>
      </div>
      <div class="card-footer bg-transparent d-flex justify-content-end gap-2 p-3">
        <a routerLink="/app/admin/cursos" class="btn btn-outline-secondary">Cancelar</a>
        <button type="submit" class="btn btn-primary" [disabled]="guardando()"><i class="bi bi-check-lg me-1"></i>Guardar</button>
      </div>
    </form>
  `
})
export class CursoForm implements OnInit {
  readonly id = input<string>();
  private readonly servicio = inject(CursoService);
  private readonly router = inject(Router);
  private readonly notificacion = inject(NotificacionService);

  protected readonly secciones = toSignal(inject(SeccionService).listar(), { initialValue: [] as Seccion[] });
  protected readonly esEdicion = computed(() => !!this.id());
  protected readonly guardando = signal(false);
  protected readonly error = signal('');

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(150)]],
    idSeccion: [0, [Validators.required, Validators.min(1)]],
    descripcion: ['', Validators.maxLength(1000)],
    estado: [true]
  });

  ngOnInit(): void {
    if (this.id()) {
      this.servicio.obtener(Number(this.id())).subscribe(c =>
        this.form.patchValue({ ...c, descripcion: c.descripcion ?? '', estado: !!c.estado })
      );
    }
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const datos: Partial<Curso> = { ...v, estado: v.estado ? 1 : 0 };
    this.guardando.set(true);
    const peticion = this.esEdicion() ? this.servicio.actualizar(Number(this.id()), datos) : this.servicio.crear(datos);
    peticion.subscribe({
      next: c => {
        this.notificacion.exito(`"${c.nombre}" guardado.`, 'Curso guardado');
        this.router.navigate(['/app/admin/cursos', c.idCurso]);
      },
      error: (e: ApiError) => {
        this.guardando.set(false);
        this.error.set(aplicarErroresApi(this.form, e));
      }
    });
  }
}
