import { ChangeDetectorRef, Component, DestroyRef, Input, inject } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { Subscription } from 'rxjs';

/** Muestra el primer error de un control reactivo cuando el usuario ya interactuó con él. */
@Component({
  selector: 'app-error-campo',
  template: `@if (mensaje) { <div class="invalid-feedback d-block">{{ mensaje }}</div> }`
})
export class ErrorCampo {
  private readonly cdr = inject(ChangeDetectorRef);
  private suscripcion?: Subscription;
  private _control: AbstractControl | null = null;

  @Input() etiqueta = 'Este campo';

  /** Se escucha `control.events` porque los componentes son OnPush. */
  @Input({ required: true })
  set control(control: AbstractControl | null) {
    this._control = control;
    this.suscripcion?.unsubscribe();
    this.suscripcion = control?.events.subscribe(() => this.cdr.markForCheck());
  }

  constructor() {
    inject(DestroyRef).onDestroy(() => this.suscripcion?.unsubscribe());
  }

  get mensaje(): string | null {
    const c = this._control;
    if (!c?.errors || !(c.touched || c.dirty)) return null;
    const [clave, detalle] = Object.entries(c.errors)[0];
    const e = this.etiqueta;
    const genero = /^La |^Las /.test(e) ? 'obligatoria' : 'obligatorio';
    const mensajes: Record<string, string> = {
      required: `${e} es ${genero}.`,
      minlength: `${e} debe tener al menos ${detalle?.requiredLength} caracteres.`,
      maxlength: `${e} admite como máximo ${detalle?.requiredLength} caracteres.`,
      min: `${e} debe ser mayor o igual a ${detalle?.min}.`,
      max: `${e} debe ser menor o igual a ${detalle?.max}.`,
      email: 'Ingresa un correo válido.',
      dni: 'Debe tener exactamente 8 dígitos.',
      celular: 'Debe tener 9 dígitos y empezar con 9.',
      soloLetras: `${e} solo admite letras.`,
      passwordSegura: 'Mínimo 8 caracteres, con al menos una mayúscula y un número.',
      periodo: 'Usa el formato 2026-I o 2026-II.',
      fechaFutura: 'La fecha no puede ser posterior a hoy.',
      ponderacionExcedida: `Solo quedan ${detalle?.disponible} % de ponderación disponibles.`,
      api: detalle
    };
    return mensajes[clave] ?? `${e} no es válido.`;
  }
}
