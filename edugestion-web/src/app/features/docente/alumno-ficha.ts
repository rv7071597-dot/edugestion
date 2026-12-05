import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Alumno, CursoConNotas } from '../../core/models';
import { AlumnoService } from '../../core/services/entidades.service';
import { SHARED } from '../../shared';

/** /app/docente/alumnos/:id → "Consultar alumno": datos y notas en los cursos del docente. */
@Component({
  selector: 'app-alumno-ficha',
  imports: [...SHARED, DatePipe],
  template: `
    @if (alumno(); as a) {
      <app-encabezado-pagina [titulo]="a.nombre + ' ' + a.apellido" subtitulo="Ficha del estudiante" icono="bi-person-badge"
                             [migas]="[{ texto: 'Inicio', ruta: '/app/dashboard' }, { texto: 'Mis alumnos', ruta: '/app/docente/alumnos' }, { texto: a.nombre + ' ' + a.apellido }]" />
      <div class="row g-3">
        <div class="col-lg-4">
          <div class="card border-0 shadow-sm">
            <div class="card-body text-center">
              <span class="avatar mx-auto mb-2" style="width: 72px; height: 72px; font-size: 1.5rem">{{ a.nombre + ' ' + a.apellido | iniciales }}</span>
              <h2 class="h5 fw-bold mb-3">{{ a | nombreCompleto }}</h2>
              <ul class="list-group list-group-flush text-start small">
                <li class="list-group-item d-flex justify-content-between"><span class="text-secondary">DNI</span>{{ a.dni }}</li>
                <li class="list-group-item d-flex justify-content-between"><span class="text-secondary">Correo</span>{{ a.email }}</li>
                <li class="list-group-item d-flex justify-content-between"><span class="text-secondary">Celular</span>{{ a.telefono ?? '—' }}</li>
                <li class="list-group-item d-flex justify-content-between"><span class="text-secondary">Nacimiento</span>{{ a.fechaNacimiento ? (a.fechaNacimiento | date: 'dd/MM/yyyy') : '—' }}</li>
                <li class="list-group-item d-flex justify-content-between"><span class="text-secondary">Secciones</span>{{ a.secciones }}</li>
              </ul>
            </div>
          </div>
        </div>
        <div class="col-lg-8">
          @for (c of cursos(); track c.idCurso) {
            <div class="card border-0 shadow-sm mb-3">
              <div class="card-body">
                <div class="d-flex justify-content-between align-items-center mb-2">
                  <h3 class="h6 fw-bold mb-0"><a [routerLink]="['/app/docente/cursos', c.idCurso]" class="text-decoration-none">{{ c.nombre }}</a> <span class="small text-secondary fw-normal">· {{ c.nombreSeccion }}</span></h3>
                  <span class="badge {{ c.estadoAcademico | estadoAcademico:'clase' }}">{{ c.estadoAcademico | estadoAcademico }}</span>
                </div>
                <table class="table table-sm mb-0">
                  <thead><tr><th>Evaluación</th><th class="text-end">Peso</th><th class="text-end">Nota</th></tr></thead>
                  <tbody>
                    @for (ev of c.evaluaciones; track ev.orden) {
                      <tr>
                        <td>{{ ev.nombre }}</td>
                        <td class="text-end">{{ ev.ponderacion }}%</td>
                        <td class="text-end">@if (ev.estado === 'CALIFICADA') { <span [appNotaColor]="ev.calificacion">{{ ev.calificacion | calificacion }}</span> } @else { <span class="badge text-bg-warning"><i class="bi bi-hourglass-split me-1"></i>Pendiente</span> }</td>
                      </tr>
                    }
                    <tr class="table-light"><th colspan="2">Promedio ponderado</th><th class="text-end"><span [appNotaColor]="c.promedio">{{ c.promedio | calificacion }}</span></th></tr>
                  </tbody>
                </table>
              </div>
            </div>
          }
        </div>
      </div>
    } @else { <app-cargando /> }
  `
})
export class AlumnoFicha implements OnInit {
  readonly id = input.required<string>();
  private readonly servicio = inject(AlumnoService);
  private readonly router = inject(Router);
  protected readonly alumno = signal<Alumno | null>(null);
  protected readonly cursos = signal<CursoConNotas[]>([]);

  ngOnInit(): void {
    this.servicio.ficha(Number(this.id())).subscribe({
      next: ({ cursos, ...alumno }) => {
        this.alumno.set(alumno);
        this.cursos.set(cursos);
      },
      error: () => this.router.navigate(['/app/docente/alumnos'])
    });
  }
}
