import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AlumnoCursoDetalle } from './alumno-curso-detalle';
import { AlumnoCursos } from './alumno-cursos';
import { AlumnoNotas } from './alumno-notas';

/** Rutas del ALUMNO (bajo /app/alumno): consultar cursos y consultar notas. */
const ALUMNO_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'cursos' },
  {
    path: 'cursos',
    children: [
      { path: '', title: 'Mis cursos · EduGestión', component: AlumnoCursos },
      { path: ':id', title: 'Curso · EduGestión', component: AlumnoCursoDetalle }
    ]
  },
  { path: 'notas', title: 'Mis notas · EduGestión', component: AlumnoNotas },
  { path: '**', redirectTo: 'cursos' }
];

/** Módulo funcional del ALUMNO (lazy loading + RouterModule.forChild). */
@NgModule({
  imports: [RouterModule.forChild(ALUMNO_ROUTES)]
})
export class AlumnoModule {}
