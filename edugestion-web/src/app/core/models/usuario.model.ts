import { NombreRol } from './rol.model';

export interface Usuario {
  idUsuario: number;
  dni: string;
  nombre: string;
  apellido: string;
  email: string;
  estado: number;
  fechaCreacion: string;
  idRol: number;
  nombreRol: NombreRol;
  // Perfil de docente
  idDocente: number | null;
  especialidad: string | null;
  gradoAcademico: string | null;
  // Perfil de alumno
  idAlumno: number | null;
  dniApoderado: string | null;
  fechaNacimiento: string | null;
  telefono: string | null;
}

/** Datos que se envían al crear o editar un usuario. */
export interface UsuarioForm {
  dni: string;
  nombre: string;
  apellido: string;
  email: string;
  password?: string;
  idRol: number;
  estado: number;
  telefono?: string | null;
  especialidad?: string | null;
  gradoAcademico?: string | null;
  dniApoderado?: string | null;
  fechaNacimiento?: string | null;
}

export interface FiltroUsuarios {
  rol?: NombreRol | '';
  estado?: number | '';
  q?: string;
}
