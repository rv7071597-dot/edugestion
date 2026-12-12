import { DatePipe, JsonPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { API_URL } from '../../core/config/api.config';
import { UsuarioSesion } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { SHARED } from '../../shared';

/** Datos del usuario (GET /auth/perfil) y del token JWT de la sesión. */
@Component({
  selector: 'app-perfil',
  imports: [...SHARED, DatePipe, JsonPipe],
  template: `
    <app-encabezado-pagina titulo="Mi perfil" [subtitulo]="esAdmin() ? 'Tus datos y la información de tu sesión' : 'Tus datos personales'" icono="bi-person-circle"
                           [migas]="[{ texto: 'Inicio', ruta: '/app/dashboard' }, { texto: 'Mi perfil' }]" />
    <div class="row g-3">
      <div [class]="esAdmin() ? 'col-lg-5' : 'col-lg-6 col-xl-5'">
        <div class="card border-0 shadow-sm h-100">
          <div class="card-body text-center p-4">
            @if (perfil(); as p) {
              <span class="avatar mx-auto mb-3" style="width: 84px; height: 84px; font-size: 1.8rem">{{ p.nombre + ' ' + p.apellido | iniciales }}</span>
              <h2 class="h4 fw-bold mb-1">{{ p | nombreCompleto }}</h2>
              <span class="badge rounded-pill {{ p.rol | rol:'clase' }} mb-3"><i class="bi {{ p.rol | rol:'icono' }} me-1"></i>{{ p.rol | rol }}</span>
              <ul class="list-group list-group-flush text-start">
                <li class="list-group-item d-flex justify-content-between"><span class="text-secondary">Correo</span><span>{{ p.email }}</span></li>
                <li class="list-group-item d-flex justify-content-between"><span class="text-secondary">DNI</span><span>{{ p.dni }}</span></li>
                @if (p.idDocente) { <li class="list-group-item d-flex justify-content-between"><span class="text-secondary">Código docente</span><span>DOC-{{ p.idDocente }}</span></li> }
                @if (p.idAlumno) { <li class="list-group-item d-flex justify-content-between"><span class="text-secondary">Código alumno</span><span>ALU-{{ p.idAlumno }}</span></li> }
              </ul>
            } @else {
              <app-cargando />
            }
          </div>
        </div>
      </div>
      <!-- Detalle del token JWT: solo visible para el administrador -->
      <div class="col-lg-7" *appTieneRol="['ADMIN']">
        <div class="card border-0 shadow-sm h-100">
          <div class="card-body p-4">
            <h2 class="h6 fw-bold mb-3"><i class="bi bi-shield-lock me-2"></i>Sesión (token JWT)</h2>
            @if (payload(); as t) {
              <dl class="row small mb-3">
                <dt class="col-sm-4 text-secondary">Emitido</dt><dd class="col-sm-8">{{ t.iat * 1000 | date: 'dd/MM/yyyy HH:mm:ss' }}</dd>
                <dt class="col-sm-4 text-secondary">Expira</dt><dd class="col-sm-8">{{ t.exp * 1000 | date: 'dd/MM/yyyy HH:mm:ss' }}</dd>
                <dt class="col-sm-4 text-secondary">Tiempo restante</dt><dd class="col-sm-8">{{ auth.minutosRestantes() }} minutos</dd>
                <dt class="col-sm-4 text-secondary">Almacenamiento</dt><dd class="col-sm-8">localStorage → <code>edugestion_sesion</code></dd>
              </dl>
              <p class="small text-secondary mb-1">Contenido (payload) del token:</p>
              <pre class="bg-dark text-light rounded-3 p-3 small mb-0">{{ t | json }}</pre>
            }
          </div>
        </div>
      </div>
    </div>
  `
})
export class Perfil {
  protected readonly auth = inject(AuthService);
  protected readonly esAdmin = computed(() => this.auth.rol() === 'ADMIN');
  protected readonly perfil = toSignal(inject(HttpClient).get<UsuarioSesion>(`${inject(API_URL)}/auth/perfil`));
  protected readonly payload = computed(() => {
    const token = this.auth.token();
    return token ? this.auth.decodificarToken(token) : null;
  });
}
