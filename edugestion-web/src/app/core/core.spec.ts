import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CLAVE_SESION } from './config/api.config';
import { MAX_NOTAS, PLAN_EVALUACION } from './models';
import { authGuard } from './guards/auth.guard';
import { loginGuard } from './guards/login.guard';
import { roleGuard } from './guards/role.guard';
import { authInterceptor } from './interceptors/auth.interceptor';
import { errorInterceptor } from './interceptors/error.interceptor';
import { AuthService } from './services/auth.service';
import { CursoService } from './services/entidades.service';

const API = 'http://localhost:3000/api';

/** Crea un JWT de prueba (la firma no importa en el frontend). */
function jwt(payload: object): string {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}.firma`;
}

function guardarSesion(rol: 'ADMIN' | 'DOCENTE' | 'ALUMNO', expiraEnSeg = 3600): string {
  const exp = Math.floor(Date.now() / 1000) + expiraEnSeg;
  const token = jwt({ sub: 1, rol, nombre: 'Prueba', iat: exp - 7200, exp });
  localStorage.setItem(CLAVE_SESION, JSON.stringify({
    token,
    expiraEl: new Date(exp * 1000).toISOString(),
    usuario: { id: 1, dni: '12345678', nombre: 'Prueba', apellido: 'Test', email: 'p@t.pe', rol, idDocente: null, idAlumno: null }
  }));
  return token;
}

function configurar(): void {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'login', children: [] }, { path: '**', children: [] }]),
      provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
      provideHttpClientTesting()
    ]
  });
}

const estado = (url: string) => ({ url }) as RouterStateSnapshot;
const ruta = (roles?: string[]) => ({ data: { roles } }) as unknown as ActivatedRouteSnapshot;
const ejecutar = <T>(fn: () => T) => TestBed.runInInjectionContext(fn);

describe('AuthService (JWT)', () => {
  beforeEach(() => { localStorage.clear(); configurar(); });

  it('decodifica el payload y detecta la expiración', () => {
    const auth = TestBed.inject(AuthService);
    const vigente = jwt({ sub: 1, rol: 'ADMIN', exp: Math.floor(Date.now() / 1000) + 60 });
    const vencido = jwt({ sub: 1, rol: 'ADMIN', exp: Math.floor(Date.now() / 1000) - 60 });
    expect(auth.decodificarToken(vigente)?.rol).toBe('ADMIN');
    expect(auth.tokenExpirado(vigente)).toBe(false);
    expect(auth.tokenExpirado(vencido)).toBe(true);
  });

  it('login guarda el token en localStorage y expone el rol', async () => {
    const auth = TestBed.inject(AuthService);
    const http = TestBed.inject(HttpTestingController);
    const token = jwt({ sub: 3, rol: 'DOCENTE', exp: Math.floor(Date.now() / 1000) + 3600 });

    const peticion = firstValueFrom(auth.login({ email: 'd@e.pe', password: 'x' }));
    http.expectOne(`${API}/auth/login`).flush({
      token, tipo: 'Bearer', expiraEn: 3600, expiraEl: '',
      usuario: { id: 3, dni: '1', nombre: 'Pat', apellido: 'G', email: 'd@e.pe', rol: 'DOCENTE', idDocente: 1, idAlumno: null }
    });
    await peticion;

    expect(auth.estaAutenticado()).toBe(true);
    expect(auth.rol()).toBe('DOCENTE');
    expect(JSON.parse(localStorage.getItem(CLAVE_SESION)!).token).toBe(token);
  });

  it('cerrarSesion borra el token', () => {
    guardarSesion('ADMIN');
    const auth = TestBed.inject(AuthService);
    auth.cerrarSesion();
    expect(auth.estaAutenticado()).toBe(false);
    expect(localStorage.getItem(CLAVE_SESION)).toBeNull();
  });
});

describe('Guards', () => {
  beforeEach(() => { localStorage.clear(); configurar(); });

  it('AuthGuard: sin sesión redirige a /login con returnUrl', () => {
    const resultado = ejecutar(() => authGuard(ruta(), estado('/app/admin/usuarios'))) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(resultado)).toBe('/login?returnUrl=%2Fapp%2Fadmin%2Fusuarios');
  });

  it('AuthGuard: con token vencido agrega motivo=expirada', () => {
    guardarSesion('ADMIN', -60);
    const resultado = ejecutar(() => authGuard(ruta(), estado('/app/dashboard'))) as UrlTree;
    expect(resultado.queryParams['motivo']).toBe('expirada');
  });

  it('AuthGuard: con token vigente deja pasar', () => {
    guardarSesion('ALUMNO');
    expect(ejecutar(() => authGuard(ruta(), estado('/app/dashboard')))).toBe(true);
  });

  it('RoleGuard: deja pasar al rol permitido y redirige a acceso denegado al resto', () => {
    guardarSesion('DOCENTE');
    expect(ejecutar(() => roleGuard(ruta(['DOCENTE']), estado('/app/docente')))).toBe(true);
    const denegado = ejecutar(() => roleGuard(ruta(['ADMIN']), estado('/app/admin'))) as UrlTree;
    expect(denegado.root.children['primary'].segments.map(s => s.path)).toEqual(['app', 'acceso-denegado']);
  });

  it('LoginGuard: si ya hay sesión manda al dashboard', () => {
    guardarSesion('ADMIN');
    const resultado = ejecutar(() => loginGuard(ruta(), estado('/login'))) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(resultado)).toBe('/app/dashboard');
  });
});

describe('Interceptores HTTP', () => {
  beforeEach(() => { localStorage.clear(); configurar(); });

  it('authInterceptor agrega Authorization: Bearer <token>', () => {
    const token = guardarSesion('ADMIN');
    TestBed.inject(CursoService).listar().subscribe();
    const req = TestBed.inject(HttpTestingController).expectOne(`${API}/cursos`);
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
  });

  it('authInterceptor no agrega el token a otros dominios', () => {
    guardarSesion('ADMIN');
    TestBed.inject(HttpClient).get('https://otro-dominio.com/datos').subscribe();
    const req = TestBed.inject(HttpTestingController).expectOne('https://otro-dominio.com/datos');
    expect(req.request.headers.has('Authorization')).toBe(false);
  });

  it('errorInterceptor: 401 TOKEN_EXPIRADO cierra la sesión y normaliza el error', async () => {
    guardarSesion('ADMIN');
    const auth = TestBed.inject(AuthService);
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    const resultado = firstValueFrom(TestBed.inject(CursoService).listar()).catch(e => e);
    TestBed.inject(HttpTestingController).expectOne(`${API}/cursos`).flush(
      { error: true, codigo: 'TOKEN_EXPIRADO', mensaje: 'Tu sesión expiró.' },
      { status: 401, statusText: 'Unauthorized' }
    );
    const error = await resultado;

    expect(error).toEqual(expect.objectContaining({ status: 401, codigo: 'TOKEN_EXPIRADO' }));
    expect(auth.estaAutenticado()).toBe(false);
    expect(navegar).toHaveBeenCalledWith(['/login'], expect.objectContaining({ queryParams: expect.objectContaining({ motivo: 'expirada' }) }));
  });
});

describe('CrudService (servicios por entidad)', () => {
  beforeEach(() => { localStorage.clear(); configurar(); guardarSesion('ADMIN'); });

  it('usa GET, POST, PUT y DELETE sobre el recurso', () => {
    const servicio = TestBed.inject(CursoService);
    const http = TestBed.inject(HttpTestingController);

    servicio.listar({ idSeccion: 1, q: '' }).subscribe();
    servicio.crear({ nombre: 'X' }).subscribe();
    servicio.actualizar(5, { nombre: 'Y' }).subscribe();
    servicio.eliminar(5).subscribe();
    servicio.alumnos(5).subscribe();

    expect(http.expectOne(`${API}/cursos?idSeccion=1`).request.method).toBe('GET');
    expect(http.expectOne(r => r.method === 'POST' && r.url === `${API}/cursos`).request.body).toEqual({ nombre: 'X' });
    expect(http.expectOne(r => r.method === 'PUT').request.url).toBe(`${API}/cursos/5`);
    expect(http.expectOne(r => r.method === 'DELETE').request.url).toBe(`${API}/cursos/5`);
    expect(http.expectOne(`${API}/cursos/5/alumnos`).request.method).toBe('GET');
  });
});

describe('Plan de evaluación', () => {
  it('tiene 3 evaluaciones (parcial 1, parcial 2 y final) que suman 100 %', () => {
    expect(PLAN_EVALUACION.length).toBe(MAX_NOTAS);
    expect(PLAN_EVALUACION.map(e => e.nombre)).toEqual(['Evaluación parcial 1', 'Evaluación parcial 2', 'Evaluación final']);
    expect(PLAN_EVALUACION.reduce((s, e) => s + e.ponderacion, 0)).toBe(100);
  });
});
