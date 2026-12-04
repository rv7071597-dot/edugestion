import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiError, Rol, UsuarioForm as DatosUsuario } from '../../../core/models';
import { RolService, UsuarioService } from '../../../core/services/entidades.service';
import { NotificacionService } from '../../../core/services/notificacion.service';
import { EduValidators, SHARED } from '../../../shared';
import { aplicarErroresApi } from '../../../shared/utils/errores-formulario';

/**
 * Formulario de usuario. Ruta parametrizada:
 *   /app/admin/usuarios/nuevo          → crear  (id = undefined)
 *   /app/admin/usuarios/:id/editar     → editar (id llega como input por withComponentInputBinding)
 */
@Component({
  selector: 'app-usuario-form',
  imports: [...SHARED],
  templateUrl: './usuario-form.html'
})
export class UsuarioForm implements OnInit {
  readonly id = input<string>();

  private readonly fb = inject(FormBuilder);
  private readonly servicio = inject(UsuarioService);
  private readonly router = inject(Router);
  private readonly notificacion = inject(NotificacionService);

  protected readonly roles = toSignal(inject(RolService).listar(), { initialValue: [] as Rol[] });
  protected readonly esEdicion = computed(() => !!this.id());
  protected readonly guardando = signal(false);
  protected readonly cargando = signal(false);
  protected readonly error = signal('');

  protected readonly form = this.fb.nonNullable.group({
    dni: ['', [Validators.required, EduValidators.dni]],
    nombre: ['', [Validators.required, Validators.minLength(2), EduValidators.soloLetras]],
    apellido: ['', [Validators.required, Validators.minLength(2), EduValidators.soloLetras]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [EduValidators.passwordSegura]],
    idRol: [0, [Validators.required, Validators.min(1)]],
    estado: [1],
    telefono: ['', EduValidators.celular],
    especialidad: [''],
    gradoAcademico: [''],
    dniApoderado: ['', EduValidators.dni],
    fechaNacimiento: ['', EduValidators.fechaNoFutura]
  });

  protected readonly c = this.form.controls;
  private readonly idRolSeleccionado = toSignal(this.c.idRol.valueChanges, { initialValue: 0 });

  /** Nombre del rol elegido: decide qué campos de perfil se muestran. */
  protected readonly rolSeleccionado = computed(() =>
    this.roles().find(r => r.idRol === Number(this.idRolSeleccionado()))?.nombreRol ?? null
  );

  ngOnInit(): void {
    const id = Number(this.id());
    if (!id) {
      this.c.password.addValidators(Validators.required);
      return;
    }
    this.c.idRol.disable(); // el rol no se cambia al editar
    this.cargando.set(true);
    this.servicio.obtener(id).subscribe({
      next: u => {
        this.form.patchValue({
          ...u,
          telefono: u.telefono ?? '',
          especialidad: u.especialidad ?? '',
          gradoAcademico: u.gradoAcademico ?? '',
          dniApoderado: u.dniApoderado ?? '',
          fechaNacimiento: u.fechaNacimiento?.slice(0, 10) ?? ''
        });
        this.cargando.set(false);
      },
      error: () => this.router.navigate(['/app/admin/usuarios'])
    });
  }

  guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Revisa los campos marcados.');
      return;
    }
    const valores = this.form.getRawValue();
    const datos: DatosUsuario = { ...valores, idRol: Number(valores.idRol), estado: Number(valores.estado) };
    if (!datos.password) delete datos.password;
    // Solo se envían los campos del perfil que corresponden al rol
    if (this.rolSeleccionado() !== 'DOCENTE') { delete datos.especialidad; delete datos.gradoAcademico; }
    if (this.rolSeleccionado() !== 'ALUMNO') { delete datos.dniApoderado; delete datos.fechaNacimiento; }
    if (this.rolSeleccionado() === 'ADMIN') delete datos.telefono;
    for (const clave of ['telefono', 'dniApoderado', 'fechaNacimiento', 'especialidad', 'gradoAcademico'] as const) {
      if (datos[clave] === '') datos[clave] = null;
    }

    this.guardando.set(true);
    this.error.set('');
    const peticion = this.esEdicion()
      ? this.servicio.actualizar(Number(this.id()), datos)
      : this.servicio.crear(datos);

    peticion.subscribe({
      next: u => {
        this.notificacion.exito(`${u.nombre} ${u.apellido} se ${this.esEdicion() ? 'actualizó' : 'registró'} correctamente.`, 'Usuario guardado');
        this.router.navigate(['/app/admin/usuarios']);
      },
      error: (e: ApiError) => {
        this.guardando.set(false);
        this.error.set(aplicarErroresApi(this.form, e));
      }
    });
  }
}
