import { Pipe, PipeTransform } from '@angular/core';

type Salida = 'nombre' | 'icono' | 'clase';

const ROLES: Record<string, { nombre: string; icono: string; clase: string }> = {
  ADMIN: { nombre: 'Administrador', icono: 'bi-shield-lock', clase: 'text-bg-dark' },
  DOCENTE: { nombre: 'Docente', icono: 'bi-person-workspace', clase: 'text-bg-primary' },
  ALUMNO: { nombre: 'Estudiante', icono: 'bi-mortarboard', clase: 'text-bg-success' }
};

/**
 * Presentación de un rol.
 *  {{ 'ALUMNO' | rol }}          → Estudiante
 *  {{ 'ADMIN' | rol:'icono' }}   → bi-shield-lock
 *  [class]="rol | rol:'clase'"   → text-bg-dark
 */
@Pipe({ name: 'rol' })
export class RolPipe implements PipeTransform {
  transform(rol: string | null | undefined, salida: Salida = 'nombre'): string {
    const datos = rol ? ROLES[rol] : undefined;
    if (!datos) return salida === 'nombre' ? (rol ?? '—') : '';
    return datos[salida];
  }
}
