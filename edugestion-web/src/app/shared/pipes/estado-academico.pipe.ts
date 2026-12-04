import { Pipe, PipeTransform } from '@angular/core';
import { EstadoAcademico } from '../../core/models';

const ESTADOS: Record<EstadoAcademico, { texto: string; clase: string; icono: string }> = {
  APROBADO: { texto: 'Aprobado', clase: 'text-bg-success', icono: 'bi-check-circle' },
  DESAPROBADO: { texto: 'Desaprobado', clase: 'text-bg-danger', icono: 'bi-x-circle' },
  SIN_NOTAS: { texto: 'Sin notas', clase: 'text-bg-secondary', icono: 'bi-hourglass' }
};

/**
 *  {{ alumno.estadoAcademico | estadoAcademico }}          → Aprobado
 *  [class]="estado | estadoAcademico:'clase'"              → text-bg-success
 */
@Pipe({ name: 'estadoAcademico' })
export class EstadoAcademicoPipe implements PipeTransform {
  transform(estado: EstadoAcademico | null | undefined, salida: 'texto' | 'clase' | 'icono' = 'texto'): string {
    return estado ? ESTADOS[estado][salida] : '';
  }
}
