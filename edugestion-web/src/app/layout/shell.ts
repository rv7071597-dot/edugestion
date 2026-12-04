import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { NombreRol } from '../core/models';
import { AuthService } from '../core/services/auth.service';
import { ConfirmacionService } from '../core/services/confirmacion.service';
import { TieneRolDirective } from '../shared/directives/tiene-rol.directive';
import { InicialesPipe } from '../shared/pipes/iniciales.pipe';
import { RolPipe } from '../shared/pipes/rol.pipe';

interface ItemMenu {
  texto: string;
  icono: string;
  ruta: string;
  roles: NombreRol[];
}

/** Layout de las rutas privadas: menú lateral según el rol, barra superior y <router-outlet>. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TieneRolDirective, InicialesPipe, RolPipe],
  templateUrl: './shell.html',
  styleUrl: './shell.css'
})
export class Shell {
  protected readonly auth = inject(AuthService);
  private readonly confirmacion = inject(ConfirmacionService);
  protected readonly menuAbierto = signal(false);

  protected readonly menu: ItemMenu[] = [
    { texto: 'Dashboard', icono: 'bi-speedometer2', ruta: '/app/dashboard', roles: ['ADMIN', 'DOCENTE', 'ALUMNO'] },
    // Administrador
    { texto: 'Usuarios', icono: 'bi-people', ruta: '/app/admin/usuarios', roles: ['ADMIN'] },
    { texto: 'Cursos', icono: 'bi-journal-bookmark', ruta: '/app/admin/cursos', roles: ['ADMIN'] },
    { texto: 'Secciones', icono: 'bi-grid-3x3-gap', ruta: '/app/admin/secciones', roles: ['ADMIN'] },
    { texto: 'Matrículas', icono: 'bi-person-check', ruta: '/app/admin/matriculas', roles: ['ADMIN'] },
    { texto: 'Asignaciones', icono: 'bi-diagram-3', ruta: '/app/admin/asignaciones', roles: ['ADMIN'] },
    // Docente
    { texto: 'Mis cursos', icono: 'bi-journal-bookmark', ruta: '/app/docente/cursos', roles: ['DOCENTE'] },
    { texto: 'Mis alumnos', icono: 'bi-people', ruta: '/app/docente/alumnos', roles: ['DOCENTE'] },
    // Alumno
    { texto: 'Mis cursos', icono: 'bi-journal-bookmark', ruta: '/app/alumno/cursos', roles: ['ALUMNO'] },
    { texto: 'Mis notas', icono: 'bi-clipboard-data', ruta: '/app/alumno/notas', roles: ['ALUMNO'] },
    // Todos
    { texto: 'Mi perfil', icono: 'bi-person-circle', ruta: '/app/perfil', roles: ['ADMIN', 'DOCENTE', 'ALUMNO'] }
  ];

  constructor() {
    // En celular el menú se cierra al navegar
    inject(Router).events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => this.menuAbierto.set(false));
  }

  async salir(): Promise<void> {
    const confirmado = await this.confirmacion.confirmar({
      titulo: 'Cerrar sesión',
      mensaje: '¿Deseas salir de EduGestión?',
      textoConfirmar: 'Cerrar sesión',
      tipo: 'primary'
    });
    if (confirmado) this.auth.cerrarSesion('manual');
  }
}
