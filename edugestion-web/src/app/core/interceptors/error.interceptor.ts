import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { ApiError } from '../models';
import { AuthService } from '../services/auth.service';
import { NotificacionService } from '../services/notificacion.service';

/**
 * Manejo global de errores HTTP:
 *  - 401 → token vencido o inválido: cierra la sesión y vuelve al login (con returnUrl)
 *  - 403 → acceso denegado por rol: muestra un aviso
 *  - 0   → la API no responde
 *  - 5xx → error del servidor
 * Además convierte cualquier error en un ApiError uniforme para los componentes.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const notificacion = inject(NotificacionService);

  return next(req).pipe(
    catchError((respuesta: HttpErrorResponse) => {
      const error: ApiError = {
        status: respuesta.status,
        codigo: respuesta.error?.codigo ?? 'ERROR_HTTP',
        mensaje: respuesta.error?.mensaje ?? respuesta.message,
        detalles: respuesta.error?.detalles
      };

      const esLogin = req.url.endsWith('/auth/login');

      if (respuesta.status === 401 && !esLogin) {
        auth.cerrarSesion(error.codigo === 'TOKEN_EXPIRADO' ? 'expirada' : 'invalida', router.url);
      } else if (respuesta.status === 403 && !esLogin) {
        notificacion.aviso(error.mensaje, 'Acceso denegado');
      } else if (respuesta.status === 0) {
        error.codigo = 'SIN_CONEXION';
        error.mensaje = 'No se pudo conectar con la API. Verifica que esté encendida en http://localhost:3000.';
        notificacion.error(error.mensaje, 'Sin conexión');
      } else if (respuesta.status >= 500) {
        notificacion.error(error.mensaje || 'Ocurrió un error en el servidor.', `Error ${respuesta.status}`);
      }

      return throwError(() => error);
    })
  );
};
