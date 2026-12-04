import { Pipe, PipeTransform } from '@angular/core';

/**
 * Calificación en escala vigesimal con dos decimales.
 *  {{ 17.05 | calificacion }} → 17.05
 *  {{ 9 | calificacion }}     → 09.00
 *  {{ null | calificacion }}  → —
 */
@Pipe({ name: 'calificacion' })
export class CalificacionPipe implements PipeTransform {
  transform(valor: number | null | undefined): string {
    if (valor === null || valor === undefined || Number.isNaN(Number(valor))) return '—';
    return Number(valor).toFixed(2).padStart(5, '0');
  }
}
