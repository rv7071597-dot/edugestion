import { pool } from '../config/db.js';
import { AccesoDenegadoError } from '../utils/errores.js';

/**
 * Reglas de acceso a datos según el rol (autorización a nivel de registro):
 *  - DOCENTE: solo los cursos que tiene asignados (asignacion_curso activa).
 *  - ALUMNO:  solo los cursos de las secciones en las que está matriculado.
 */
export async function docenteDictaCurso(idDocente, idCurso) {
  const [filas] = await pool.query(
    'SELECT 1 FROM asignacion_curso WHERE id_docente = ? AND id_curso = ? AND estado = 1 LIMIT 1',
    [idDocente, idCurso]
  );
  return filas.length > 0;
}

export async function alumnoLlevaCurso(idAlumno, idCurso) {
  const [filas] = await pool.query(
    `SELECT 1 FROM curso c
       JOIN matricula m ON m.id_seccion = c.id_seccion AND m.estado = 1
     WHERE c.id_curso = ? AND m.id_alumno = ? LIMIT 1`,
    [idCurso, idAlumno]
  );
  return filas.length > 0;
}

/** Lanza 403 si el usuario autenticado no puede ver el curso. */
export async function verificarAccesoCurso(usuario, idCurso) {
  if (usuario.rol === 'ADMIN') return;
  const permitido =
    (usuario.rol === 'DOCENTE' && (await docenteDictaCurso(usuario.idDocente, idCurso))) ||
    (usuario.rol === 'ALUMNO' && (await alumnoLlevaCurso(usuario.idAlumno, idCurso)));
  if (!permitido) {
    throw new AccesoDenegadoError('No tienes acceso a este curso.');
  }
}
