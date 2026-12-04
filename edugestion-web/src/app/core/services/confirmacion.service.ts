import { Injectable, signal } from '@angular/core';

export interface OpcionesConfirmacion {
  titulo: string;
  mensaje: string;
  detalle?: string;
  textoConfirmar?: string;
  tipo?: 'danger' | 'warning' | 'primary';
}

interface DialogoActivo extends OpcionesConfirmacion {
  resolver: (respuesta: boolean) => void;
}

/** Modal de confirmación de Bootstrap que devuelve Promise<boolean>. */
@Injectable({ providedIn: 'root' })
export class ConfirmacionService {
  private readonly activo = signal<DialogoActivo | null>(null);
  readonly dialogo = this.activo.asReadonly();

  confirmar(opciones: OpcionesConfirmacion): Promise<boolean> {
    this.responder(false);
    return new Promise(resolver => this.activo.set({ textoConfirmar: 'Confirmar', tipo: 'danger', ...opciones, resolver }));
  }

  responder(respuesta: boolean): void {
    const dialogo = this.activo();
    if (dialogo) {
      this.activo.set(null);
      dialogo.resolver(respuesta);
    }
  }
}
