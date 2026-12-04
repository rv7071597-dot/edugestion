import { NombreRol } from './rol.model';

export interface Credenciales {
  email: string;
  password: string;
}

/** Usuario autenticado (lo que devuelve la API en el login). */
export interface UsuarioSesion {
  id: number;
  dni: string;
  nombre: string;
  apellido: string;
  email: string;
  rol: NombreRol;
  idDocente: number | null;
  idAlumno: number | null;
}

/** Respuesta de POST /api/auth/login */
export interface RespuestaLogin {
  token: string;
  tipo: 'Bearer';
  expiraEn: number;   // segundos
  expiraEl: string;   // ISO
  usuario: UsuarioSesion;
}

/** Contenido (payload) del JWT. */
export interface PayloadJwt {
  sub: number;
  rol: NombreRol;
  nombre: string;
  iat: number;
  exp: number;
}
