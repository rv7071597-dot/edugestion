import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Validadores personalizados para los formularios reactivos (mismas reglas que la API). */
export class EduValidators {
  static dni(control: AbstractControl<string | null>): ValidationErrors | null {
    const v = control.value ?? '';
    return v && !/^\d{8}$/.test(v) ? { dni: true } : null;
  }

  static celular(control: AbstractControl<string | null>): ValidationErrors | null {
    const v = control.value ?? '';
    return v && !/^9\d{8}$/.test(v) ? { celular: true } : null;
  }

  static soloLetras(control: AbstractControl<string | null>): ValidationErrors | null {
    const v = (control.value ?? '').trim();
    return v && !/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' .-]+$/.test(v) ? { soloLetras: true } : null;
  }

  /** Mínimo 8 caracteres, una mayúscula y un número. */
  static passwordSegura(control: AbstractControl<string | null>): ValidationErrors | null {
    const v = control.value ?? '';
    if (!v) return null;
    return v.length >= 8 && /[A-Z]/.test(v) && /\d/.test(v) ? null : { passwordSegura: true };
  }

  static periodo(control: AbstractControl<string | null>): ValidationErrors | null {
    const v = control.value ?? '';
    return v && !/^\d{4}-(I|II|III)$/.test(v) ? { periodo: true } : null;
  }

  static fechaNoFutura(control: AbstractControl<string | null>): ValidationErrors | null {
    const v = control.value;
    if (!v) return null;
    const hoy = new Date();
    const iso = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
    return v > iso ? { fechaFutura: true } : null;
  }

  /** Validador con parámetro: la suma de ponderaciones del alumno no puede pasar de 100. */
  static ponderacionDisponible(disponible: () => number): ValidatorFn {
    return (control: AbstractControl<number | null>) => {
      const v = Number(control.value);
      if (!control.value && control.value !== 0) return null;
      return v > disponible() ? { ponderacionExcedida: { disponible: disponible() } } : null;
    };
  }
}
