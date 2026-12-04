import { HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { API_URL, CLAVE_SESION } from '../config/api.config';
import { Credenciales, NombreRol, PayloadJwt, RespuestaLogin, UsuarioSesion } from '../models';
import { NotificacionService } from './notificacion.service';

interface Sesion {
  token: string;
  usuario: UsuarioSesion;
  expiraEl: string;
}

export type MotivoCierre = 'manual' | 'expirada' | 'invalida';

/**
 * Gestiona la autenticación con JWT:
 *  - login contra POST /api/auth/login
 *  - guarda token + usuario en localStorage
 *  - lee la fecha de expiración (exp) del payload del token
 *  - cierra la sesión automáticamente cuando el token vence
 * El estado se expone con signals para que guards, menús y vistas reaccionen solos.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = inject(API_URL);
  private readonly notificacion = inject(NotificacionService);

  private readonly sesion = signal<Sesion | null>(this.leerSesionGuardada());
  private readonly ahora = signal(Date.now());
  private temporizador?: ReturnType<typeof setTimeout>;

  /** Usuario autenticado (o null). */
  readonly usuario = computed(() => this.sesion()?.usuario ?? null);
  readonly rol = computed<NombreRol | null>(() => this.usuario()?.rol ?? null);
  readonly nombreCompleto = computed(() => {
    const u = this.usuario();
    return u ? `${u.nombre} ${u.apellido}` : '';
  });

  /** Minutos que le quedan al token (se actualiza cada 30 s). */
  readonly minutosRestantes = computed(() => {
    const sesion = this.sesion();
    if (!sesion) return 0;
    return Math.max(0, Math.floor((Date.parse(sesion.expiraEl) - this.ahora()) / 60000));
  });

  constructor() {
    this.programarExpiracion();
    const reloj = setInterval(() => this.ahora.set(Date.now()), 30_000);
    inject(DestroyRef).onDestroy(() => clearInterval(reloj));
  }

  // ------------------------------------------------------------------ login / logout

  login(credenciales: Credenciales): Observable<RespuestaLogin> {
    return this.http.post<RespuestaLogin>(`${this.apiUrl}/auth/login`, credenciales).pipe(
      tap(respuesta => this.guardarSesion(respuesta))
    );
  }

  /** @param navegar false cuando un guard ya devuelve su propia redirección */
  cerrarSesion(motivo: MotivoCierre = 'manual', returnUrl?: string, navegar = true): void {
    clearTimeout(this.temporizador);
    const habiaSesion = !!this.sesion();
    this.sesion.set(null);
    try {
      localStorage.removeItem(CLAVE_SESION);
    } catch { /* almacenamiento no disponible */ }

    if (motivo === 'expirada' && habiaSesion) {
      this.notificacion.aviso('Tu sesión expiró. Vuelve a iniciar sesión.', 'Sesión expirada');
    }
    if (motivo === 'invalida' && habiaSesion) {
      this.notificacion.error('Tu sesión no es válida. Inicia sesión nuevamente.', 'Sesión inválida');
    }

    if (!navegar) return;

    const queryParams: Record<string, string> = {};
    if (motivo !== 'manual') queryParams['motivo'] = motivo;
    if (returnUrl && returnUrl !== '/') queryParams['returnUrl'] = returnUrl;
    this.router.navigate(['/login'], { queryParams });
  }

  // ------------------------------------------------------------------ estado

  /** Token vigente o null si no hay sesión o ya expiró. */
  token(): string | null {
    const sesion = this.sesion();
    if (!sesion || this.tokenExpirado(sesion.token)) return null;
    return sesion.token;
  }

  estaAutenticado(): boolean {
    return this.token() !== null;
  }

  /** true si había una sesión guardada pero su token ya venció. */
  sesionVencida(): boolean {
    const sesion = this.sesion();
    return !!sesion && this.tokenExpirado(sesion.token);
  }

  tieneRol(...roles: NombreRol[]): boolean {
    const rol = this.rol();
    return !!rol && roles.includes(rol);
  }

  /** Ruta de inicio después del login (el dashboard se adapta al rol). */
  rutaInicio(): string {
    return '/app/dashboard';
  }

  // ------------------------------------------------------------------ JWT

  /** Decodifica el payload del JWT (base64url) sin validar la firma (eso lo hace la API). */
  decodificarToken(token: string): PayloadJwt | null {
    try {
      const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const json = decodeURIComponent(
        atob(base64).split('').map(c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join('')
      );
      return JSON.parse(json) as PayloadJwt;
    } catch {
      return null;
    }
  }

  tokenExpirado(token: string): boolean {
    const payload = this.decodificarToken(token);
    return !payload?.exp || payload.exp * 1000 <= Date.now();
  }

  // ------------------------------------------------------------------ privados

  private guardarSesion(respuesta: RespuestaLogin): void {
    const payload = this.decodificarToken(respuesta.token);
    const sesion: Sesion = {
      token: respuesta.token,
      usuario: respuesta.usuario,
      expiraEl: payload ? new Date(payload.exp * 1000).toISOString() : respuesta.expiraEl
    };
    this.sesion.set(sesion);
    this.ahora.set(Date.now());
    try {
      localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
    } catch { /* almacenamiento no disponible */ }
    this.programarExpiracion();
  }

  private leerSesionGuardada(): Sesion | null {
    try {
      const texto = localStorage.getItem(CLAVE_SESION);
      return texto ? (JSON.parse(texto) as Sesion) : null;
    } catch {
      return null;
    }
  }

  /** Cierra la sesión automáticamente en el instante en que vence el token. */
  private programarExpiracion(): void {
    clearTimeout(this.temporizador);
    const sesion = this.sesion();
    if (!sesion) return;

    const restante = Date.parse(sesion.expiraEl) - Date.now();
    if (restante <= 0) return; // el authGuard la cerrará al navegar

    // setTimeout admite como máximo ~24,8 días
    this.temporizador = setTimeout(() => this.cerrarSesion('expirada', this.router.url), Math.min(restante, 2_147_000_000));
  }
}
