import { Directive, ElementRef, HostListener, inject, input } from '@angular/core';
import { NgControl } from '@angular/forms';

/** Restringe un input a dígitos (DNI, teléfono) y limita su longitud. */
@Directive({
  selector: 'input[appSoloNumeros]',
  host: { inputmode: 'numeric', autocomplete: 'off' }
})
export class SoloNumerosDirective {
  readonly maxDigitos = input<number | null>(null);

  private readonly elemento = inject<ElementRef<HTMLInputElement>>(ElementRef);
  private readonly control = inject(NgControl, { optional: true, self: true });

  @HostListener('input')
  limpiar(): void {
    const actual = this.elemento.nativeElement.value;
    let limpio = actual.replace(/\D/g, '');
    const max = this.maxDigitos();
    if (max) limpio = limpio.slice(0, max);
    if (limpio !== actual) {
      this.elemento.nativeElement.value = limpio;
      this.control?.control?.setValue(limpio);
    }
  }
}
