import { Router } from 'express';
import { evaluacionesConEstado } from '../../shared/plan-evaluacion.js';
import { pool } from '../../config/db.js';
import { config } from '../../config/env.js';
import { permitirRoles } from '../../middlewares/auth.middleware.js';
import { verificarAccesoCurso } from '../../shared/acceso.js';
import { BaseRepository } from '../../shared/base.repository.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { NoEncontradoError } from '../../utils/errores.js';
import { filaACamel, promedioPonderado } from '../../utils/mapeo.js';
import { idParam, validarCuerpo } from '../../utils/validador.js';

export class CursoRepository extends BaseRepository {
  constructor() {
    super({
      tabla: 'curso',
      id: 'id_curso',
      nombre: 'El curso',
      campos: { idSeccion: 'id_seccion', nombre: 'nombre', descripcion: 'descripcion', estado: 'estado' }
    });
  }

  consultaListado() {
    return `SELECT t.*, s.nombre_seccion, s.periodo_academico,
              (SELECT GROUP_CONCAT(CONCAT(u.nombre, ' ', u.apellido) SEPARATOR ', ')
                 FROM asignacion_curso ac
                 JOIN docente d ON d.id_docente = ac.id_docente
                 JOIN usuario u ON u.id_usuario = d.id_usuario
                WHERE ac.id_curso = t.id_curso AND ac.estado = 1) AS docentes,
              (SELECT COUNT(*) FROM matricula m
                WHERE m.id_seccion = t.id_seccion AND m.estado = 1) AS total_alumnos
            FROM curso t
            JOIN seccion s ON s.id_seccion = t.id_seccion`;
  }

  ordenListado() {
    return 's.nombre_seccion, t.nombre';
  }

  /** Filtro según el rol del usuario autenticado. */
  filtroPorRol(usuario) {
    if (usuario.rol === 'DOCENTE') {
      return {
        where: ['t.id_curso IN (SELECT id_curso FROM asignacion_curso WHERE id_docente = ? AND estado = 1)'],
        params: [usuario.idDocente]
      };
    }
    if (usuario.rol === 'ALUMNO') {
      return {
        where: ['t.estado = 1', 't.id_seccion IN (SELECT id_seccion FROM matricula WHERE id_alumno = ? AND estado = 1)'],
        params: [usuario.idAlumno]
      };
    }
    return { where: [], params: [] };
  }

  /** Alumnos matriculados en la sección del curso, con sus notas y promedio. */
  async alumnosConNotas(idCurso) {
    const [alumnos] = await pool.query(
      `SELECT a.id_alumno, u.dni, u.nombre, u.apellido, u.email, a.telefono
         FROM curso c
         JOIN matricula m ON m.id_seccion = c.id_seccion AND m.estado = 1
         JOIN alumno a    ON a.id_alumno = m.id_alumno
         JOIN usuario u   ON u.id_usuario = a.id_usuario
        WHERE c.id_curso = ?
        ORDER BY u.apellido, u.nombre`,
      [idCurso]
    );
    const [notas] = await pool.query(
      'SELECT * FROM nota_curso WHERE id_curso = ? ORDER BY fecha_registro, id_nota',
      [idCurso]
    );

    return alumnos.map(fila => {
      const alumno = filaACamel(fila);
      const suyas = notas.filter(n => n.id_alumno === fila.id_alumno).map(filaACamel);
      const promedio = promedioPonderado(suyas);
      const evaluaciones = evaluacionesConEstado(suyas);
      return {
        ...alumno,
        notas: suyas,
        evaluaciones,
        pendientes: evaluaciones.filter(e => e.estado === 'PENDIENTE').length,
        promedio,
        estadoAcademico: promedio === null ? 'SIN_NOTAS' : promedio >= config.notaMinima ? 'APROBADO' : 'DESAPROBADO'
      };
    });
  }
}

export const cursoRepository = new CursoRepository();

const esquemaCurso = {
  idSeccion: { requerido: true, tipo: 'entero', min: 1, etiqueta: 'La sección' },
  nombre: { requerido: true, tipo: 'texto', longitudMin: 3, longitudMax: 150, etiqueta: 'El nombre del curso' },
  descripcion: { tipo: 'texto', longitudMax: 1000, etiqueta: 'La descripción' },
  estado: { tipo: 'booleano', etiqueta: 'El estado' }
};

export const cursosRouter = Router();

// GET /api/cursos → ADMIN: todos · DOCENTE: los que dicta · ALUMNO: los de su sección
cursosRouter.get('/', asyncHandler(async (req, res) => {
  const filtro = cursoRepository.filtroPorRol(req.usuario);
  if (req.query.idSeccion) {
    filtro.where.push('t.id_seccion = ?');
    filtro.params.push(Number(req.query.idSeccion));
  }
  if (req.query.q) {
    filtro.where.push('t.nombre LIKE ?');
    filtro.params.push(`%${req.query.q}%`);
  }
  res.json(await cursoRepository.listar(filtro));
}));

cursosRouter.get('/:id', asyncHandler(async (req, res) => {
  const id = idParam(req);
  const curso = await cursoRepository.obtener(id);
  if (!curso) throw new NoEncontradoError('El curso');
  await verificarAccesoCurso(req.usuario, id);
  res.json(curso);
}));

// GET /api/cursos/:id/alumnos → alumnos del curso con sus notas (ADMIN y DOCENTE asignado)
cursosRouter.get('/:id/alumnos', permitirRoles('ADMIN', 'DOCENTE'), asyncHandler(async (req, res) => {
  const id = idParam(req);
  if (!(await cursoRepository.existe(id))) throw new NoEncontradoError('El curso');
  await verificarAccesoCurso(req.usuario, id);
  res.json(await cursoRepository.alumnosConNotas(id));
}));

cursosRouter.post('/', permitirRoles('ADMIN'), validarCuerpo(esquemaCurso, { parcial: false }), asyncHandler(async (req, res) => {
  const id = await cursoRepository.crear(req.body);
  res.status(201).json(await cursoRepository.obtener(id));
}));

cursosRouter.put('/:id', permitirRoles('ADMIN'), validarCuerpo(esquemaCurso, { parcial: true }), asyncHandler(async (req, res) => {
  const id = idParam(req);
  if (!(await cursoRepository.existe(id))) throw new NoEncontradoError('El curso');
  await cursoRepository.actualizar(id, req.body);
  res.json(await cursoRepository.obtener(id));
}));

cursosRouter.delete('/:id', permitirRoles('ADMIN'), asyncHandler(async (req, res) => {
  if (!(await cursoRepository.eliminar(idParam(req)))) throw new NoEncontradoError('El curso');
  res.status(204).send();
}));
