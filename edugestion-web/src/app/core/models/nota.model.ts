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
  promedio: number | null;
  estadoAcademico: EstadoAcademico;
}

export interface MisNotas {
  cursos: CursoConNotas[];
  promedioGeneral: number | null;
}
