import { FormGroup } from '@angular/forms';
import { ApiError } from '../../core/models';

/**
 * Lleva los errores de validación de la API (detalles por campo) a los controles del formulario,
 * para que se muestren debajo de cada campo con <app-error-campo>.
 * Devuelve el mensaje general para mostrarlo en una alerta.
 */
export function aplicarErroresApi(form: FormGroup, error: ApiError): string {
  for (const detalle of error.detalles ?? []) {
    const control = form.get(detalle.campo);
    if (control) {
      control.setErrors({ api: detalle.mensaje });
      control.markAsTouched();
    }
  }
  return error.mensaje;
}
