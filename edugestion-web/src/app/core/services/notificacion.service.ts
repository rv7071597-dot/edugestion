import { Injectable, signal } from '@angular/core';

export type TipoNotificacion = 'success' | 'danger' | 'warning' | 'info';

export interface Notificacion {
  id: number;
  tipo: TipoNotificacion;
  titulo: string;
  mensaje: string;
}

/** Toasts de Bootstrap que se cierran solos. */
@Injectable({ providedIn: 'root' })
export class NotificacionService {
  private readonly lista = signal<Notificacion[]>([]);
  readonly notificaciones = this.lista.asReadonly();
  private siguienteId = 1;

  mostrar(tipo: TipoNotificacion, mensaje: string, titulo: string, duracionMs = 4500): void {
    const id = this.siguienteId++;
    this.lista.update(actuales => [...actuales.filter(n => n.mensaje !== mensaje), { id, tipo, titulo, mensaje }].slice(-4));
    setTimeout(() => this.cerrar(id), duracionMs);
  }

  exito(mensaje: string, titulo = 'Listo'): void {
    this.mostrar('success', mensaje, titulo);
  }

  error(mensaje: string, titulo = 'Error'): void {
    this.mostrar('danger', mensaje, titulo, 6000);
  }

  aviso(mensaje: string, titulo = 'Atención'): void {
    this.mostrar('warning', mensaje, titulo, 6000);
  }

  info(mensaje: string, titulo = 'Información'): void {
    this.mostrar('info', mensaje, titulo);
  }

  cerrar(id: number): void {
    this.lista.update(actuales => actuales.filter(n => n.id !== id));
  }
}
