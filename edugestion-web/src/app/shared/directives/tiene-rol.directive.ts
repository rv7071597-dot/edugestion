import { Directive, TemplateRef, ViewContainerRef, effect, inject, input } from '@angular/core';
import { NombreRol } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';

/**
 * Directiva ESTRUCTURAL: muestra el contenido solo si el usuario tiene alguno de los roles.
 *   <a *appTieneRol="['ADMIN']" routerLink="/app/admin/usuarios">Usuarios</a>
 * Reacciona sola a cambios de sesión porque lee la signal `rol` del AuthService.
 */
@Directive({ selector: '[appTieneRol]' })
export class TieneRolDirective {
  readonly roles = input.required<NombreRol[]>({ alias: 'appTieneRol' });

  private readonly auth = inject(AuthService);
  private readonly plantilla = inject(TemplateRef<unknown>);
  private readonly contenedor = inject(ViewContainerRef);
  private visible = false;

  constructor() {
    effect(() => {
      const rol = this.auth.rol();
      const permitido = !!rol && this.roles().includes(rol);

      if (permitido && !this.visible) {
        this.contenedor.createEmbeddedView(this.plantilla);
        this.visible = true;
      } else if (!permitido && this.visible) {
        this.contenedor.clear();
        this.visible = false;
      }
    });
  }
}
