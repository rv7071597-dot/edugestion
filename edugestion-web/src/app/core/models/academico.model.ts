/** Modelos de las tablas académicas: seccion, curso, matricula, asignacion_curso, docente, alumno. */

export interface Seccion {
  idSeccion: number;
  nombreSeccion: string;
  periodoAcademico: string;
  capacidadMaxima: number;
  estado: number;
  totalMatriculados?: number;
  totalCursos?: number;
}

export interface Curso {
  idCurso: number;
  idSeccion: number;
  nombre: string;
  descripcion: string | null;
  estado: number;
  fechaCreacion: string;
  nombreSeccion: string;
  periodoAcademico: string;
  docentes: string | null;
  totalAlumnos: number;
}

export interface Matricula {
  idMatricula: number;
  idAlumno: number;
  idSeccion: number;
  fechaMatricula: string;
  estado: number;
  alumno: string;
  dni: string;
  nombreSeccion: string;
  periodoAcademico: string;
}

export interface Asignacion {
  idAsignacion: number;
  idDocente: number;
  idCurso: number;
  estado: number;
  fechaAsignacion: string;
  docente: string;
  curso: string;
  nombreSeccion: string;
  periodoAcademico: string;
}

export interface Docente {
  idDocente: number;
  idUsuario: number;
  dni: string;
  nombre: string;
  apellido: string;
  email: string;
  estado: number;
  especialidad: string | null;
  gradoAcademico: string | null;
  telefono: string | null;
  totalCursos: number;
}

export interface Alumno {
  idAlumno: number;
  idUsuario: number;
  dni: string;
  nombre: string;
  apellido: string;
  email: string;
  estado: number;
  dniApoderado: string | null;
  telefono: string | null;
  fechaNacimiento: string | null;
  secciones: string | null;
}
