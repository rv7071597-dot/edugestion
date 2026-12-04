import { Pipe, PipeTransform } from '@angular/core';

/**
 * Columna estado TINYINT(1) → texto o clase de badge.
 *  {{ 1 | estado }}           → Activo
 *  [class]="0 | estado:'clase'" → text-bg-secondary
 */
@Pipe({ name: 'estado' })
export class EstadoPipe implements PipeTransform {
  transform(valor: number | boolean | null | undefined, salida: 'texto' | 'clase' = 'texto'): string {
    const activo = Number(valor) === 1;
    if (salida === 'clase') return activo ? 'text-bg-success' : 'text-bg-secondary';
    return activo ? 'Activo' : 'Inactivo';
  }
}
