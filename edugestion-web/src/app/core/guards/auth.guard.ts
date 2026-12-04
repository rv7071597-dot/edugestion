import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Redirección común al login cuando no hay token vigente.
 * Si había una sesión guardada pero el token venció, la cierra y agrega ?motivo=expirada.
 * La usan el AuthGuard y el RoleGuard.
 */
export function redirigirALogin(url: string): UrlTree {
  const auth = inject(AuthService);
  const router = inject(Router);
  const vencida = auth.sesionVencida();

  if (vencida) auth.cerrarSesion('expirada', url, false);

  return router.createUrlTree(['/login'], {
    queryParams: { returnUrl: url, ...(vencida ? { motivo: 'expirada' } : {}) }
  });
}

/**
 * AuthGuard: solo deja pasar si hay un token JWT vigente.
 * Si no hay sesión (o el token venció) redirige a /login guardando la URL pedida en returnUrl.
 */
export const authGuard: CanActivateFn = (_route, state) =>
  inject(AuthService).estaAutenticado() ? true : redirigirALogin(state.url);

/** El mismo control para cada ruta hija (navegación interna del layout privado). */
export const authChildGuard: CanActivateChildFn = (route, state) => authGuard(route, state);
