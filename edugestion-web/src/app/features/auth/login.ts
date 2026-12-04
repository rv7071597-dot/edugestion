import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiError } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { NotificacionService } from '../../core/services/notificacion.service';
import { ErrorCampo } from '../../shared/components/error-campo';
import { RolPipe } from '../../shared/pipes/rol.pipe';

interface CuentaDemo {
  rol: 'ADMIN' | 'DOCENTE' | 'ALUMNO';
  email: string;
  password: string;
}

/** Ruta pública /login. Recibe ?returnUrl y ?motivo como inputs (withComponentInputBinding). */
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, ErrorCampo, RolPipe],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notificacion = inject(NotificacionService);

  /** Query params de la URL */
  readonly returnUrl = input<string>();
  readonly motivo = input<'expirada' | 'invalida'>();

  protected readonly enviando = signal(false);
  protected readonly error = signal('');
  protected readonly verPassword = signal(false);

  protected readonly cuentasDemo: CuentaDemo[] = [
    { rol: 'ADMIN', email: 'admin@edugestion.pe', password: 'Admin123*' },
    { rol: 'DOCENTE', email: 'patricia.gomez@edugestion.pe', password: 'Docente123*' },
    { rol: 'ALUMNO', email: 'ana.torres@edugestion.pe', password: 'Alumno123*' }
  ];

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  usarCuenta(cuenta: CuentaDemo): void {
    this.form.setValue({ email: cuenta.email, password: cuenta.password });
    this.error.set('');
  }

  ingresar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.error.set('');

    this.auth.login(this.form.getRawValue()).subscribe({
      next: respuesta => {
        this.notificacion.exito(`Bienvenido(a), ${respuesta.usuario.nombre}.`, 'Sesión iniciada');
        const destino = this.returnUrl()?.startsWith('/app') ? this.returnUrl()! : this.auth.rutaInicio();
        this.router.navigateByUrl(destino);
      },
      error: (e: ApiError) => {
        this.enviando.set(false);
        this.error.set(e.mensaje);
      }
    });
  }
}
