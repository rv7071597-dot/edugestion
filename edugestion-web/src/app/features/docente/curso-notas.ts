import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AlumnoConNotas, ApiError, Curso, EvaluacionEstado, MAX_NOTAS, Nota } from '../../core/models';
import { ConfirmacionService } from '../../core/services/confirmacion.service';
import { CursoService, NotaService } from '../../core/services/entidades.service';
import { NotificacionService } from '../../core/services/notificacion.service';
import { SHARED } from '../../shared';
import { aplicarErroresApi } from '../../shared/utils/errores-formulario';

/**
 * /app/docente/cursos/:id → alumnos del curso y registro de notas.
 * Cada alumno tiene las 3 evaluaciones del plan (parcial 1, parcial 2 y final):
 * las que no tienen nota aparecen como "Pendiente" y el docente las califica.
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

  /** Modal: alumno y evaluación del plan que se califica (nueva o ya calificada). */
  protected readonly alumnoActivo = signal<AlumnoConNotas | null>(null);
  protected readonly evaluacionActiva = signal<EvaluacionEstado | null>(null);
  protected readonly notaActiva = signal<Nota | null>(null);
  protected readonly guardando = signal(false);
  protected readonly errorForm = signal('');

  /** Solo se escribe la calificación: el nombre y la ponderación vienen del plan. */
  protected readonly form = inject(FormBuilder).nonNullable.group({
    calificacion: [0, [Validators.required, Validators.min(0), Validators.max(20)]]
  });

  protected readonly resumen = computed(() => {
    const lista = this.alumnos() ?? [];
    return {
      aprobados: lista.filter(a => a.estadoAcademico === 'APROBADO').length,
      desaprobados: lista.filter(a => a.estadoAcademico === 'DESAPROBADO').length,
      pendientes: lista.reduce((s, a) => s + a.pendientes, 0),
      alumnosPendientes: lista.filter(a => a.pendientes > 0).length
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

  /** Abre el modal para calificar una evaluación pendiente o editar una ya calificada. */
  abrirEvaluacion(alumno: AlumnoConNotas, evaluacion: EvaluacionEstado): void {
    const nota = alumno.notas.find(n => n.idNota === evaluacion.idNota) ?? null;
    this.alumnoActivo.set(alumno);
    this.evaluacionActiva.set(evaluacion);
    this.notaActiva.set(nota);
    this.form.reset({ calificacion: nota ? Number(nota.calificacion) : 0 });
    this.errorForm.set('');
  }

  cerrar(): void {
    this.alumnoActivo.set(null);
    this.evaluacionActiva.set(null);
    this.notaActiva.set(null);
    this.guardando.set(false);
  }

  guardar(): void {
    const alumno = this.alumnoActivo();
    const evaluacion = this.evaluacionActiva();
    if (!alumno || !evaluacion) return;
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }

    const datos = {
      nombreEvaluacion: evaluacion.nombre,
      calificacion: this.form.getRawValue().calificacion,
      ponderacion: evaluacion.ponderacion
    };
    const nota = this.notaActiva();
    this.guardando.set(true);
    const peticion = nota
      ? this.notas.actualizar(nota.idNota, datos)
      : this.notas.crear({ ...datos, idCurso: Number(this.id()), idAlumno: alumno.idAlumno });

    peticion.subscribe({
      next: () => {
        this.notificacion.exito(`${evaluacion.nombre} de ${alumno.nombre} ${nota ? 'actualizada' : 'calificada'}.`, 'Notas');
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
