import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { DashboardAdmin } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { DashboardService } from '../../core/services/entidades.service';
import { SHARED } from '../../shared';

@Component({
  selector: 'app-admin-dashboard',
  imports: [...SHARED, DatePipe],
  template: `
    <app-encabezado-pagina [titulo]="'Hola, ' + auth.usuario()?.nombre" subtitulo="Resumen general del sistema académico" icono="bi-speedometer2" />

    @if (datos(); as d) {
      <div class="row g-3 mb-4">
        <div class="col-sm-6 col-xl-3"><app-tarjeta-indicador titulo="Usuarios" [valor]="d.totales.usuarios" icono="bi-people" accion="Gestionar usuarios" (seleccionar)="ir('/app/admin/usuarios')" /></div>
        <div class="col-sm-6 col-xl-3"><app-tarjeta-indicador titulo="Cursos activos" [valor]="d.totales.cursos" icono="bi-journal-bookmark" color="success" accion="Gestionar cursos" (seleccionar)="ir('/app/admin/cursos')" /></div>
        <div class="col-sm-6 col-xl-3"><app-tarjeta-indicador titulo="Matrículas activas" [valor]="d.totales.matriculas" icono="bi-person-check" color="warning" accion="Ver matrículas" (seleccionar)="ir('/app/admin/matriculas')" /></div>
        <div class="col-sm-6 col-xl-3"><app-tarjeta-indicador titulo="Notas registradas" [valor]="d.totales.notas" icono="bi-clipboard-data" color="info" [detalle]="d.totales.secciones + ' secciones activas'" /></div>
      </div>

      <div class="row g-3">
        <div class="col-lg-5">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <h2 class="h6 fw-bold mb-3">Usuarios por rol</h2>
              @for (fila of d.usuariosPorRol; track fila.rol) {
                <div class="mb-3">
                  <div class="d-flex justify-content-between small mb-1">
                    <span><i class="bi {{ fila.rol | rol:'icono' }} me-1"></i>{{ fila.rol | rol }}</span>
                    <strong>{{ fila.total }}</strong>
                  </div>
                  <div class="progress" style="height: 10px" role="progressbar" [attr.aria-valuenow]="fila.total">
                    <div class="progress-bar" [class.bg-dark]="fila.rol === 'ADMIN'" [class.bg-success]="fila.rol === 'ALUMNO'"
                         [style.width.%]="(fila.total / maxRol()) * 100"></div>
                  </div>
                </div>
              }
              <h2 class="h6 fw-bold mt-4 mb-3">Ocupación de secciones</h2>
              @for (s of d.ocupacionSecciones; track s.seccion) {
                <div class="mb-3">
                  <div class="d-flex justify-content-between small mb-1">
                    <span>{{ s.seccion }}</span><span>{{ s.matriculados }} / {{ s.capacidad }}</span>
                  </div>
                  <div class="progress" style="height: 10px">
                    <div class="progress-bar bg-warning" [style.width.%]="(s.matriculados / s.capacidad) * 100"></div>
                  </div>
                </div>
              }
            </div>
          </div>
        </div>
        <div class="col-lg-7">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h2 class="h6 fw-bold mb-0">Usuarios registrados recientemente</h2>
                <a routerLink="/app/admin/usuarios/nuevo" class="btn btn-sm btn-primary"><i class="bi bi-plus-lg me-1"></i>Nuevo usuario</a>
              </div>
              <ul class="list-group list-group-flush">
                @for (u of d.usuariosRecientes; track u.idUsuario) {
                  <li class="list-group-item d-flex align-items-center gap-3 px-0">
                    <span class="avatar">{{ u.nombre + ' ' + u.apellido | iniciales }}</span>
                    <div class="flex-grow-1 min-w-0">
                      <a [routerLink]="['/app/admin/usuarios', u.idUsuario, 'editar']" class="fw-semibold text-decoration-none">{{ u | nombreCompleto }}</a>
                      <div class="small text-secondary text-truncate">{{ u.email }}</div>
                    </div>
                    <span class="badge rounded-pill {{ u.nombreRol | rol:'clase' }}">{{ u.nombreRol | rol }}</span>
                    <small class="text-secondary d-none d-md-inline">{{ u.fechaCreacion | date: 'dd/MM/yyyy' }}</small>
                  </li>
                }
              </ul>
            </div>
          </div>
        </div>
      </div>
    } @else {
      <app-cargando />
    }
  `
})
export class AdminDashboard {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly datos = toSignal(inject(DashboardService).resumen() as Observable<DashboardAdmin>);
  protected readonly maxRol = computed(() => Math.max(1, ...(this.datos()?.usuariosPorRol.map(r => r.total) ?? [1])));

  ir(ruta: string): void {
    this.router.navigateByUrl(ruta);
  }
}
