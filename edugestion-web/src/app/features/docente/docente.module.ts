import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AlumnoFicha } from './alumno-ficha';
import { CursoNotas } from './curso-notas';
import { DocenteMisAlumnos } from './mis-alumnos';
import { DocenteMisCursos } from './mis-cursos';

/** Rutas del DOCENTE (bajo /app/docente): consultar cursos, C/R/A/E notas, consultar alumnos. */
const DOCENTE_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'cursos' },
  {
    path: 'cursos',
    children: [
      { path: '', title: 'Mis cursos · EduGestión', component: DocenteMisCursos },
      { path: ':id', title: 'Notas del curso · EduGestión', component: CursoNotas }
    ]
  },
  {
    path: 'alumnos',
    children: [
      { path: '', title: 'Mis alumnos · EduGestión', component: DocenteMisAlumnos },
      { path: ':id', title: 'Ficha del alumno · EduGestión', component: AlumnoFicha }
    ]
  },
  { path: '**', redirectTo: 'cursos' }
];

/** Módulo funcional del DOCENTE (lazy loading + RouterModule.forChild). */
@NgModule({
  imports: [RouterModule.forChild(DOCENTE_ROUTES)]
})
export class DocenteModule {}
