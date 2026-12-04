import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, startWith, switchMap } from 'rxjs';
import { Alumno } from '../../core/models';
import { AlumnoService } from '../../core/services/entidades.service';
import { SHARED } from '../../shared';

/** /app/docente/alumnos → GET /alumnos (la API devuelve solo los alumnos de sus cursos) */
@Component({
  selector: 'app-docente-mis-alumnos',
  imports: [...SHARED, ReactiveFormsModule],
  template: `
    <app-encabezado-pagina titulo="Mis alumnos" subtitulo="Estudiantes matriculados en las secciones de tus cursos" icono="bi-people"
                           [migas]="[{ texto: 'Inicio', ruta: '/app/dashboard' }, { texto: 'Mis alumnos' }]" />
    <div class="card border-0 shadow-sm">
      <div class="card-body">
        <div class="input-group mb-3" style="max-width: 420px">
          <span class="input-group-text"><i class="bi bi-search"></i></span>
          <input type="search" class="form-control" [formControl]="busqueda" placeholder="Buscar por nombre o DNI">
        </div>
        @if (alumnos(); as lista) {
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead><tr><th>Alumno</th><th>DNI</th><th>Correo</th><th>Secciones</th><th class="text-end"></th></tr></thead>
              <tbody>
                @for (a of lista; track a.idAlumno) {
                  <tr>
                    <td><div class="d-flex align-items-center gap-2"><span class="avatar">{{ a.nombre + ' ' + a.apellido | iniciales }}</span><span class="fw-semibold">{{ a | nombreCompleto:'apellido' }}</span></div></td>
                    <td>{{ a.dni }}</td>
                    <td class="small">{{ a.email }}</td>
                    <td><span class="badge text-bg-light border">{{ a.secciones }}</span></td>
                    <td class="text-end"><a [routerLink]="[a.idAlumno]" class="btn btn-sm btn-outline-primary"><i class="bi bi-eye me-1"></i>Ver ficha</a></td>
                  </tr>
                } @empty { <tr><td colspan="5"><app-estado-vacio titulo="Sin resultados" /></td></tr> }
              </tbody>
            </table>
          </div>
        } @else { <app-cargando /> }
      </div>
    </div>
  `
})
export class DocenteMisAlumnos {
  private readonly servicio = inject(AlumnoService);
  protected readonly busqueda = new FormControl('', { nonNullable: true });
  protected readonly alumnos = signal<Alumno[] | null>(null);

  constructor() {
    this.busqueda.valueChanges.pipe(
      startWith(''),
      debounceTime(250),
      switchMap(q => this.servicio.listar({ q })),
      takeUntilDestroyed()
    ).subscribe(lista => this.alumnos.set(lista));
  }
}
