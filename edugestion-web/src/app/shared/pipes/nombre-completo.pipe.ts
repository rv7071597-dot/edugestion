import { Pipe, PipeTransform } from '@angular/core';

interface ConNombre {
  nombre: string;
  apellido: string;
}

/**
 *  {{ usuario | nombreCompleto }}             → Ana Torres Vega
 *  {{ usuario | nombreCompleto:'apellido' }}  → Torres Vega, Ana
 */
@Pipe({ name: 'nombreCompleto' })
export class NombreCompletoPipe implements PipeTransform {
  transform(persona: ConNombre | null | undefined, orden: 'nombre' | 'apellido' = 'nombre'): string {
    if (!persona) return '—';
    return orden === 'apellido' ? `${persona.apellido}, ${persona.nombre}` : `${persona.nombre} ${persona.apellido}`;
  }
}
