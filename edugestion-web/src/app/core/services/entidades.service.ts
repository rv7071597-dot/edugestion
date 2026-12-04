import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Alumno,
  AlumnoConNotas,
  Asignacion,
  Curso,
  CursoConNotas,
  Dashboard,
  Docente,
  Matricula,
  MisNotas,
  Nota,
  NotaForm,
  Rol,
  Seccion,
  Usuario,
  UsuarioForm
} from '../models';
import { CrudService } from './base/crud.service';

/*
 * Un servicio por entidad (separación por responsabilidad).
 * Todos heredan GET/POST/PUT/DELETE de CrudService y agregan sus endpoints propios.
 */

@Injectable({ providedIn: 'root' })
export class UsuarioService extends CrudService<Usuario, UsuarioForm> {
  protected readonly recurso = 'usuarios';
}

@Injectable({ providedIn: 'root' })
export class RolService extends CrudService<Rol> {
  protected readonly recurso = 'roles';
}

@Injectable({ providedIn: 'root' })
export class SeccionService extends CrudService<Seccion> {
  protected readonly recurso = 'secciones';
}

@Injectable({ providedIn: 'root' })
export class CursoService extends CrudService<Curso> {
  protected readonly recurso = 'cursos';

  /** GET /cursos/:id/alumnos → alumnos matriculados con sus notas y promedio */
  alumnos(idCurso: number): Observable<AlumnoConNotas[]> {
    return this.http.get<AlumnoConNotas[]>(`${this.url}/${idCurso}/alumnos`);
  }
}

@Injectable({ providedIn: 'root' })
export class MatriculaService extends CrudService<Matricula> {
  protected readonly recurso = 'matriculas';
}

@Injectable({ providedIn: 'root' })
export class AsignacionService extends CrudService<Asignacion> {
  protected readonly recurso = 'asignaciones';
}

@Injectable({ providedIn: 'root' })
export class DocenteService extends CrudService<Docente> {
  protected readonly recurso = 'docentes';
}

@Injectable({ providedIn: 'root' })
export class AlumnoService extends CrudService<Alumno> {
  protected readonly recurso = 'alumnos';

  /** GET /alumnos/:id → ficha del alumno con sus cursos y notas */
  ficha(idAlumno: number): Observable<Alumno & { cursos: CursoConNotas[] }> {
    return this.http.get<Alumno & { cursos: CursoConNotas[] }>(`${this.url}/${idAlumno}`);
  }
}

@Injectable({ providedIn: 'root' })
export class NotaService extends CrudService<Nota, NotaForm> {
  protected readonly recurso = 'notas';

  /** GET /notas/mis-notas (solo ALUMNO) */
  misNotas(): Observable<MisNotas> {
    return this.http.get<MisNotas>(`${this.url}/mis-notas`);
  }
}

/** El dashboard no es un CRUD: solo GET /dashboard, cuyo contenido depende del rol del token. */
@Injectable({ providedIn: 'root' })
export class DashboardService extends CrudService<Dashboard> {
  protected readonly recurso = 'dashboard';

  resumen(): Observable<Dashboard> {
    return this.http.get<Dashboard>(this.url);
  }
}
