import { Router } from 'express';
import { evaluacionesConEstado } from '../../shared/plan-evaluacion.js';
import { pool } from '../../config/db.js';
import { config } from '../../config/env.js';
import { permitirRoles } from '../../middlewares/auth.middleware.js';
import { BaseRepository } from '../../shared/base.repository.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { AccesoDenegadoError, NoEncontradoError } from '../../utils/errores.js';
import { filaACamel, promedioPonderado } from '../../utils/mapeo.js';
import { idParam } from '../../utils/validador.js';

export class AlumnoRepository extends BaseRepository {
  constructor() {
    super({
      tabla: 'alumno',
      id: 'id_alumno',
      nombre: 'El alumno',
      campos: { dniApoderado: 'dni_apoderado', telefono: 'telefono', fechaNacimiento: 'fecha_nacimiento' }
    });
  }

  consultaListado() {
    return `SELECT t.*, u.dni, u.nombre, u.apellido, u.email, u.estado,
              (SELECT GROUP_CONCAT(s.nombre_seccion SEPARATOR ', ')
                 FROM matricula m JOIN seccion s ON s.id_seccion = m.id_seccion
                WHERE m.id_alumno = t.id_alumno AND m.estado = 1) AS secciones
            FROM alumno t
            JOIN usuario u ON u.id_usuario = t.id_usuario`;
  }

  ordenListado() {
    return 'u.apellido, u.nombre';
  }

  /** Cursos del alumno (por su matrícula) con sus notas y promedio. */
  async cursosConNotas(idAlumno, soloCursos = null) {
    const [cursos] = await pool.query(
      `SELECT c.id_curso, c.nombre, s.nombre_seccion, s.periodo_academico,
              (SELECT GROUP_CONCAT(CONCAT(u.nombre, ' ', u.apellido) SEPARATOR ', ')
                 FROM asignacion_curso ac JOIN docente d ON d.id_docente = ac.id_docente
                 JOIN usuario u ON u.id_usuario = d.id_usuario
                WHERE ac.id_curso = c.id_curso AND ac.estado = 1) AS docentes
         FROM matricula m
         JOIN seccion s ON s.id_seccion = m.id_seccion
         JOIN curso c   ON c.id_seccion = s.id_seccion AND c.estado = 1
        WHERE m.id_alumno = ? AND m.estado = 1
        ORDER BY c.nombre`,
      [idAlumno]
    );
    const [notas] = await pool.query(
      'SELECT * FROM nota_curso WHERE id_alumno = ? ORDER BY fecha_registro, id_nota',
      [idAlumno]
    );

    return cursos
      .filter(c => !soloCursos || soloCursos.includes(c.id_curso))
      .map(fila => {
        const suyas = notas.filter(n => n.id_curso === fila.id_curso).map(filaACamel);
        const promedio = promedioPonderado(suyas);
        const evaluaciones = evaluacionesConEstado(suyas);
        return {
          ...filaACamel(fila),
          notas: suyas,
          evaluaciones,
          pendientes: evaluaciones.filter(e => e.estado === 'PENDIENTE').length,
          promedio,
          estadoAcademico: promedio === null ? 'SIN_NOTAS' : promedio >= config.notaMinima ? 'APROBADO' : 'DESAPROBADO'
        };
      });
  }

  async cursosQueDictaDocente(idDocente) {
    const [filas] = await pool.query(
      'SELECT id_curso FROM asignacion_curso WHERE id_docente = ? AND estado = 1',
      [idDocente]
    );
    return filas.map(f => f.id_curso);
  }
}

export const alumnoRepository = new AlumnoRepository();

export const alumnosRouter = Router();

// GET /api/alumnos → ADMIN: todos · DOCENTE: los alumnos de sus cursos
alumnosRouter.get('/', permitirRoles('ADMIN', 'DOCENTE'), asyncHandler(async (req, res) => {
  const where = [];
  const params = [];
  if (req.usuario.rol === 'DOCENTE') {
    where.push(`t.id_alumno IN (
      SELECT m.id_alumno FROM matricula m
        JOIN curso c ON c.id_seccion = m.id_seccion
        JOIN asignacion_curso ac ON ac.id_curso = c.id_curso AND ac.estado = 1
       WHERE ac.id_docente = ? AND m.estado = 1)`);
    params.push(req.usuario.idDocente);
  }
  if (req.query.q) {
    where.push('(u.nombre LIKE ? OR u.apellido LIKE ? OR u.dni LIKE ?)');
    params.push(...Array(3).fill(`%${req.query.q}%`));
  }
  res.json(await alumnoRepository.listar({ where, params }));
}));

// GET /api/alumnos/:id → ficha del alumno con sus cursos y notas
alumnosRouter.get('/:id', asyncHandler(async (req, res) => {
  const id = idParam(req);
  const alumno = await alumnoRepository.obtener(id);
  if (!alumno) throw new NoEncontradoError('El alumno');

  const { rol, idAlumno, idDocente } = req.usuario;
  let cursosVisibles = null;

  if (rol === 'ALUMNO' && idAlumno !== id) {
    throw new AccesoDenegadoError('Solo puedes consultar tu propia información.');
  }
  if (rol === 'DOCENTE') {
    cursosVisibles = await alumnoRepository.cursosQueDictaDocente(idDocente);
  }

  const cursos = await alumnoRepository.cursosConNotas(id, cursosVisibles);
  if (rol === 'DOCENTE' && !cursos.length) {
    throw new AccesoDenegadoError('El alumno no está en ninguno de tus cursos.');
  }
  res.json({ ...alumno, cursos });
}));
