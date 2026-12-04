import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { DashboardAlumno } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { DashboardService } from '../../core/services/entidades.service';
import { SHARED } from '../../shared';

@Component({
  selector: 'app-alumno-dashboard',
  imports: [...SHARED],
  template: `
    <app-encabezado-pagina [titulo]="'Hola, ' + auth.usuario()?.nombre" subtitulo="Tu avance académico del periodo" icono="bi-mortarboard" />

    @if (datos(); as d) {
      <div class="row g-3 mb-4">
        <div class="col-md-4">
          <div class="card border-0 shadow-sm h-100 promedio">
            <div class="card-body">
              <div class="small fw-semibold opacity-75">Promedio general</div>
              <div class="display-5 fw-bold">{{ d.promedioGeneral | calificacion }}</div>
              <div class="small opacity-75">Nota mínima aprobatoria: {{ d.notaMinima }}</div>
            </div>
          </div>
        </div>
        <div class="col-6 col-md-4"><app-tarjeta-indicador titulo="Cursos matriculados" [valor]="d.totales.cursos" icono="bi-journal-bookmark" accion="Ver mis cursos" (seleccionar)="ir('/app/alumno/cursos')" /></div>
        <div class="col-6 col-md-4"><app-tarjeta-indicador titulo="Cursos aprobados" [valor]="d.totales.aprobados + ' / ' + d.totales.cursos" icono="bi-award" color="success" accion="Ver mis notas" (seleccionar)="ir('/app/alumno/notas')" /></div>
      </div>

      <div class="card border-0 shadow-sm">
        <div class="card-body">
          <h2 class="h6 fw-bold mb-3">Mis cursos</h2>
          <div class="table-responsive">
            <table class="table align-middle mb-0">
              <thead><tr><th>Curso</th><th>Docente</th><th class="text-center">Notas</th><th class="text-end">Promedio</th><th>Estado</th></tr></thead>
              <tbody>
                @for (c of d.cursos; track c.idCurso) {
                  <tr>
                    <td><a [routerLink]="['/app/alumno/cursos', c.idCurso]" class="fw-semibold text-decoration-none">{{ c.nombre }}</a><div class="small text-secondary">{{ c.nombreSeccion }}</div></td>
                    <td class="small">{{ c.docentes ?? 'Por asignar' }}</td>
                    <td class="text-center">{{ c.totalNotas }} / 3</td>
                    <td class="text-end"><span [appNotaColor]="c.promedio">{{ c.promedio | calificacion }}</span></td>
                    <td><span class="badge {{ c.estadoAcademico | estadoAcademico:'clase' }}">{{ c.estadoAcademico | estadoAcademico }}</span></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    } @else {
      <app-cargando />
    }
  `,
  styles: `.promedio { background: linear-gradient(135deg, #1f3a7a, #2b5fd9); color: #fff; }`
})
export class AlumnoDashboard {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly datos = toSignal(inject(DashboardService).resumen() as Observable<DashboardAlumno>);

  ir(ruta: string): void {
    this.router.navigateByUrl(ruta);
  }
}
