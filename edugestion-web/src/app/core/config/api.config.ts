import { InjectionToken } from '@angular/core';

/** URL base de la API REST. Se puede cambiar en app.config.ts sin tocar los servicios. */
export const API_URL = new InjectionToken<string>('API_URL', {
  providedIn: 'root',
  factory: () => 'http://localhost:3000/api'
});

/** Clave del localStorage donde se guarda la sesión (token + usuario). */
export const CLAVE_SESION = 'edugestion_sesion';
