import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder } from '@angular/forms';
import { debounceTime, startWith, switchMap, tap } from 'rxjs';
import { ROLES, Usuario } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmacionService } from '../../../core/services/confirmacion.service';
import { UsuarioService } from '../../../core/services/entidades.service';
import { NotificacionService } from '../../../core/services/notificacion.service';
import { SHARED } from '../../../shared';

@Component({
  selector: 'app-usuarios-lista',
  imports: [...SHARED, DatePipe],
  templateUrl: './usuarios-lista.html'
})
export class UsuariosLista {
  private readonly servicio = inject(UsuarioService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly notificacion = inject(NotificacionService);
  protected readonly auth = inject(AuthService);

  protected readonly roles = ROLES;
  protected readonly usuarios = signal<Usuario[]>([]);
  protected readonly cargando = signal(true);

  protected readonly filtros = inject(FormBuilder).nonNullable.group({ q: '', rol: '', estado: '' });

  constructor() {
    // Flujo reactivo con Observables: cada cambio en los filtros dispara un GET a la API.
    // debounceTime evita una petición por cada tecla y switchMap cancela la petición anterior.
    this.filtros.valueChanges.pipe(
      startWith(this.filtros.getRawValue()),
      debounceTime(300),
      tap(() => this.cargando.set(true)),
      switchMap(() => this.servicio.listar(this.filtros.getRawValue())),
      takeUntilDestroyed()
    ).subscribe({
      next: usuarios => {
        this.usuarios.set(usuarios);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false)
    });
  }

  async eliminar(usuario: Usuario): Promise<void> {
    const ok = await this.confirmacion.confirmar({
      titulo: 'Eliminar usuario',
      mensaje: `¿Eliminar a ${usuario.nombre} ${usuario.apellido} (${usuario.email})?`,
      detalle: usuario.nombreRol === 'ALUMNO'
        ? 'También se eliminarán sus matrículas y notas.'
        : usuario.nombreRol === 'DOCENTE' ? 'También se eliminarán sus asignaciones de cursos.' : 'Esta acción no se puede deshacer.',
      textoConfirmar: 'Sí, eliminar'
    });
    if (!ok) return;

    this.servicio.eliminar(usuario.idUsuario).subscribe({
      next: () => {
        this.usuarios.update(lista => lista.filter(u => u.idUsuario !== usuario.idUsuario));
        this.notificacion.exito('Usuario eliminado.');
      },
      error: e => this.notificacion.error(e.mensaje)
    });
  }
}
