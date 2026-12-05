import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { DashboardDocente } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { DashboardService } from '../../core/services/entidades.service';
import { SHARED } from '../../shared';

@Component({
  selector: 'app-docente-dashboard',
  imports: [...SHARED],
  template: `
    <app-encabezado-pagina [titulo]="'Hola, ' + auth.usuario()?.nombre" subtitulo="Tus cursos y el avance de las evaluaciones" icono="bi-person-workspace" />

    @if (datos(); as d) {
      <div class="row g-3 mb-4">
        <div class="col-md-4"><app-tarjeta-indicador titulo="Cursos asignados" [valor]="d.totales.cursos" icono="bi-journal-bookmark" accion="Ver mis cursos" (seleccionar)="ir('/app/docente/cursos')" /></div>
        <div class="col-md-4"><app-tarjeta-indicador titulo="Alumnos a cargo" [valor]="d.totales.alumnos" icono="bi-people" color="success" accion="Ver mis alumnos" (seleccionar)="ir('/app/docente/alumnos')" /></div>
        <div class="col-md-4"><app-tarjeta-indicador titulo="Evaluaciones por calificar" [valor]="d.totales.evaluacionesPendientes" icono="bi-hourglass-split" color="warning" [detalle]="d.totales.notasPendientes + ' alumno(s) con evaluaciones pendientes'" /></div>
      </div>

      <h2 class="h5 fw-bold mb-3">Mis cursos</h2>
      <div class="row g-3">
        @for (c of d.cursos; track c.idCurso) {
          <div class="col-md-6 col-xl-4">
            <div class="card border-0 shadow-sm h-100">
              <div class="card-body">
                <span class="badge text-bg-light border mb-2">{{ c.seccion }}</span>
                <h3 class="h6 fw-bold">{{ c.nombre }}</h3>
                <div class="d-flex gap-3 small text-secondary mb-3">
                  <span><i class="bi bi-people me-1"></i>{{ c.alumnos }} alumnos</span>
                  <span class="text-success"><i class="bi bi-check-circle me-1"></i>{{ c.aprobados }}</span>
                  <span class="text-danger"><i class="bi bi-x-circle me-1"></i>{{ c.desaprobados }}</span>
                </div>
                @if (c.evaluacionesPendientes) {
                  <div class="alert alert-warning py-1 px-2 small mb-3"><i class="bi bi-hourglass-split me-1"></i>{{ c.evaluacionesPendientes }} evaluación(es) pendiente(s) de calificar · {{ c.notasPendientes }} alumno(s)</div>
                } @else if (c.alumnos) {
                  <div class="alert alert-success py-1 px-2 small mb-3"><i class="bi bi-check2-all me-1"></i>Todas las evaluaciones calificadas</div>
                }
                <a [routerLink]="['/app/docente/cursos', c.idCurso]" class="btn btn-sm btn-primary"><i class="bi bi-pencil-square me-1"></i>Registrar notas</a>
              </div>
            </div>
          </div>
        } @empty {
          <app-estado-vacio icono="bi-journal-x" titulo="No tienes cursos asignados" mensaje="El administrador debe asignarte cursos." />
        }
      </div>
    } @else {
      <app-cargando />
    }
  `
})
export class DocenteDashboard {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly datos = toSignal(inject(DashboardService).resumen() as Observable<DashboardDocente>);

  ir(ruta: string): void {
    this.router.navigateByUrl(ruta);
  }
}
