/** Formato uniforme de error que devuelve la API y que normaliza el errorInterceptor. */
export interface ApiError {
  status: number;
  codigo: string;
  mensaje: string;
  detalles?: { campo: string; mensaje: string }[];
}
