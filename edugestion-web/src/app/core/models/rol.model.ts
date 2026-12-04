/** Roles del sistema (coinciden con la tabla `rol`). */
export type NombreRol = 'ADMIN' | 'DOCENTE' | 'ALUMNO';

export const ROLES: readonly NombreRol[] = ['ADMIN', 'DOCENTE', 'ALUMNO'];

export interface Rol {
  idRol: number;
  nombreRol: NombreRol;
  descripcion: string | null;
  totalUsuarios?: number;
}
