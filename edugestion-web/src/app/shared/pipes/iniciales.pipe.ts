import { Pipe, PipeTransform } from '@angular/core';

/** {{ 'Ana Torres Vega' | iniciales }} → AT  (para avatares) */
@Pipe({ name: 'iniciales' })
export class InicialesPipe implements PipeTransform {
  transform(nombre: string | null | undefined, maximo = 2): string {
    return (nombre ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, maximo)
      .map(p => p[0]!.toUpperCase())
      .join('');
  }
}
