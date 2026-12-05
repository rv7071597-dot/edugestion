import { EstadoAcademico } from './nota.model';

export interface DashboardAdmin {
  rol: 'ADMIN';
  totales: { usuarios: number; docentes: number; alumnos: number; cursos: number; secciones: number; matriculas: number; notas: number };
  usuariosPorRol: { rol: string; total: number }[];
  ocupacionSecciones: { seccion: string; capacidad: number; matriculados: number }[];
  usuariosRecientes: { idUsuario: number; nombre: string; apellido: string; email: string; nombreRol: string; fechaCreacion: string }[];
}

export interface DashboardDocente {
  rol: 'DOCENTE';
  totales: { cursos: number; alumnos: number; notasPendientes: number; evaluacionesPendientes: number };
  cursos: { idCurso: number; nombre: string; seccion: string; alumnos: number; notasPendientes: number; evaluacionesPendientes: number; aprobados: number; desaprobados: number }[];
}

export interface DashboardAlumno {
  rol: 'ALUMNO';
  totales: { cursos: number; notas: number; aprobados: number; evaluacionesPendientes: number };
  promedioGeneral: number | null;
  notaMinima: number;
  cursos: { idCurso: number; nombre: string; nombreSeccion: string; docentes: string | null; promedio: number | null; estadoAcademico: EstadoAcademico; totalNotas: number; pendientes: number }[];
}

export type Dashboard = DashboardAdmin | DashboardDocente | DashboardAlumno;
