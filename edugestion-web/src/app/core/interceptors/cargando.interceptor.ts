import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { CargandoService } from '../services/cargando.service';

/** Activa la barra de carga global mientras haya peticiones HTTP en curso. */
export const cargandoInterceptor: HttpInterceptorFn = (req, next) => {
  const cargando = inject(CargandoService);
  cargando.iniciar();
  return next(req).pipe(finalize(() => cargando.terminar()));
};
