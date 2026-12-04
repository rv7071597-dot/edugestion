import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

/** Ruta comodín (**): cualquier URL que no exista. */
@Component({
  selector: 'app-no-encontrado',
  imports: [RouterLink],
  template: `
    <div class="min-vh-100 d-grid align-content-center text-center p-4">
      <div class="display-1 fw-bold text-primary">404</div>
      <h1 class="h3 fw-bold">Página no encontrada</h1>
      <p class="text-secondary">La ruta <code>{{ url }}</code> no existe en EduGestión.</p>
      <div>
        <a [routerLink]="auth.estaAutenticado() ? '/app/dashboard' : '/login'" class="btn btn-primary">
          <i class="bi bi-arrow-left me-1"></i>{{ auth.estaAutenticado() ? 'Volver a mi dashboard' : 'Ir al inicio de sesión' }}
        </a>
      </div>
    </div>
  `
})
export class NoEncontrado {
  protected readonly auth = inject(AuthService);
  protected readonly url = inject(Router).url;
}
