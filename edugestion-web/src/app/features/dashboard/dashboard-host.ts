import { NgComponentOutlet } from '@angular/common';
import { Component, Type, inject, signal } from '@angular/core';
import { NombreRol } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { Cargando } from '../../shared/components/cargando';

/**
 * CARGA DINÁMICA DE COMPONENTES SEGÚN EL TIPO DE USUARIO.
 * La ruta /app/dashboard es la misma para todos, pero según el rol del token
 * se descarga (import dinámico) y se renderiza un componente distinto.
 * El código de los otros dashboards nunca llega al navegador del usuario.
 */
const DASHBOARDS: Record<NombreRol, () => Promise<Type<unknown>>> = {
  ADMIN: () => import('./admin-dashboard').then(m => m.AdminDashboard),
  DOCENTE: () => import('./docente-dashboard').then(m => m.DocenteDashboard),
  ALUMNO: () => import('./alumno-dashboard').then(m => m.AlumnoDashboard)
};

@Component({
  selector: 'app-dashboard-host',
  imports: [NgComponentOutlet, Cargando],
  template: `
    @if (componente(); as c) {
      <ng-container *ngComponentOutlet="c" />
    } @else {
      <app-cargando texto="Preparando tu panel..." />
    }
  `
})
export class DashboardHost {
  protected readonly componente = signal<Type<unknown> | null>(null);

  constructor() {
    const rol = inject(AuthService).rol();
    if (rol) {
      DASHBOARDS[rol]().then(c => this.componente.set(c));
    }
  }
}
