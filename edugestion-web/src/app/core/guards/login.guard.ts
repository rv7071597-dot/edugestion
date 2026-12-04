import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * LoginGuard: si el usuario YA inició sesión, no tiene sentido mostrarle el login;
 * se le redirige automáticamente a su dashboard.
 */
export const loginGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.estaAutenticado() ? inject(Router).parseUrl(auth.rutaInicio()) : true;
};
