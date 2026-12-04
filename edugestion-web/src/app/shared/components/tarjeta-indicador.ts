import { Component, EventEmitter, Input, Output } from '@angular/core';

/**
 * Tarjeta de indicador (dashboards). Usa @Input/@Output clásicos.
 *   <app-tarjeta-indicador titulo="Cursos" [valor]="6" icono="bi-book" color="primary"
 *                          accion="Ver cursos" (seleccionar)="ir('/cursos')" />
 */
@Component({
  selector: 'app-tarjeta-indicador',
  template: `
    <div class="card h-100 border-0 shadow-sm tarjeta">
      <div class="card-body d-flex align-items-center gap-3">
        <span class="icono bg-{{ color }}-subtle text-{{ color }}-emphasis"><i class="bi {{ icono }}"></i></span>
        <div class="flex-grow-1">
          <div class="text-secondary small fw-semibold">{{ titulo }}</div>
          <div class="fs-3 fw-bold lh-sm">{{ valor }}</div>
          @if (detalle) { <div class="small text-secondary">{{ detalle }}</div> }
        </div>
      </div>
      @if (accion) {
        <button type="button" class="card-footer bg-transparent border-0 text-start small fw-semibold text-{{ color }}"
                (click)="seleccionar.emit()">
          {{ accion }} <i class="bi bi-arrow-right"></i>
        </button>
      }
    </div>
  `,
  styles: `
    .icono { display: grid; place-items: center; width: 52px; height: 52px; border-radius: 14px; font-size: 1.5rem; flex-shrink: 0; }
    .tarjeta { border-radius: 16px; }
    .card-footer:hover { text-decoration: underline; }
  `
})
export class TarjetaIndicador {
  @Input({ required: true }) titulo = '';
  @Input() valor: string | number | null = 0;
  @Input() icono = 'bi-circle';
  @Input() color: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'secondary' = 'primary';
  @Input() detalle = '';
  @Input() accion = '';
  @Output() seleccionar = new EventEmitter<void>();
}
