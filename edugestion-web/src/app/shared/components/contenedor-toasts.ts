import { Component, inject } from '@angular/core';
import { NotificacionService } from '../../core/services/notificacion.service';

/** Toasts de Bootstrap en la esquina inferior derecha. */
@Component({
  selector: 'app-contenedor-toasts',
  template: `
    <div class="toast-container position-fixed bottom-0 end-0 p-3" aria-live="polite">
      @for (n of servicio.notificaciones(); track n.id) {
        <div class="toast show border-0 shadow" role="status">
          <div class="toast-header text-white bg-{{ n.tipo }}">
            <i class="bi me-2"
               [class.bi-check-circle-fill]="n.tipo === 'success'"
               [class.bi-x-octagon-fill]="n.tipo === 'danger'"
               [class.bi-exclamation-triangle-fill]="n.tipo === 'warning'"
               [class.bi-info-circle-fill]="n.tipo === 'info'"></i>
            <strong class="me-auto">{{ n.titulo }}</strong>
            <button type="button" class="btn-close btn-close-white" aria-label="Cerrar" (click)="servicio.cerrar(n.id)"></button>
          </div>
          <div class="toast-body">{{ n.mensaje }}</div>
        </div>
      }
    </div>
  `,
  styles: `.toast { animation: entrar .2s ease-out; } @keyframes entrar { from { opacity: 0; transform: translateY(10px); } }`
})
export class ContenedorToasts {
  protected readonly servicio = inject(NotificacionService);
}
