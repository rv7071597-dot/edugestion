import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_URL } from '../config/api.config';
import { AuthService } from '../services/auth.service';

/**
 * Inserta automáticamente el token JWT en cada petición a la API:
 *   Authorization: Bearer <token>
 * No lo agrega al login ni a peticiones a otros dominios.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const apiUrl = inject(API_URL);

  const esApi = req.url.startsWith(apiUrl);
  const esLogin = req.url.endsWith('/auth/login');
  const token = auth.token();

  if (!esApi || esLogin || !token) {
    return next(req);
  }

  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
