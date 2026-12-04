import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { CLAVE_SESION } from '../core/config/api.config';
import { NotaColorDirective } from './directives/nota-color.directive';
import { TieneRolDirective } from './directives/tiene-rol.directive';
import { CalificacionPipe } from './pipes/calificacion.pipe';
import { EstadoAcademicoPipe } from './pipes/estado-academico.pipe';
import { InicialesPipe } from './pipes/iniciales.pipe';
import { NombreCompletoPipe } from './pipes/nombre-completo.pipe';
import { RolPipe } from './pipes/rol.pipe';
import { EduValidators } from './validators/edu.validators';
import { FormControl } from '@angular/forms';

describe('Pipes propios', () => {
  it('rol', () => {
    expect(new RolPipe().transform('ALUMNO')).toBe('Estudiante');
    expect(new RolPipe().transform('ADMIN', 'icono')).toBe('bi-shield-lock');
  });
  it('iniciales y nombreCompleto', () => {
    expect(new InicialesPipe().transform('Ana Torres Vega')).toBe('AT');
    expect(new NombreCompletoPipe().transform({ nombre: 'Ana', apellido: 'Torres' }, 'apellido')).toBe('Torres, Ana');
  });
  it('calificacion y estadoAcademico', () => {
    expect(new CalificacionPipe().transform(9)).toBe('09.00');
    expect(new CalificacionPipe().transform(null)).toBe('—');
    expect(new EstadoAcademicoPipe().transform('DESAPROBADO', 'clase')).toBe('text-bg-danger');
  });
});

describe('Validadores', () => {
  it('dni, celular y contraseña segura', () => {
    expect(EduValidators.dni(new FormControl('1234567'))).toEqual({ dni: true });
    expect(EduValidators.celular(new FormControl('987654321'))).toBeNull();
    expect(EduValidators.passwordSegura(new FormControl('abc12345'))).toEqual({ passwordSegura: true });
    expect(EduValidators.passwordSegura(new FormControl('Abc12345'))).toBeNull();
  });
});

@Component({
  imports: [NotaColorDirective, TieneRolDirective],
  template: `
    <span id="nota" [appNotaColor]="nota()">{{ nota() }}</span>
    <p id="admin" *appTieneRol="['ADMIN']">Solo admin</p>
    <p id="alumno" *appTieneRol="['ALUMNO']">Solo alumno</p>
  `
})
class Anfitrion {
  nota = signal<number | null>(17);
}

describe('Directivas propias', () => {
  beforeEach(() => {
    localStorage.setItem(CLAVE_SESION, JSON.stringify({
      token: 'x.' + btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })) + '.y',
      expiraEl: new Date(Date.now() + 3600_000).toISOString(),
      usuario: { id: 1, rol: 'ADMIN', nombre: 'A', apellido: 'B' }
    }));
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
  });
  afterEach(() => localStorage.clear());

  it('appNotaColor colorea según la nota mínima (13)', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    const nota = fixture.nativeElement.querySelector('#nota') as HTMLElement;
    expect(nota.classList).toContain('nota-aprobada');

    fixture.componentInstance.nota.set(11.5);
    await fixture.whenStable();
    expect(nota.classList).toContain('nota-riesgo');

    fixture.componentInstance.nota.set(8);
    await fixture.whenStable();
    expect(nota.classList).toContain('nota-desaprobada');
  });

  it('*appTieneRol muestra solo el contenido del rol de la sesión', async () => {
    const fixture = TestBed.createComponent(Anfitrion);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('#admin')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('#alumno')).toBeNull();
  });
});
