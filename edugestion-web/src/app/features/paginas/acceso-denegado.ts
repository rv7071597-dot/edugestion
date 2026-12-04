import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { RolPipe } from '../../shared/pipes/rol.pipe';

/** Destino del RoleGuard cuando el rol no tiene permiso (recibe ?ruta=...). */
@Component({
  selector: 'app-acceso-denegado',
  imports: [RouterLink, RolPipe],
  template: `
    <div class="text-center py-5">
      <div class="display-1 text-warning mb-3"><i class="bi bi-shield-exclamation"></i></div>
      <h1 class="h2 fw-bold">Acceso denegado</h1>
      <p class="text-secondary mb-1">Tu rol <strong>{{ auth.rol() | rol }}</strong> no tiene permiso para entrar a:</p>
      <p><code>{{ ruta() ?? 'esa sección' }}</code></p>
      <a routerLink="/app/dashboard" class="btn btn-primary mt-2"><i class="bi bi-house me-1"></i>Ir a mi dashboard</a>
    </div>
  `
})
export class AccesoDenegado {
  protected readonly auth = inject(AuthService);
  readonly ruta = input<string>();
}
