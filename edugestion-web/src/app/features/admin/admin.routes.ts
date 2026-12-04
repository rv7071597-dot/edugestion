import { Routes } from '@angular/router';
import { Asignaciones } from './asignaciones/asignaciones';
import { CursoDetalle } from './cursos/curso-detalle';
import { CursoForm } from './cursos/curso-form';
import { CursosLista } from './cursos/cursos-lista';
import { Matriculas } from './matriculas/matriculas';
import { Secciones } from './secciones/secciones';
import { UsuarioForm } from './usuarios/usuario-form';
import { UsuariosLista } from './usuarios/usuarios-lista';

/**
 * Rutas hijas del módulo ADMIN (se montan bajo /app/admin).
 * Rutas anidadas (usuarios → nuevo / :id/editar) y parametrizadas (:id).
 */
export const ADMIN_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'usuarios' },
  {
    path: 'usuarios',
    children: [
      { path: '', title: 'Usuarios · EduGestión', component: UsuariosLista },
      { path: 'nuevo', title: 'Nuevo usuario · EduGestión', component: UsuarioForm },
      { path: ':id/editar', title: 'Editar usuario · EduGestión', component: UsuarioForm }
    ]
  },
  {
    path: 'cursos',
    children: [
      { path: '', title: 'Cursos · EduGestión', component: CursosLista },
      { path: 'nuevo', title: 'Nuevo curso · EduGestión', component: CursoForm },
      { path: ':id', title: 'Detalle del curso · EduGestión', component: CursoDetalle },
      { path: ':id/editar', title: 'Editar curso · EduGestión', component: CursoForm }
    ]
  },
  { path: 'secciones', title: 'Secciones · EduGestión', component: Secciones },
  { path: 'matriculas', title: 'Matrículas · EduGestión', component: Matriculas },
  { path: 'asignaciones', title: 'Asignaciones · EduGestión', component: Asignaciones },
  // Cualquier otra ruta dentro de /app/admin vuelve a usuarios
  { path: '**', redirectTo: 'usuarios' }
];
