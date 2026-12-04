import { Directive, computed, input } from '@angular/core';

/** Nota mínima aprobatoria (escala vigesimal). */
export const NOTA_MINIMA = 13;

/**
 * Colorea una calificación según el resultado:
 *   ≥ 13 verde · 11–12.99 ámbar (en riesgo) · < 11 rojo · sin nota gris
 *   <span [appNotaColor]="alumno.promedio">{{ alumno.promedio | calificacion }}</span>
 */
@Directive({
  selector: '[appNotaColor]',
  host: {
    '[class.nota]': 'true',
    '[class.nota-aprobada]': "nivel() === 'aprobada'",
    '[class.nota-riesgo]': "nivel() === 'riesgo'",
    '[class.nota-desaprobada]': "nivel() === 'desaprobada'",
    '[class.nota-vacia]': "nivel() === 'vacia'",
    '[attr.title]': 'titulo()'
  }
})
export class NotaColorDirective {
  readonly valor = input<number | null | undefined>(null, { alias: 'appNotaColor' });
  readonly minima = input(NOTA_MINIMA);

  readonly nivel = computed(() => {
    const nota = this.valor();
    if (nota === null || nota === undefined) return 'vacia';
    if (nota >= this.minima()) return 'aprobada';
    if (nota >= this.minima() - 2) return 'riesgo';
    return 'desaprobada';
  });

  readonly titulo = computed(() => ({
    aprobada: 'Aprobado',
    riesgo: 'En riesgo: cerca de la nota mínima',
    desaprobada: 'Desaprobado',
    vacia: 'Sin calificación'
  })[this.nivel()]);
}
