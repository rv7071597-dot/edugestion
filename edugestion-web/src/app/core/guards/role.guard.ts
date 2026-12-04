import { inject } from '@angular/core';
import { CanActivateFn, CanMatchFn, Route, Router } from '@angular/router';
import { NombreRol } from '../models';
import { AuthService } from '../services/auth.service';
import { NotificacionService } from '../services/notificacion.service';
import { redirigirALogin } from './auth.guard';

/**
 * RoleGuard: controla el acceso según el rol del usuario.
 * Los roles permitidos se declaran en la ruta:  data: { roles: ['ADMIN'] }
 *
 * Se usa como canMatch en los módulos lazy: si el rol no corresponde,
 * el módulo NI SIQUIERA SE DESCARGA y se redirige a /app/acceso-denegado.
 */
function verificarRol(roles: NombreRol[] | undefined, url: string) {
  const auth = inject(AuthService);
  const router = inject(Router);
  const notificacion = inject(NotificacionService);

  if (!auth.estaAutenticado()) {
    return redirigirALogin(url);
  }
  if (!roles?.length || auth.tieneRol(...roles)) {
    return true;
  }

  notificacion.aviso(`Tu rol (${auth.rol()}) no tiene acceso a esa sección.`, 'Acceso denegado');
  return router.createUrlTree(['/app/acceso-denegado'], { queryParams: { ruta: url } });
}

export const roleMatchGuard: CanMatchFn = (route: Route, segmentos) => {
  const navegacion = inject(Router).currentNavigation();
  const url = navegacion?.extractedUrl.toString() ?? '/app/' + segmentos.map(s => s.path).join('/');
  return verificarRol(route.data?.['roles'], url);
};

export const roleGuard: CanActivateFn = (route, state) => verificarRol(route.data?.['roles'], state.url);
