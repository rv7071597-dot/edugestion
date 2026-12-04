import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AlumnoConNotas, ApiError, Curso, MAX_NOTAS, Nota } from '../../core/models';
import { ConfirmacionService } from '../../core/services/confirmacion.service';
import { CursoService, NotaService } from '../../core/services/entidades.service';
import { NotificacionService } from '../../core/services/notificacion.service';
import { EduValidators, SHARED } from '../../shared';
import { aplicarErroresApi } from '../../shared/utils/errores-formulario';

/**
 * /app/docente/cursos/:id → alumnos del curso y registro de notas.
 * Regla del modelo: máximo 3 evaluaciones por alumno; el promedio es ponderado.
 */
@Component({
  selector: 'app-curso-notas',
  imports: [...SHARED],
  templateUrl: './curso-notas.html'
})
export class CursoNotas implements OnInit {
  readonly id = input.required<string>();

  private readonly cursos = inject(CursoService);
  private readonly notas = inject(NotaService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly notificacion = inject(NotificacionService);
  private readonly router = inject(Router);

  protected readonly maxNotas = MAX_NOTAS;
  protected readonly curso = signal<Curso | null>(null);
  protected readonly alumnos = signal<AlumnoConNotas[] | null>(null);

  /** Formulario del modal (alumno elegido y nota que se edita). */
  protected readonly alumnoActivo = signal<AlumnoConNotas | null>(null);
  protected readonly notaActiva = signal<Nota | null>(null);
  protected readonly guardando = signal(false);
  protected readonly errorForm = signal('');

  protected readonly evaluaciones = ['Evaluación parcial 1', 'Evaluación parcial 2', 'Evaluación final'];
  protected readonly ponderacionDisponible = computed(() => {
    const alumno = this.alumnoActivo();
    if (!alumno) return 100;
    const usada = alumno.notas
      .filter(n => n.idNota !== this.notaActiva()?.idNota)
      .reduce((s, n) => s + Number(n.ponderacion), 0);
    return 100 - usada;
  });

  protected readonly form = inject(FormBuilder).nonNullable.group({
    nombreEvaluacion: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    calificacion: [0, [Validators.required, Validators.min(0), Validators.max(20)]],
    ponderacion: [30, [Validators.required, Validators.min(1), EduValidators.ponderacionDisponible(() => this.ponderacionDisponible())]]
  });

  protected readonly resumen = computed(() => {
    const lista = this.alumnos() ?? [];
    return {
      aprobados: lista.filter(a => a.estadoAcademico === 'APROBADO').length,
      desaprobados: lista.filter(a => a.estadoAcademico === 'DESAPROBADO').length,
      pendientes: lista.filter(a => a.notas.length < MAX_NOTAS).length
    };
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    const id = Number(this.id());
    forkJoin({ curso: this.cursos.obtener(id), alumnos: this.cursos.alumnos(id) }).subscribe({
      next: ({ curso, alumnos }) => {
        this.curso.set(curso);
        this.alumnos.set(alumnos);
      },
      // 403 (curso ajeno) → el interceptor avisa; volvemos a la lista
      error: () => this.router.navigate(['/app/docente/cursos'])
    });
  }

  abrirNueva(alumno: AlumnoConNotas): void {
    this.alumnoActivo.set(alumno);
    this.notaActiva.set(null);
    const siguiente = this.evaluaciones.find(e => !alumno.notas.some(n => n.nombreEvaluacion === e)) ?? '';
    this.form.reset({ nombreEvaluacion: siguiente, calificacion: 0, ponderacion: Math.min(siguiente === 'Evaluación final' ? 40 : 30, this.ponderacionDisponible()) });
    this.errorForm.set('');
  }

  abrirEdicion(alumno: AlumnoConNotas, nota: Nota): void {
    this.alumnoActivo.set(alumno);
    this.notaActiva.set(nota);
    this.form.reset({ nombreEvaluacion: nota.nombreEvaluacion, calificacion: nota.calificacion, ponderacion: nota.ponderacion });
    this.errorForm.set('');
  }

  cerrar(): void {
    this.alumnoActivo.set(null);
    this.notaActiva.set(null);
    this.guardando.set(false);
  }

  guardar(): void {
    const alumno = this.alumnoActivo();
    if (!alumno) return;
    this.form.controls.ponderacion.updateValueAndValidity();
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }

    const v = this.form.getRawValue();
    const nota = this.notaActiva();
    this.guardando.set(true);
    const peticion = nota
      ? this.notas.actualizar(nota.idNota, v)
      : this.notas.crear({ ...v, idCurso: Number(this.id()), idAlumno: alumno.idAlumno });

    peticion.subscribe({
      next: () => {
        this.notificacion.exito(`Nota de ${alumno.nombre} ${nota ? 'actualizada' : 'registrada'}.`, 'Notas');
        this.cerrar();
        this.cargar();
      },
      error: (e: ApiError) => {
        this.guardando.set(false);
        this.errorForm.set(aplicarErroresApi(this.form, e));
      }
    });
  }

  async eliminar(): Promise<void> {
    const nota = this.notaActiva();
    const alumno = this.alumnoActivo();
    if (!nota || !alumno) return;
    const ok = await this.confirmacion.confirmar({
      titulo: 'Eliminar nota',
      mensaje: `¿Eliminar "${nota.nombreEvaluacion}" (${nota.calificacion}) de ${alumno.nombre} ${alumno.apellido}?`,
      textoConfirmar: 'Sí, eliminar'
    });
    if (!ok) return;
    this.notas.eliminar(nota.idNota).subscribe(() => {
      this.notificacion.exito('Nota eliminada.');
      this.cerrar();
      this.cargar();
    });
  }
}
