import { Routes } from '@angular/router';
import { authChildGuard, authGuard } from './core/guards/auth.guard';
import { loginGuard } from './core/guards/login.guard';
import { roleMatchGuard } from './core/guards/role.guard';

/**
 * Mapa de rutas de EduGestión
 *
 *  PÚBLICAS
 *   /login                      → inicio de sesión (loginGuard: si ya hay sesión, va al dashboard)
 *
 *  PROTEGIDAS (authGuard + authChildGuard) dentro del layout /app
 *   /app/dashboard              → dashboard dinámico según el rol
 *   /app/perfil                 → datos del usuario y del token
 *   /app/admin/**               → módulo ADMIN    (lazy, roleMatchGuard)
 *   /app/docente/**             → módulo DOCENTE  (lazy, roleMatchGuard)
 *   /app/alumno/**              → módulo ALUMNO   (lazy, roleMatchGuard)
 *   /app/acceso-denegado        → cuando el rol no tiene permiso
 *
 *  REDIRECCIONES Y ERRORES
 *   /            → /app/dashboard (o /login si no hay sesión)
 *   /dashboard   → /app/dashboard
 *   /**          → página 404
 */
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'app/dashboard' },
  { path: 'dashboard', redirectTo: 'app/dashboard' },

  {
    path: 'login',
    title: 'Iniciar sesión · EduGestión',
    canActivate: [loginGuard],
    loadComponent: () => import('./features/auth/login').then(m => m.Login)
  },

  {
    path: 'app',
    canActivate: [authGuard],
    canActivateChild: [authChildGuard],
    loadComponent: () => import('./layout/shell').then(m => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Dashboard · EduGestión',
        loadComponent: () => import('./features/dashboard/dashboard-host').then(m => m.DashboardHost)
      },
      {
        path: 'perfil',
        title: 'Mi perfil · EduGestión',
        loadComponent: () => import('./features/paginas/perfil').then(m => m.Perfil)
      },

      // Módulos funcionales con lazy loading. canMatch evita descargar el módulo si el rol no corresponde.
      {
        path: 'admin',
        canMatch: [roleMatchGuard],
        data: { roles: ['ADMIN'] },
        loadChildren: () => import('./features/admin/admin.module').then(m => m.AdminModule)
      },
      {
        path: 'docente',
        canMatch: [roleMatchGuard],
        data: { roles: ['DOCENTE'] },
        loadChildren: () => import('./features/docente/docente.module').then(m => m.DocenteModule)
      },
      {
        path: 'alumno',
        canMatch: [roleMatchGuard],
        data: { roles: ['ALUMNO'] },
        loadChildren: () => import('./features/alumno/alumno.module').then(m => m.AlumnoModule)
      },

      {
        path: 'acceso-denegado',
        title: 'Acceso denegado · EduGestión',
        loadComponent: () => import('./features/paginas/acceso-denegado').then(m => m.AccesoDenegado)
      }
    ]
  },

  {
    path: '**',
    title: 'Página no encontrada · EduGestión',
    loadComponent: () => import('./features/paginas/no-encontrado').then(m => m.NoEncontrado)
  }
];
