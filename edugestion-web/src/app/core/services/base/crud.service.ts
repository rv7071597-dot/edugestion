import { HttpClient, HttpParams } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../config/api.config';

/** Parámetros de consulta admitidos por los listados (?rol=ADMIN&q=ana). */
export type Filtros = Record<string, string | number | boolean | null | undefined>;

/**
 * Servicio CRUD genérico (POO: clase abstracta + genéricos).
 * Centraliza la lógica HTTP: cada servicio de entidad hereda de esta clase y
 * solo indica su recurso ('cursos', 'usuarios', ...). Todas las operaciones
 * devuelven Observables; el token y los errores los manejan los interceptores.
 *
 *   T     → modelo que devuelve la API
 *   TForm → datos que se envían al crear/editar
 */
export abstract class CrudService<T, TForm = Partial<T>> {
  protected readonly http = inject(HttpClient);
  protected readonly apiUrl = inject(API_URL);

  /** Nombre del recurso REST, por ejemplo 'cursos' → /api/cursos */
  protected abstract readonly recurso: string;

  protected get url(): string {
    return `${this.apiUrl}/${this.recurso}`;
  }

  /** Convierte un objeto de filtros en HttpParams, omitiendo los vacíos. */
  protected params(filtros: Filtros = {}): HttpParams {
    let params = new HttpParams();
    for (const [clave, valor] of Object.entries(filtros)) {
      if (valor !== undefined && valor !== null && valor !== '') {
        params = params.set(clave, String(valor));
      }
    }
    return params;
  }

  /** GET /recurso */
  listar(filtros?: Filtros): Observable<T[]> {
    return this.http.get<T[]>(this.url, { params: this.params(filtros) });
  }

  /** GET /recurso/:id */
  obtener(id: number): Observable<T> {
    return this.http.get<T>(`${this.url}/${id}`);
  }

  /** POST /recurso */
  crear(datos: TForm): Observable<T> {
    return this.http.post<T>(this.url, datos);
  }

  /** PUT /recurso/:id */
  actualizar(id: number, datos: Partial<TForm>): Observable<T> {
    return this.http.put<T>(`${this.url}/${id}`, datos);
  }

  /** DELETE /recurso/:id */
  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
