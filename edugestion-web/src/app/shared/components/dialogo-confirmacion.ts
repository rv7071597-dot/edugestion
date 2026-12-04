import { Component, ElementRef, HostListener, effect, inject, viewChild } from '@angular/core';
import { ConfirmacionService } from '../../core/services/confirmacion.service';

/** Modal de confirmación de Bootstrap (se coloca una sola vez en app.html). */
@Component({
  selector: 'app-dialogo-confirmacion',
  template: `
    @if (servicio.dialogo(); as d) {
      <div class="modal-backdrop fade show"></div>
      <div class="modal fade show d-block" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="titulo-dialogo"
           (click)="clickFondo($event)">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content border-0 shadow-lg rounded-4">
            <div class="modal-header border-0 pb-0">
              <h5 class="modal-title fw-bold" id="titulo-dialogo">
                <i class="bi me-2 text-{{ d.tipo }}" [class.bi-exclamation-triangle]="d.tipo !== 'primary'" [class.bi-question-circle]="d.tipo === 'primary'"></i>{{ d.titulo }}
              </h5>
              <button type="button" class="btn-close" aria-label="Cerrar" (click)="servicio.responder(false)"></button>
            </div>
            <div class="modal-body">
              <p class="mb-2">{{ d.mensaje }}</p>
              @if (d.detalle) { <div class="alert alert-light border small mb-0">{{ d.detalle }}</div> }
            </div>
            <div class="modal-footer border-0 pt-0">
              <button type="button" class="btn btn-outline-secondary" (click)="servicio.responder(false)">Cancelar</button>
              <button #confirmar type="button" class="btn btn-{{ d.tipo }}" (click)="servicio.responder(true)">{{ d.textoConfirmar }}</button>
            </div>
          </div>
        </div>
      </div>
    }
  `
})
export class DialogoConfirmacion {
  protected readonly servicio = inject(ConfirmacionService);
  private readonly botonConfirmar = viewChild<ElementRef<HTMLButtonElement>>('confirmar');

  constructor() {
    effect(() => this.botonConfirmar()?.nativeElement.focus());
  }

  @HostListener('document:keydown.escape')
  cerrar(): void {
    this.servicio.responder(false);
  }

  clickFondo(evento: MouseEvent): void {
    if (evento.target === evento.currentTarget) this.servicio.responder(false);
  }
}
