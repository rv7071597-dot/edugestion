/** Estado académico calculado por la API a partir del promedio ponderado. */
export type EstadoAcademico = 'APROBADO' | 'DESAPROBADO' | 'SIN_NOTAS';

/** Máximo de evaluaciones por alumno y curso (regla del modelo de datos). */
export const MAX_NOTAS = 3;

export interface Nota {
  idNota: number;
  idCurso: number;
  idAlumno: number;
  nombreEvaluacion: string;
  calificacion: number;
  ponderacion: number;
  fechaRegistro: string;
  curso?: string;
  alumno?: string;
}

/** Evaluación del plan del curso (GET /notas/plan): todo alumno tiene estas 3. */
export interface EvaluacionPlan {
  orden: number;
  nombre: string;
  ponderacion: number;
}

/** Plan de evaluación de todo curso (el mismo que valida la API). */
export const PLAN_EVALUACION: readonly EvaluacionPlan[] = [
  { orden: 1, nombre: 'Evaluación parcial 1', ponderacion: 30 },
  { orden: 2, nombre: 'Evaluación parcial 2', ponderacion: 30 },
  { orden: 3, nombre: 'Evaluación final', ponderacion: 40 }
];

/** Evaluación del plan con su estado para un alumno: calificada o pendiente de calificar. */
export interface EvaluacionEstado extends EvaluacionPlan {
  estado: 'CALIFICADA' | 'PENDIENTE';
  idNota: number | null;
  calificacion: number | null;
}

export interface NotaForm {
  idCurso: number;
  idAlumno: number;
  nombreEvaluacion: string;
  calificacion: number;
  ponderacion: number;
}

/** Alumno de un curso con sus notas (GET /cursos/:id/alumnos). */
export interface AlumnoConNotas {
  idAlumno: number;
  dni: string;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string | null;
  notas: Nota[];
  evaluaciones: EvaluacionEstado[];
  pendientes: number;
  promedio: number | null;
  estadoAcademico: EstadoAcademico;
}

/** Curso del alumno con sus notas (GET /notas/mis-notas y /alumnos/:id). */
export interface CursoConNotas {
  idCurso: number;
  nombre: string;
  nombreSeccion: string;
  periodoAcademico: string;
  docentes: string | null;
  notas: Nota[];
  evaluaciones: EvaluacionEstado[];
  pendientes: number;
  promedio: number | null;
  estadoAcademico: EstadoAcademico;
}

export interface MisNotas {
  cursos: CursoConNotas[];
  promedioGeneral: number | null;
}
